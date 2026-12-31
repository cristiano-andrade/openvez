use crate::hub::{Command, Hub};
use openvez_talk::exchange::Talk;
use serde_json::{Value, json};
use std::time::{Duration, Instant};
use tokio::sync::mpsc::{self, Receiver, Sender};

type Client = (Sender<Value>, Receiver<Value>);

fn read(client: &mut Client, op: &str) -> Value {
    let msg = client.1.try_recv().unwrap();
    assert_eq!(msg["op"], op);
    msg
}

fn invite(hub: &mut Hub<Talk>, client: &mut Client, now: Instant) -> String {
    hub.receive(
        &client.0,
        Command::Invite {
            name: "Bia".into(),
            product: "talk".into(),
            version: 1,
        },
        now,
    );
    read(client, "invite")["code"].as_str().unwrap().into()
}

fn join(code: &str, version: u16) -> Command {
    Command::Join {
        name: "Ana".into(),
        product: "talk".into(),
        code: code.into(),
        version,
    }
}

fn resume(credentials: &Value) -> Command {
    Command::Resume {
        token: credentials["token"].as_str().unwrap().into(),
    }
}

#[test]
fn invitation_is_short_lived_and_consumed_on_claim() {
    let mut hub = Hub::new();
    let mut a = mpsc::channel(16);
    let mut b = mpsc::channel(16);
    let mut c = mpsc::channel(16);
    let now = Instant::now();
    let code = invite(&mut hub, &mut a, now);
    hub.receive(&b.0, join(&code, 2), now);
    read(&mut b, "invalid");
    hub.receive(&b.0, join(&code, 1), now);
    assert_eq!(read(&mut b, "consent")["peer"], "Bia");
    assert_eq!(read(&mut a, "consent")["peer"], "Ana");
    hub.receive(&c.0, join(&code, 1), now);
    read(&mut c, "invalid");
    hub.receive(&a.0, Command::Accept, now);
    read(&mut a, "waiting");
    hub.expire(now + Duration::from_secs(300));
    read(&mut a, "expired");
    read(&mut b, "expired");
    assert!(
        serde_json::from_value::<Command>(json!({"op":"invite","product":"talk",
        "version":1,"name":"Bia","draft":"private"}))
        .is_err()
    );
}

#[test]
fn recovery_rotates_secrets_and_revocation_reaches_offline_participant() {
    let mut hub = Hub::new();
    let mut a = mpsc::channel(16);
    let mut b = mpsc::channel(16);
    let mut c = mpsc::channel(16);
    let now = Instant::now();
    let code = invite(&mut hub, &mut a, now);
    hub.receive(&b.0, join(&code, 1), now);
    read(&mut a, "consent");
    read(&mut b, "consent");
    hub.receive(&a.0, Command::Accept, now);
    read(&mut a, "waiting");
    hub.receive(&b.0, Command::Accept, now);
    let first = read(&mut a, "connected");
    let second = read(&mut b, "connected");
    assert_eq!(first["session"], second["session"]);
    let now = now + Duration::from_secs(900);
    hub.expire(now);
    hub.disconnect(&a.0, now);
    read(&mut b, "lost");
    hub.disconnect(&b.0, now);
    hub.receive(&a.0, resume(&first), now);
    let rotated = read(&mut a, "lost");
    assert_ne!(rotated["token"], first["token"]);
    hub.receive(&b.0, resume(&second), now);
    read(&mut b, "connected");
    let fresh = read(&mut a, "connected");
    hub.disconnect(&a.0, now);
    read(&mut b, "lost");
    hub.receive(&c.0, resume(&first), now);
    read(&mut c, "invalid");
    hub.receive(&b.0, Command::End, now);
    read(&mut b, "ended");
    hub.receive(&a.0, resume(&fresh), now);
    read(&mut a, "invalid");
}

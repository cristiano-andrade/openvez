use openvez_core::session::{Adapter, Frame, Phase, Role, Session};
use serde::Deserialize;
use serde_json::{Value, json};
use std::collections::HashMap;
use std::time::{Duration, Instant};
use tokio::sync::mpsc::Sender;

const INVITE: Duration = Duration::from_secs(300);
const RECOVERY: Duration = Duration::from_secs(60);
const MAX_ROOMS: usize = 256;
const ALPHABET: &[u8; 32] = b"ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

fn random<const N: usize>() -> String {
    let mut bytes = [0; N];
    getrandom::fill(&mut bytes).expect("OS randomness required");
    bytes
        .iter()
        .map(|b| ALPHABET[(b & 31) as usize] as char)
        .collect()
}

fn valid_name(name: &str) -> bool {
    !name.is_empty()
        && name.trim() == name
        && name.chars().count() <= 24
        && name
            .chars()
            .all(|c| c.is_alphanumeric() || matches!(c, ' ' | '-' | '.'))
}

#[derive(Deserialize)]
#[serde(tag = "op", rename_all = "snake_case", deny_unknown_fields)]
pub enum Command {
    Invite {
        name: String,
        product: String,
        version: u16,
    },
    Join {
        name: String,
        product: String,
        version: u16,
        code: String,
    },
    Accept,
    Send {
        frame: Frame,
    },
    Ack {
        turn: u32,
        seq: u32,
    },
    Resume {
        token: String,
    },
    End,
}

type Channel = Sender<Value>;

struct Peer {
    name: String,
    channel: Option<Channel>,
    token: String,
}

impl Peer {
    fn new(name: String, channel: &Channel) -> Self {
        Self {
            name,
            channel: Some(channel.clone()),
            token: random::<32>(),
        }
    }

    fn notify(&self, event: Value) -> bool {
        self.channel
            .as_ref()
            .is_some_and(|tx| tx.try_send(event).is_ok())
    }
}

struct Room<A> {
    session: Session<A>,
    owner: Peer,
    partner: Option<Peer>,
    code: Option<String>,
    deadline: Option<Instant>,
}

impl<A: Adapter> Room<A> {
    fn peer(&self, role: Role) -> &Peer {
        match role {
            Role::Initiator => &self.owner,
            Role::Partner => self.partner.as_ref().expect("claimed invitation"),
        }
    }

    fn role(&self, tx: &Channel) -> Option<Role> {
        if self
            .owner
            .channel
            .as_ref()
            .is_some_and(|c| c.same_channel(tx))
        {
            Some(Role::Initiator)
        } else if self
            .partner
            .as_ref()?
            .channel
            .as_ref()
            .is_some_and(|c| c.same_channel(tx))
        {
            Some(Role::Partner)
        } else {
            None
        }
    }

    fn connected(&mut self, id: &str) {
        self.deadline = None;
        for role in [Role::Initiator, Role::Partner] {
            let peer = self.peer(role);
            peer.notify(json!({"op":"connected","session":id,"role":role,
                "peer":self.peer(role.other()).name,"token":peer.token,
                "seq":self.session.last_sequence(role)}));
        }
    }

    fn end(&mut self, reason: &str) {
        self.session.revoke();
        let notice = json!({"op":reason});
        self.owner.notify(notice.clone());
        if let Some(peer) = &self.partner {
            peer.notify(notice);
        }
    }
}

/// Connection identity, not a user-supplied role or session ID, selects a room.
pub struct Hub<A> {
    rooms: HashMap<String, Room<A>>,
}

impl<A: Adapter> Hub<A> {
    pub fn new() -> Self {
        Self {
            rooms: HashMap::new(),
        }
    }

    pub fn expire(&mut self, now: Instant) {
        self.rooms.retain(|_, room| {
            if room.deadline.is_some_and(|t| now >= t) {
                room.session.expire_invite();
                room.end("expired");
                false
            } else {
                true
            }
        });
    }

    pub fn receive(&mut self, tx: &Channel, cmd: Command, now: Instant) {
        self.expire(now);
        let Some((id, room, role)) = self
            .rooms
            .iter_mut()
            .find_map(|(id, r)| r.role(tx).map(|role| (id, r, role)))
        else {
            if !self.attach(tx, cmd, now) {
                let _ = tx.try_send(json!({"op":"invalid"}));
            }
            return;
        };
        match cmd {
            Command::End => {
                room.end("ended");
                self.rooms
                    .retain(|_, r| r.session.phase() != Phase::Revoked);
            }
            Command::Accept => {
                if room.session.accept(role).is_ok() {
                    if room.session.phase() == Phase::Connected {
                        room.connected(id);
                    } else {
                        room.peer(role).notify(json!({"op":"waiting"}));
                    }
                }
            }
            Command::Send { frame } => {
                if room.session.send(role, &frame).is_err()
                    || !room
                        .peer(role.other())
                        .notify(json!({"op":"data","frame":frame}))
                {
                    room.peer(role)
                        .notify(json!({"op":"failed","turn":frame.turn,"seq":frame.seq}));
                }
            }
            Command::Ack { turn, seq } => {
                if room.session.acknowledge(role, turn, seq).is_ok() {
                    room.peer(role.other())
                        .notify(json!({"op":"ack","turn":turn,"seq":seq}));
                }
            }
            _ => {
                let _ = tx.try_send(json!({"op":"invalid"}));
            }
        }
    }

    fn attach(&mut self, tx: &Channel, cmd: Command, now: Instant) -> bool {
        match cmd {
            Command::Invite {
                name,
                product,
                version,
            } if self.rooms.len() < MAX_ROOMS
                && valid_name(&name)
                && product == A::PRODUCT
                && version == A::VERSION =>
            {
                let id = random::<24>();
                let code = random::<16>();
                if self.rooms.contains_key(&id)
                    || self.rooms.values().any(|r| r.code.as_ref() == Some(&code))
                {
                    return false;
                }
                let owner = Peer::new(name, tx);
                owner.notify(json!({"op":"invite","code":code}));
                self.rooms.insert(
                    id.clone(),
                    Room {
                        session: Session::invite(id),
                        owner,
                        partner: None,
                        code: Some(code),
                        deadline: Some(now + INVITE),
                    },
                );
            }
            Command::Join {
                name,
                product,
                version,
                code,
            } if valid_name(&name) && product == A::PRODUCT && version == A::VERSION => {
                let Some(room) = self
                    .rooms
                    .values_mut()
                    .find(|r| r.code.as_ref() == Some(&code))
                else {
                    return false;
                };
                if room.session.claim().is_err() {
                    return false;
                }
                room.code = None;
                let partner = Peer::new(name, tx);
                room.owner
                    .notify(json!({"op":"consent","peer":partner.name}));
                partner.notify(json!({"op":"consent","peer":room.owner.name}));
                room.partner = Some(partner);
            }
            Command::Resume { token } => {
                for (id, room) in &mut self.rooms {
                    if room.session.phase() != Phase::Disconnected {
                        continue;
                    }
                    let Some(partner) = room.partner.as_mut() else {
                        continue;
                    };
                    let peer = if room.owner.token == token {
                        &mut room.owner
                    } else if partner.token == token {
                        partner
                    } else {
                        continue;
                    };
                    if peer.channel.is_some() {
                        return false;
                    }
                    let next_token = random::<32>();
                    peer.token = next_token.clone();
                    peer.channel = Some(tx.clone());
                    if room.owner.channel.is_some() && room.peer(Role::Partner).channel.is_some() {
                        if room.session.reconnect().is_err() {
                            return false;
                        }
                        room.connected(id);
                    } else {
                        let _ = tx.try_send(json!({"op":"lost","token":next_token}));
                    }
                    return true;
                }
                return false;
            }
            _ => return false,
        }
        true
    }

    pub fn disconnect(&mut self, tx: &Channel, now: Instant) {
        self.rooms.retain(|_, room| {
            let Some(role) = room.role(tx) else {
                return true;
            };
            room.session.disconnect();
            if room.session.phase() == Phase::Revoked {
                room.end("ended");
                return false;
            }
            match role {
                Role::Initiator => room.owner.channel = None,
                Role::Partner => room.partner.as_mut().unwrap().channel = None,
            }
            room.deadline.get_or_insert(now + RECOVERY);
            room.peer(role.other()).notify(json!({"op":"lost"}));
            true
        });
    }
}

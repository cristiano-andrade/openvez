use Role::{Initiator, Partner};
use openvez_core::session::{Action, Adapter, Delivery, Frame, Phase, Rejection, Role, Session};

struct Example;

impl Adapter for Example {
    const PRODUCT: &'static str = "test";
    const VERSION: u16 = 1;

    fn authorize(role: Role, event: &str, value: Option<&str>) -> Option<Action> {
        match (role, event, value) {
            (Initiator, "request", None) => Some(Action::Start),
            (Partner, "response", None) => Some(Action::Reply),
            (Initiator, "undo", None) => Some(Action::Withdraw),
            _ => None,
        }
    }
}

fn frame(seq: u32, turn: u32, event: &str) -> Frame {
    Frame {
        session: "test-session".into(),
        product: Example::PRODUCT.into(),
        version: Example::VERSION,
        seq,
        turn,
        event: event.into(),
        value: None,
    }
}

fn paired() -> Session<Example> {
    let mut s = Session::invite("test-session".into());
    assert_eq!(s.accept(Partner), Err(Rejection::InvalidPhase));
    s.claim().unwrap();
    assert_eq!(s.claim(), Err(Rejection::InvalidPhase));
    s.accept(Initiator).unwrap();
    assert_eq!(s.accept(Initiator), Err(Rejection::Duplicate));
    assert_eq!(
        s.send(Initiator, &frame(1, 1, "request")),
        Err(Rejection::InvalidPhase)
    );
    s.accept(Partner).unwrap();
    s.expire_invite();
    assert_eq!(s.phase(), Phase::Connected);
    s
}

#[test]
fn replacement_invalidates_in_flight_receipts_and_replies() {
    let mut s = paired();
    let mut first = frame(1, 1, "request");
    first.version = 2;
    assert_eq!(s.send(Initiator, &first), Err(Rejection::WrongScope));
    first.version = 1;
    assert_eq!(s.send(Partner, &first), Err(Rejection::Unauthorized));
    s.send(Initiator, &first).unwrap();
    assert_eq!(s.send(Initiator, &first), Err(Rejection::Duplicate));
    assert_eq!(
        s.send(Partner, &frame(1, 1, "response")),
        Err(Rejection::Stale)
    );
    s.acknowledge(Partner, 1, 1).unwrap();
    s.send(Partner, &frame(1, 1, "response")).unwrap();
    assert_eq!(s.delivery(), Some(Delivery::Answered));
    s.send(Initiator, &frame(2, 2, "request")).unwrap();
    assert_eq!(s.acknowledge(Initiator, 1, 1), Err(Rejection::Stale));
    assert_eq!(s.delivery(), Some(Delivery::Pending));
    s.send(Initiator, &frame(3, 2, "undo")).unwrap();
    assert_eq!(s.acknowledge(Partner, 2, 2), Err(Rejection::Stale));
    s.acknowledge(Partner, 2, 3).unwrap();
    assert_eq!(s.delivery(), Some(Delivery::Superseded));
    assert_eq!(
        s.send(Partner, &frame(2, 2, "response")),
        Err(Rejection::Stale)
    );
}

#[test]
fn a_lost_receipt_cannot_restore_content_after_reconnection() {
    let mut s = paired();
    s.send(Initiator, &frame(1, 1, "request")).unwrap();
    s.disconnect();
    assert_eq!(s.delivery(), Some(Delivery::Failed));
    s.disconnect();
    s.reconnect().unwrap();
    assert_eq!(s.delivery(), None);
    assert_eq!(s.acknowledge(Partner, 1, 1), Err(Rejection::Stale));
    assert_eq!(
        s.send(Initiator, &frame(1, 1, "request")),
        Err(Rejection::Duplicate)
    );
    s.send(Initiator, &frame(2, 2, "request")).unwrap();
    s.revoke();
    assert_eq!(s.last_sequence(Initiator), 0);
    assert_eq!(s.reconnect(), Err(Rejection::InvalidPhase));
    assert_eq!(s.phase(), Phase::Revoked);
}

#[test]
fn unused_or_abandoned_invites_cannot_be_accepted() {
    let mut s = Session::<Example>::invite("unused".into());
    s.expire_invite();
    assert_eq!(s.claim(), Err(Rejection::InvalidPhase));
    let mut s = Session::<Example>::invite("abandoned".into());
    s.claim().unwrap();
    s.accept(Partner).unwrap();
    s.disconnect();
    assert_eq!(s.accept(Initiator), Err(Rejection::InvalidPhase));
}

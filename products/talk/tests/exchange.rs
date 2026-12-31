use Role::{Initiator, Partner};
use openvez_core::MessageId;
use openvez_core::session::{Action, Adapter, Delivery, Frame, Phase, Rejection, Role, Session};
use openvez_talk::{
    Event, MyTurn, State,
    exchange::{Talk, confirmed},
};

// A second product supplies only policy. No Learn dependency in Core or Talk.
struct Learn;

impl Adapter for Learn {
    const PRODUCT: &'static str = "learn";
    const VERSION: u16 = 2;
    fn authorize(role: Role, event: &str, value: Option<&str>) -> Option<Action> {
        match (role, event, value) {
            (Initiator, "help", Some("step")) => Some(Action::Start),
            (Partner, "assist", Some("hint")) => Some(Action::Reply),
            (Initiator, "cancel", None) => Some(Action::Withdraw),
            _ => None,
        }
    }
}

fn contract<A: Adapter, B: Adapter>(
    start: (&str, &str),
    reply: (&str, &str),
    withdraw: &str,
    foreign: (&str, &str),
) {
    let frame = |seq, turn, event: &str, value: Option<&str>| Frame {
        product: A::PRODUCT.into(),
        version: A::VERSION,
        session: "first".into(),
        seq,
        turn,
        event: event.into(),
        value: value.map(str::to_owned),
    };
    let mut request = frame(1, 1, start.0, Some(start.1));
    let mut response = frame(1, 1, reply.0, Some(reply.1));
    let mut session = Session::<A>::invite("first".into());
    session.claim().unwrap();
    assert_eq!(session.claim(), Err(Rejection::InvalidPhase));
    session.accept(Partner).unwrap();
    assert_eq!(session.accept(Partner), Err(Rejection::Duplicate));
    assert_eq!(
        session.send(Initiator, &request),
        Err(Rejection::InvalidPhase)
    );
    session.accept(Initiator).unwrap();
    session.expire_invite();
    assert_eq!(session.phase(), Phase::Connected);
    let mut alien = frame(1, 1, foreign.0, Some(foreign.1));
    assert_eq!(
        session.send(Initiator, &alien),
        Err(Rejection::Unauthorized)
    );
    alien.product = B::PRODUCT.into();
    assert_eq!(session.send(Initiator, &alien), Err(Rejection::WrongScope));
    request.session = "other".into();
    assert_eq!(
        session.send(Initiator, &request),
        Err(Rejection::WrongScope)
    );
    request.session = "first".into();
    request.version += 1;
    assert_eq!(
        session.send(Initiator, &request),
        Err(Rejection::WrongScope)
    );
    request.version -= 1;
    assert_eq!(
        session.send(Partner, &request),
        Err(Rejection::Unauthorized)
    );
    assert_eq!(
        session.send(Initiator, &response),
        Err(Rejection::Unauthorized)
    );
    assert_eq!(session.send(Initiator, &request), Ok(Action::Start));
    assert_eq!(session.delivery(), Some(Delivery::Pending));
    assert_eq!(session.send(Initiator, &request), Err(Rejection::Duplicate));
    assert_eq!(session.acknowledge(Initiator, 1, 1), Err(Rejection::Stale));
    assert_eq!(session.send(Partner, &response), Err(Rejection::Stale));
    session.acknowledge(Partner, 1, 1).unwrap();
    assert_eq!(session.delivery(), Some(Delivery::Delivered));
    session.send(Partner, &response).unwrap();
    session.acknowledge(Initiator, 1, 1).unwrap();
    assert_eq!(session.delivery(), Some(Delivery::Answered));
    session
        .send(Initiator, &frame(2, 1, withdraw, None))
        .unwrap();
    assert_eq!(session.delivery(), Some(Delivery::Superseded));
    response.seq = 2;
    assert_eq!(session.send(Partner, &response), Err(Rejection::Stale));
    session
        .send(Initiator, &frame(3, 3, start.0, Some(start.1)))
        .unwrap();
    session.acknowledge(Partner, 3, 3).unwrap();
    assert_eq!(session.send(Partner, &response), Err(Rejection::Stale));
    response.turn = 3;
    session.send(Partner, &response).unwrap();
    session.disconnect();
    assert_eq!(session.delivery(), Some(Delivery::Failed));
    session.reconnect().unwrap();
    assert_eq!(session.send(Partner, &response), Err(Rejection::Duplicate));
    session.disconnect();
    session.revoke();
    assert_eq!(session.phase(), Phase::Revoked);
    assert_eq!(session.reconnect(), Err(Rejection::InvalidPhase));
    assert_eq!(
        session.send(Initiator, &request),
        Err(Rejection::InvalidPhase)
    );
    let mut unused = Session::<A>::invite("expired".into());
    unused.expire_invite();
    assert_eq!(unused.claim(), Err(Rejection::InvalidPhase));
}

#[test]
fn same_contract_for_talk_and_learn() {
    contract::<Talk, Learn>(
        ("phrase", "no"),
        ("reply", "understood"),
        "withdraw",
        ("help", "step"),
    );
    contract::<Learn, Talk>(
        ("help", "step"),
        ("assist", "hint"),
        "cancel",
        ("phrase", "water"),
    );
}

#[test]
fn only_confirmed_unpaused_choices_are_eligible() {
    let talk = MyTurn::load().unwrap();
    let select = |key: &str| Event::Select(MessageId::new(key).unwrap());
    let draft = talk.transition(State::default(), select("water")).state;
    assert_eq!(confirmed(&draft), None);
    let showing = talk.transition(draft, Event::Confirm).state;
    assert_eq!(confirmed(&showing), Some("water"));
    assert_eq!(
        confirmed(&talk.transition(showing.clone(), select("more_time")).state),
        None
    );
    assert_eq!(
        confirmed(&talk.transition(showing, Event::Correct).state),
        None
    );
    assert_eq!(
        Talk::authorize(Initiator, "phrase", Some("more_time")),
        None
    );
    assert_eq!(Talk::authorize(Partner, "reply", Some("free text")), None);
    assert_eq!(Talk::authorize(Initiator, "withdraw", Some("no")), None);
    assert_eq!(
        Talk::authorize(Initiator, "phrase", Some("no")),
        Some(Action::Start)
    );
}

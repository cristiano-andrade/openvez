use openvez_core::{
    MessageId,
    editable::EditableBoard,
    session::{Adapter, Role},
};
use openvez_talk::{Event, MyTurn, Outcome, Phase, TransitionError, exchange::Talk};

const LOCAL: &str = include_str!("../../../docs/architecture/examples/editable-board.json");

#[test]
fn loading_local_content_preserves_the_turn_and_bundled_controls() {
    let talk = MyTurn::load().unwrap();
    let no = MessageId::new("no").unwrap();
    let more_time = MessageId::new("more_time").unwrap();
    let mut session = talk.start_session();
    assert_eq!(session.dispatch(Event::Select(no.clone())), Outcome::Silent);
    assert_eq!(session.dispatch(Event::Select(more_time)), Outcome::Silent);

    let local = EditableBoard::from_json(LOCAL, talk.board()).unwrap();
    assert!(EditableBoard::from_json("{}", talk.board()).is_err());
    assert!(session.state().is_paused());
    assert_eq!(session.dispatch(Event::Resume), Outcome::Silent);
    assert_eq!(session.state().phase(), &Phase::Reviewing(no.clone()));
    assert_eq!(session.dispatch(Event::Confirm), Outcome::Silent);
    assert_eq!(session.state().phase(), &Phase::Showing(no));
    assert_eq!(session.dispatch(Event::Correct), Outcome::Silent);
    assert_eq!(session.state().phase(), &Phase::Choosing);

    let card = &local.cards()[0];
    let id = card.id.to_string();
    let phrase = local.phrase(card.id, "en").unwrap();
    for value in [&id, &phrase.label, &phrase.text] {
        assert_eq!(
            Talk::authorize(Role::Initiator, "phrase", Some(value)),
            None
        );
        assert_eq!(
            session.dispatch(Event::Select(MessageId::new(value).unwrap())),
            Outcome::Rejected(TransitionError::UnknownMessage)
        );
    }
}

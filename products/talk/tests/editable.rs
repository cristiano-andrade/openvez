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

#[test]
fn only_a_local_turn_can_select_a_personal_key_and_it_cannot_be_sent() {
    use openvez_talk::{State, exchange::confirmed, personal_key};
    let talk = MyTurn::load().unwrap();
    let board = EditableBoard::from_json(LOCAL, talk.board()).unwrap();
    let key = personal_key(board.cards()[0].id);
    let select = Event::Select(key.clone());
    assert_eq!(
        talk.transition(State::default(), select.clone()).outcome,
        Outcome::Rejected(TransitionError::UnknownMessage)
    );
    let mut state = State::default();
    for event in [
        select,
        Event::Confirm,
        Event::Select(MessageId::new("more_time").unwrap()),
        Event::Resume,
    ] {
        let next = talk.transition_local(state, event, Some(&board));
        assert_eq!(next.outcome, Outcome::Silent);
        state = next.state;
        assert_eq!(confirmed(&state), None);
    }
    assert_eq!(state.phase(), &Phase::Showing(key.clone()));
    assert_eq!(
        talk.transition_local(state.clone(), Event::Play, Some(&board))
            .outcome,
        Outcome::RequestLocalSpeech(key)
    );
    let next = talk.transition_local(
        state,
        Event::Select(MessageId::new("no").unwrap()),
        Some(&board),
    );
    assert_eq!(
        next.state.phase(),
        &Phase::Reviewing(MessageId::new("no").unwrap())
    );
}

#[test]
fn editing_and_copying_preserve_ids_categories_and_other_translations() {
    use openvez_talk::editor::{Action, Draft};
    let talk = MyTurn::load().unwrap();
    let saved = EditableBoard::from_json(LOCAL, talk.board()).unwrap();
    let first = &saved.cards()[0];
    let mut edit = Draft::start(Action::Edit(first.id), Some(&saved), "en").unwrap();
    edit.phrase.label = "Help me".into();
    edit.icon = "photo".into();
    let edited = edit.preview(&talk, Some(&saved)).unwrap();
    assert_eq!(edited.cards()[0].id, first.id);
    assert_eq!(edited.cards()[0].category_id, first.category_id);
    assert_eq!(edited.phrase(first.id, "en").unwrap().label, "Help me");
    assert_eq!(saved.phrase(first.id, "en").unwrap().label, "Help");
    assert!(edited.phrase(first.id, "pt-BR") == saved.phrase(first.id, "pt-BR"));

    let mut copy = Draft::start(Action::Duplicate(first.id), Some(&edited), "pt-BR").unwrap();
    copy.phrase.text = "Preciso de ajuda.".into();
    let copied = copy.preview(&talk, Some(&edited)).unwrap();
    let second = &copied.cards()[1];
    assert_ne!(first.id, second.id);
    assert_eq!(second.category_id, first.category_id);
    assert_eq!(second.icon, "photo");
    assert_eq!(copied.phrase(second.id, "en").unwrap().label, "Help me");
    assert_eq!(
        copied.phrase(second.id, "pt-BR").unwrap().text,
        copy.phrase.text
    );
    assert!(copied.cards()[0] == edited.cards()[0]);
    let remove = Draft::start(Action::Remove(second.id), Some(&copied), "en").unwrap();
    assert_eq!(remove.preview(&talk, Some(&copied)).unwrap(), edited);
    assert!(remove.preview(&talk, Some(&edited)).is_none());
}

#[test]
fn editing_a_fallback_keeps_its_language_and_revalidates_the_whole_candidate() {
    use openvez_talk::editor::{Action, Draft};
    let talk = MyTurn::load().unwrap();
    let board = EditableBoard::from_json(LOCAL, talk.board()).unwrap();
    let id = board.cards()[1].id;
    let mut draft = Draft::start(Action::Edit(id), Some(&board), "en").unwrap();
    assert_eq!(draft.phrase.locale, "pt-BR");
    draft.phrase.text = "Vamos ao parque.".into();
    let edited = draft.preview(&talk, Some(&board)).unwrap();
    assert_eq!(edited.phrase(id, "en").unwrap().locale, "pt-BR");
    assert_eq!(edited.phrase(id, "en").unwrap().text, draft.phrase.text);
    draft.icon = "missing".into();
    assert!(draft.preview(&talk, Some(&board)).is_none());
    draft.icon = "moon".into();
    draft.phrase.text.clear();
    assert!(draft.preview(&talk, Some(&board)).is_none());
}

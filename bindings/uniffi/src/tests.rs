use super::*;

#[test]
fn board_keeps_order_icons_and_fallback_language() {
    let talk = Talk::new().unwrap();
    let board = talk.board(Some("fr".into())).unwrap();
    assert_eq!(board.locale, "pt-BR");
    let source = talk.0.board();
    assert_eq!(board.cards.len(), source.cards().len());
    for (card, original) in board.cards.iter().zip(source.cards()) {
        assert_eq!(card.id, original.id().as_str());
        assert_eq!(card.icon.as_deref(), Some(original.icon()));
    }
    assert_eq!(board.quick_replies.len(), source.quick_replies().len());
    for (reply, id) in board.quick_replies.iter().zip(source.quick_replies()) {
        assert_eq!(reply.id, id.as_str());
        assert!(reply.icon.is_none());
    }
}

#[test]
fn sessions_outlive_the_board_handle_and_errors_omit_input() {
    let session = Talk::new().unwrap().start_session();
    for (input, code) in [
        (" private-example", "invalid_id"),
        ("private-example", "unknown_message"),
    ] {
        let error = session
            .dispatch(Action::Select { id: input.into() })
            .err()
            .unwrap();
        assert_eq!(error.to_string(), code);
        assert!(!format!("{error:?}").contains("private-example"));
    }
    assert!(matches!(session.state().unwrap().phase, Phase::Choosing));
    assert!(matches!(
        session.dispatch(Action::Play),
        Err(TalkError::InvalidTransition)
    ));
    session
        .dispatch(Action::Select { id: "water".into() })
        .unwrap();
    let confirmed = session.dispatch(Action::Confirm).unwrap();
    assert!(confirmed.local_speech_id.is_none());
    let played = session.dispatch(Action::Play).unwrap();
    assert_eq!(played.local_speech_id.as_deref(), Some("water"));
}

#[test]
fn a_poisoned_session_fails_without_affecting_another_handle() {
    let talk = Talk::new().unwrap();
    let session = talk.start_session();
    let copy = Arc::clone(&session);
    let failed = std::thread::spawn(move || {
        let _guard = copy.0.lock().unwrap();
        panic!("simulated host failure");
    });
    assert!(failed.join().is_err());
    assert!(matches!(
        session.state(),
        Err(TalkError::SessionUnavailable)
    ));
    assert!(matches!(
        session.dispatch(Action::Reset),
        Err(TalkError::SessionUnavailable)
    ));
    assert!(matches!(
        talk.start_session().state().unwrap().phase,
        Phase::Choosing
    ));
}

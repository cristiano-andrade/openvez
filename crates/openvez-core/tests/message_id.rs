use openvez_core::{MessageId, MessageIdError};

#[test]
fn preserves_the_exact_key() {
    for key in ["music", "more_time", "two words"] {
        assert_eq!(MessageId::new(key).unwrap().as_str(), key);
    }
}

#[test]
fn equality_is_case_sensitive_and_based_on_content() {
    let music = MessageId::new("music").unwrap();
    assert_eq!(music, MessageId::new("music").unwrap());
    assert_ne!(music, MessageId::new("Music").unwrap());
    assert_ne!(music, MessageId::new("more_time").unwrap());
}

#[test]
fn rejects_empty_and_whitespace_only_input() {
    for value in ["", " ", "\t\n", "\u{2003}\u{a0}"] {
        assert_eq!(MessageId::new(value), Err(MessageIdError::Empty));
    }
}

#[test]
fn rejects_surrounding_whitespace_instead_of_trimming() {
    for value in [" music", "music ", "\tmore_time\n", "music\u{a0}"] {
        assert_eq!(
            MessageId::new(value),
            Err(MessageIdError::SurroundingWhitespace)
        );
    }
}

#[test]
fn diagnostics_keep_choices_private() {
    let id = MessageId::new("music").unwrap();
    assert!(!format!("{id:?}").contains("music"));
    for input in [" music", ""] {
        let error = MessageId::new(input).unwrap_err();
        assert!(!error.to_string().is_empty());
        assert!(!error.to_string().contains("music"));
    }
}

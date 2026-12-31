use super::*;
use openvez_core::{BoardErrorKind, MessageId};
use serde_json::{Value, json};
use std::collections::BTreeSet;

fn parse(json: &str) -> Value {
    serde_json::from_str(json).unwrap()
}

fn failure(board: &str, pt_br: &str, en: &str) -> ContentError {
    let error = MyTurn::from_sources(board, pt_br, en, ICONS)
        .err()
        .expect("invalid content");
    assert!(!format!("{error} {error:?}").contains("private-example"));
    error
}

#[test]
fn preserves_card_icons_and_quick_reply_order() {
    let talk = MyTurn::load().unwrap();
    let cards: Vec<_> = talk
        .cards()
        .map(|(card, icon)| (card.id().as_str(), icon))
        .collect();
    assert_eq!(
        cards,
        [
            ("music", Icon::MusicNote),
            ("photos", Icon::Photo),
            ("water", Icon::WaterDrop),
            ("rest", Icon::Moon),
            ("something_else", Icon::SpeechBubble),
            ("more_time", Icon::Clock),
        ]
    );
    let replies: Vec<_> = talk
        .board()
        .quick_replies()
        .iter()
        .map(MessageId::as_str)
        .collect();
    assert_eq!(replies, ["yes", "no", "something_else", "more_time"]);
}

#[test]
fn both_catalogs_resolve_every_message_and_control_verbatim() {
    let talk = MyTurn::load().unwrap();
    let pt = parse(PT_BR);
    let en = parse(EN);
    for section in ["messages", "ui"] {
        let keys = |file: &Value| {
            file[section]
                .as_object()
                .unwrap()
                .keys()
                .cloned()
                .collect::<BTreeSet<_>>()
        };
        assert_eq!(keys(&pt), keys(&en));
    }
    for file in [pt, en] {
        let catalog = talk.catalog(file["locale"].as_str());
        assert_eq!(catalog.locale(), file["locale"]);
        for (key, value) in file["messages"].as_object().unwrap() {
            let message = catalog.message(&MessageId::new(key).unwrap()).unwrap();
            assert_eq!(message.label, value["label"]);
            assert_eq!(message.text, value["text"]);
        }
        for (key, value) in file["ui"].as_object().unwrap() {
            assert_eq!(catalog.ui(key), value.as_str());
        }
        assert!(
            catalog
                .message(&MessageId::new("unknown").unwrap())
                .is_none()
        );
        assert_eq!(catalog.ui("unknown"), None);
    }
}

#[test]
fn a_language_change_keeps_the_id_and_switches_both_strings() {
    let talk = MyTurn::load().unwrap();
    let id = &talk.board().quick_replies()[1];
    let pt = talk.catalog(None);
    assert_eq!(pt.locale(), "pt-BR");
    assert_eq!(pt.ui("review"), Some("É isso que você quer dizer?"));
    assert_eq!(pt.message(id).unwrap().label, "Não");
    assert_eq!(pt.message(id).unwrap().text, "Não.");
    let en = talk.catalog(Some("en"));
    assert_eq!(en.ui("correct"), Some("That’s not it"));
    assert_eq!(en.message(id).unwrap().label, "No");
    assert_eq!(en.message(id).unwrap().text, "No.");
    assert_eq!(talk.catalog(Some("fr")).locale(), "pt-BR");
}

#[test]
fn default_language_comes_from_the_board() {
    let mut board = parse(BOARD);
    board["default_locale"] = json!("en");
    let talk = MyTurn::from_sources(&board.to_string(), PT_BR, EN, ICONS).unwrap();
    assert_eq!(talk.catalog(None).locale(), "en");
    assert_eq!(talk.catalog(Some("pt-BR")).locale(), "pt-BR");
}

#[test]
fn a_missing_reply_translation_fails_even_when_the_default_is_complete() {
    let mut en = parse(EN);
    en["messages"].as_object_mut().unwrap().remove("no");
    let error = failure(BOARD, PT_BR, &en.to_string());
    assert_eq!(
        error,
        ContentError::MissingTranslation {
            locale: "en",
            field: BoardField::QuickReply(1),
            part: "message"
        }
    );
    assert_eq!(
        error.to_string(),
        "en.json: missing or blank message for quick_replies[1]"
    );
}

#[test]
fn rejects_missing_or_blank_message_fields() {
    for part in ["text", "label"] {
        let mut pt = parse(PT_BR);
        for value in [None, Some(json!(" \u{2003} "))] {
            if let Some(value) = value {
                pt["messages"]["water"][part] = value;
            } else {
                pt["messages"]["water"]
                    .as_object_mut()
                    .unwrap()
                    .remove(part);
            }
            assert_eq!(
                failure(BOARD, &pt.to_string(), EN),
                ContentError::MissingTranslation {
                    locale: "pt-BR",
                    field: BoardField::CardId(2),
                    part
                }
            );
        }
    }
}

#[test]
fn detects_a_missing_icon_mapping_or_unknown_board_key() {
    let expected = ContentError::UnknownIcon(BoardField::CardIcon(0));
    let mut mappings = ICONS.to_vec();
    mappings.retain(|(_, icon)| *icon != Icon::MusicNote);
    let missing = MyTurn::from_sources(BOARD, PT_BR, EN, &mappings);
    assert_eq!(missing.err(), Some(expected));
    let mut board = parse(BOARD);
    board["cards"][0]["icon"] = json!("private-example");
    assert_eq!(failure(&board.to_string(), PT_BR, EN), expected);
}

#[test]
fn identifies_a_broken_reference_without_revealing_the_id() {
    for (path, field) in [
        ("/cards/3/id", BoardField::CardId(3)),
        ("/quick_replies/0", BoardField::QuickReply(0)),
    ] {
        let mut board = parse(BOARD);
        *board.pointer_mut(path).unwrap() = json!("private-example");
        assert_eq!(
            failure(&board.to_string(), PT_BR, EN),
            ContentError::UnknownMessage(field)
        );
    }
}

#[test]
fn required_controls_cannot_be_blank_or_missing_in_both_languages() {
    let mut pt = parse(PT_BR);
    let mut en = parse(EN);
    en["ui"]["resume"] = json!("  ");
    assert_eq!(
        failure(BOARD, PT_BR, &en.to_string()),
        ContentError::MissingUi {
            locale: "en",
            key: "resume"
        }
    );
    for file in [&mut pt, &mut en] {
        file["ui"].as_object_mut().unwrap().remove("resume");
    }
    assert_eq!(
        failure(BOARD, &pt.to_string(), &en.to_string()),
        ContentError::MissingUi {
            locale: "pt-BR",
            key: "resume"
        }
    );
}

#[test]
fn rejects_unused_catalog_keys() {
    let mut pt = parse(PT_BR);
    pt["messages"]["private-example"] = pt["messages"]["music"].clone();
    assert_eq!(
        failure(BOARD, &pt.to_string(), EN),
        ContentError::ExtraMessage("pt-BR")
    );
    let mut en = parse(EN);
    en["ui"]["private-example"] = json!("unused");
    assert_eq!(
        failure(BOARD, PT_BR, &en.to_string()),
        ContentError::ExtraUi("en")
    );
}

#[test]
fn validates_board_version_and_catalog_locales() {
    let mut board = parse(BOARD);
    board["schema_version"] = json!(2);
    assert!(matches!(
        failure(&board.to_string(), PT_BR, EN),
        ContentError::Board(error) if error.kind == BoardErrorKind::UnsupportedVersion
    ));
    let mut board = parse(BOARD);
    board["locales"][1] = json!("fr");
    assert_eq!(
        failure(&board.to_string(), PT_BR, EN),
        ContentError::BoardLocales
    );
    assert_eq!(
        failure(BOARD, EN, PT_BR),
        ContentError::WrongLocale("pt-BR")
    );
}

#[test]
fn malformed_catalogs_report_the_file_and_position_only() {
    let error = failure(BOARD, PT_BR, r#"{"private-example": true}"#);
    assert!(matches!(
        error,
        ContentError::InvalidCatalog {
            locale: "en",
            line: 1,
            column: 1..
        }
    ));
}

#[test]
fn catalogs_and_messages_require_named_fields() {
    let mut en = parse(EN);
    let array = json!([en["locale"], en["messages"], en["ui"]]);
    assert!(matches!(
        failure(BOARD, PT_BR, &array.to_string()),
        ContentError::InvalidCatalog { .. }
    ));
    for invalid in [
        json!(["private-example", "private-example"]),
        json!({"label":"No", "text":"No.", "private-example": "extra"}),
        json!({"label":"No", "text": null}),
    ] {
        en["messages"]["no"] = invalid;
        assert!(matches!(
            failure(BOARD, PT_BR, &en.to_string()),
            ContentError::InvalidCatalog { .. }
        ));
    }
}

#[test]
fn a_second_translation_cannot_silently_replace_the_first() {
    let en = parse(EN).to_string();
    let repeated_message = en.replace(
        r#""no":"#,
        r#""no": {"label":"private-example","text":"private-example"}, "no":"#,
    );
    let repeated_control = en.replace(
        r#""correct":"#,
        r#""correct": "private-example", "correct":"#,
    );
    for catalog in [repeated_message, repeated_control] {
        assert!(matches!(
            failure(BOARD, PT_BR, &catalog),
            ContentError::InvalidCatalog { locale: "en", .. }
        ));
    }
}

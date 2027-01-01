use openvez_core::Board;
use openvez_core::editable::{
    EditError as Error, EditableBoard, MAX_BYTES, MAX_CARDS, MAX_CATEGORIES, MAX_LABEL_CHARS,
    MAX_TEXT_CHARS,
};
use serde_json::{Value, json};

const BUNDLED: &str = include_str!("../../../docs/architecture/examples/board.json");
const LOCAL: &str = include_str!("../../../docs/architecture/examples/editable-board.json");

fn example() -> Value {
    serde_json::from_str(LOCAL).unwrap()
}

fn read(json: &str) -> Result<EditableBoard, Error> {
    EditableBoard::from_json(json, &Board::from_json(BUNDLED).unwrap())
}

fn reject(path: &str, value: Value, expected: Error) {
    let mut data = example();
    *data.pointer_mut(path).unwrap() = value;
    assert_eq!(read(&data.to_string()).unwrap_err(), expected, "{path}");
}

#[test]
fn edits_apply_the_same_checks_as_loading_the_document() {
    let bundled = Board::from_json(BUNDLED).unwrap();
    let saved = read(LOCAL).unwrap();
    let build = |cards| {
        EditableBoard::from_parts(
            saved.default_locale(),
            saved.categories().to_vec(),
            cards,
            &bundled,
        )
    };
    let mut cards = saved.cards().to_vec();
    assert_eq!(build(cards.clone()).unwrap(), saved);
    cards[1].id = cards[0].id;
    assert_eq!(build(cards), Err(Error::DuplicateCard(1)));
    assert_eq!(build(vec![]).unwrap().categories().len(), 2);
}

#[test]
fn bilingual_round_trip_keeps_local_content_out_of_bundled_boards() {
    let board = read(LOCAL).unwrap();
    assert_eq!(board.schema_version(), 1);
    assert_eq!(serde_json::to_value(&board).unwrap(), example());
    assert_eq!(
        read(&serde_json::to_string(&board).unwrap()).unwrap(),
        board
    );
    assert_eq!(format!("{board:?}"), "EditableBoard(..)");
    assert!(Board::from_json(LOCAL).is_err());
    assert_eq!(read(BUNDLED), Err(Error::InvalidDocument));
    assert_eq!(Board::from_json(BUNDLED).unwrap().cards().len(), 6);
}

#[test]
fn fallback_uses_one_complete_translation_and_its_voice_locale() {
    let board = read(LOCAL).unwrap();
    let [first, second] = board.cards() else {
        panic!()
    };
    assert_eq!(board.default_locale(), "pt-BR");
    assert_eq!(
        board.category_label(first.category_id, "EN").unwrap().label,
        "At school"
    );
    let phrase = board.phrase(first.id, "EN").unwrap();
    assert_eq!(phrase.locale, "en");
    assert_eq!(phrase.label, "Help");
    assert_eq!(phrase.text, "Can you help me?");
    assert_eq!(
        board.phrase(first.id, "fr").unwrap().text,
        "Pode me ajudar?"
    );
    assert_eq!(
        board
            .category_label(second.category_id, "en")
            .unwrap()
            .label,
        "No parque"
    );
    let fallback = board.phrase(second.id, "en").unwrap();
    assert_eq!(fallback.locale, "pt-BR");
    assert_eq!(fallback.label, "Pássaros");
    assert_eq!(fallback.text, "Quero ver os pássaros.");
    assert!(board.phrase(first.category_id, "en").is_none());
    assert!(board.category_label(first.id, "en").is_none());

    let mut data = example();
    data["default_locale"] = json!("en");
    data["cards"].as_array_mut().unwrap().pop();
    data["categories"].as_array_mut().unwrap().pop();
    let english = read(&data.to_string()).unwrap();
    assert_eq!(english.phrase(first.id, "fr").unwrap().locale, "en");
}

#[test]
fn renaming_and_reordering_do_not_change_identity_or_references() {
    let original = read(LOCAL).unwrap();
    let card = &original.cards()[0];
    let mut data = example();
    data["cards"][0]["translations"][1]["label"] = json!("A hand");
    data["categories"][0]["labels"][1]["label"] = json!("School");
    for key in ["categories", "cards"] {
        data[key].as_array_mut().unwrap().reverse();
    }
    let edited = read(&data.to_string()).unwrap();
    assert_eq!(edited.cards()[1].id, card.id);
    assert_eq!(edited.cards()[1].category_id, edited.categories()[1].id);
    assert_eq!(edited.phrase(card.id, "en").unwrap().label, "A hand");
    assert_eq!(
        edited.category_label(card.category_id, "en").unwrap().label,
        "School"
    );
}

#[test]
fn checks_ids_references_version_and_bundled_symbols() {
    reject("/schema_version", json!(2), Error::UnsupportedVersion);
    for invalid in [json!(0), json!(-1), json!(4294967296_u64), json!("no")] {
        reject("/cards/0/id", invalid, Error::InvalidDocument);
    }
    reject("/categories/1/id", json!(10), Error::DuplicateCategory(1));
    reject("/cards/1/id", json!(41), Error::DuplicateCard(1));
    reject("/cards/0/id", json!(20), Error::DuplicateCard(0));
    for missing in [41, 99] {
        reject(
            "/cards/1/category_id",
            json!(missing),
            Error::MissingCategory(1),
        );
    }
    reject("/cards/1/icon", json!("outside"), Error::UnknownIcon(1));
}

#[test]
fn requires_unique_supported_locales_and_a_complete_default() {
    reject("/default_locale", json!("fr"), Error::UnsupportedDefault);
    reject("/categories/0/labels", json!([]), Error::InvalidLabels(0));
    reject(
        "/cards/1/translations",
        json!([]),
        Error::InvalidTranslations(1),
    );
    for tag in ["pt-BR", "EN", "fr"] {
        reject(
            "/categories/0/labels/1/locale",
            json!(tag),
            Error::InvalidLabels(0),
        );
        reject(
            "/cards/0/translations/1/locale",
            json!(tag),
            Error::InvalidTranslations(0),
        );
    }
    reject(
        "/categories/1/labels/0/locale",
        json!("en"),
        Error::InvalidLabels(1),
    );
    reject(
        "/cards/1/translations/0/locale",
        json!("en"),
        Error::InvalidTranslations(1),
    );
    reject(
        "/cards/0/translations/1",
        json!({"locale":"en","label":"Help"}),
        Error::InvalidDocument,
    );
}

#[test]
fn text_limits_count_unicode_scalars_and_reject_blank_or_multiline_input() {
    for invalid in [
        "",
        "\u{2003}",
        " word",
        "word ",
        "a\u{0}b",
        "a\nb",
        "a\u{2028}b",
    ] {
        reject(
            "/categories/0/labels/0/label",
            json!(invalid),
            Error::InvalidLabels(0),
        );
        reject(
            "/cards/0/translations/1/label",
            json!(invalid),
            Error::InvalidTranslations(0),
        );
        reject(
            "/cards/0/translations/1/text",
            json!(invalid),
            Error::InvalidTranslations(0),
        );
    }
    let mut data = example();
    for (path, max, error) in [
        (
            "/categories/0/labels/0/label",
            MAX_LABEL_CHARS,
            Error::InvalidLabels(0),
        ),
        (
            "/cards/0/translations/1/label",
            MAX_LABEL_CHARS,
            Error::InvalidTranslations(0),
        ),
        (
            "/cards/0/translations/1/text",
            MAX_TEXT_CHARS,
            Error::InvalidTranslations(0),
        ),
    ] {
        *data.pointer_mut(path).unwrap() = json!("🦜".repeat(max));
        reject(path, json!("🦜".repeat(max + 1)), error);
    }
    read(&data.to_string()).unwrap();
}

#[test]
fn rejects_unnamed_duplicate_or_extra_fields_without_echoing_input() {
    for json in [
        r#"[1,"pt-BR",[],[]]"#.to_owned(),
        LOCAL.replace("\"id\": 10", "\"id\": 10, \"id\": 11"),
        LOCAL.replace(
            "\"label\": \"Help\"",
            "\"label\":\"Help\",\"label\":\"private\"",
        ),
        LOCAL.replace(
            "\"text\": \"Can you help me?\"",
            "\"text\": \"private\", \"private\": 1",
        ),
        LOCAL.replace("\"cards\":", "\"quick_replies\": [\"no\"], \"cards\":"),
        LOCAL.replace("\"cards\":", "\"private\":"),
        LOCAL.replace("\"Help\"", "\" private\""),
    ] {
        let error = read(&json).unwrap_err();
        assert!(!format!("{error:?} {error}").contains("private"));
        assert!(std::error::Error::source(&error).is_none());
    }
    reject(
        "/categories/1",
        json!([20, [{"locale":"pt-BR","label":"Park"}]]),
        Error::InvalidDocument,
    );
    reject(
        "/cards/0/translations/1",
        json!(["en", "Help", "Can you help me?"]),
        Error::InvalidDocument,
    );
}

#[test]
fn allows_empty_lists_and_enforces_document_limits() {
    let mut data = json!({"schema_version":1,"default_locale":"pt-BR","categories":[],"cards":[]});
    read(&data.to_string()).unwrap();
    let full = LOCAL.to_owned() + &" ".repeat(MAX_BYTES - LOCAL.len());
    assert_eq!(full.len(), MAX_BYTES);
    read(&full).unwrap();
    assert_eq!(read(&(full + " ")), Err(Error::LimitExceeded));

    for (key, limit, start) in [("categories", MAX_CATEGORIES, 1), ("cards", MAX_CARDS, 100)] {
        let mut entry = example()[key][0].clone();
        let list = data[key].as_array_mut().unwrap();
        for id in start..start + limit {
            entry["id"] = json!(id);
            list.push(entry.clone());
        }
        read(&data.to_string()).unwrap();
        let mut extra = data.clone();
        entry["id"] = json!(start + limit);
        extra[key].as_array_mut().unwrap().push(entry);
        assert_eq!(read(&extra.to_string()), Err(Error::LimitExceeded));
    }
}

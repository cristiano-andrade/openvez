use openvez_core::{Board, BoardError, BoardErrorKind as Kind, BoardField as Field};
use serde_json::{Value, json};

const EXAMPLE: &str = include_str!("../../../docs/architecture/examples/board.json");

fn example() -> Value {
    serde_json::from_str(EXAMPLE).unwrap()
}

fn reject(input: &Value, field: Field, kind: Kind) {
    let error = Board::from_json(&input.to_string()).unwrap_err();
    assert_eq!(error, BoardError { field, kind });
    assert!(error.to_string().starts_with(&format!("{field}: ")));
}

#[test]
fn round_trip_preserves_the_order_and_shared_choices() {
    let board = Board::from_json(EXAMPLE).unwrap();
    assert_eq!(board.schema_version(), 1);
    assert_eq!(board.id(), "my_turn");
    assert_eq!(board.default_locale(), "pt-BR");
    assert_eq!(board.locales(), ["pt-BR", "en"]);
    assert_eq!(board.cards()[0].icon(), "music_note");

    let cards: Vec<_> = board.cards().iter().map(|c| c.id().as_str()).collect();
    assert_eq!(
        cards,
        [
            "music",
            "photos",
            "water",
            "rest",
            "something_else",
            "more_time"
        ]
    );
    let replies: Vec<_> = board.quick_replies().iter().map(|id| id.as_str()).collect();
    assert_eq!(replies, ["yes", "no", "something_else", "more_time"]);

    let encoded = serde_json::to_string(&board).unwrap();
    assert_eq!(serde_json::from_str::<Value>(&encoded).unwrap(), example());
    assert_eq!(Board::from_json(&encoded).unwrap(), board);
}

#[test]
fn reordering_requires_a_permutation_and_preserves_the_template() {
    let board = Board::from_json(EXAMPLE).unwrap();
    let layout = Board::from_json(include_str!(
        "../../../docs/architecture/examples/shared-board.json"
    ))
    .unwrap();
    let mut ids: Vec<_> = layout
        .cards()
        .iter()
        .map(|card| card.id().as_str())
        .collect();
    assert_eq!(board.with_card_order(&ids).as_ref(), Some(&layout));
    assert!(board.with_card_order(&ids[1..]).is_none());
    ids[0] = ids[1];
    assert!(board.with_card_order(&ids).is_none());
    ids[0] = "unknown";
    assert!(board.with_card_order(&ids).is_none());
    assert_eq!(serde_json::to_value(board).unwrap(), example());
}

#[test]
fn accepts_an_independent_board_without_a_product_catalog() {
    let mut input = example();
    input["id"] = json!("second_board");
    input["default_locale"] = json!("zh-Hant-TW");
    input["locales"] = json!(["fr", "zh-Hant-TW"]);
    input["cards"] = json!([{"id": "a new key", "icon": "new-icon_2"}]);
    input["quick_replies"] = json!(["another", "a new key"]);
    let board = Board::from_json(&input.to_string()).unwrap();
    assert_eq!(serde_json::to_value(board).unwrap(), input);
}

#[test]
fn rejects_unsupported_versions_before_interpreting_the_rest() {
    for version in [0, 2, 99] {
        reject(
            &json!({"schema_version": version}),
            Field::SchemaVersion,
            Kind::UnsupportedVersion,
        );
    }
}

#[test]
fn rejects_invalid_ids_without_normalizing_the_input() {
    for invalid in ["", " \t", "\u{2003}", " leading", "trailing "] {
        let mut input = example();
        input["id"] = json!(invalid);
        reject(&input, Field::Id, Kind::InvalidId);
        let mut input = example();
        input["cards"][3]["id"] = json!(invalid);
        reject(&input, Field::CardId(3), Kind::InvalidId);
        let mut input = example();
        input["quick_replies"][1] = json!(invalid);
        reject(&input, Field::QuickReply(1), Kind::InvalidId);
    }
}

#[test]
fn reports_the_second_occurrence_in_each_collection() {
    let mut input = example();
    input["cards"][4]["id"] = input["cards"][0]["id"].clone();
    reject(&input, Field::CardId(4), Kind::Duplicate);
    let mut input = example();
    input["quick_replies"][3] = input["quick_replies"][0].clone();
    reject(&input, Field::QuickReply(3), Kind::Duplicate);
    let mut input = example();
    input["locales"][1] = json!("PT-br");
    reject(&input, Field::Locale(1), Kind::Duplicate);
}

#[test]
fn requires_well_formed_locales_and_an_exact_default() {
    for invalid in ["", " en", "pt_BR", "en--US", "en/secret"] {
        let mut input = example();
        input["locales"][1] = json!(invalid);
        reject(&input, Field::Locale(1), Kind::InvalidLocale);
        let mut input = example();
        input["default_locale"] = json!(invalid);
        reject(&input, Field::DefaultLocale, Kind::InvalidLocale);
    }
    for absent in ["fr", "pt-br"] {
        let mut input = example();
        input["default_locale"] = json!(absent);
        reject(&input, Field::DefaultLocale, Kind::DefaultLocaleNotListed);
    }
    let mut input = example();
    input["locales"] = json!([]);
    reject(&input, Field::DefaultLocale, Kind::DefaultLocaleNotListed);
}

#[test]
fn icon_keys_cannot_reference_files_or_urls() {
    for invalid in [
        "",
        " ",
        " clock",
        "a b",
        "../photo",
        "a.svg",
        "https://example.org/x",
    ] {
        let mut input = example();
        input["cards"][2]["icon"] = json!(invalid);
        reject(&input, Field::CardIcon(2), Kind::InvalidIcon);
    }
}

#[test]
fn malformed_fields_have_safe_locations() {
    reject(&json!([]), Field::Document, Kind::InvalidShape);
    for (pointer, field, expected) in [
        ("/schema_version", Field::SchemaVersion, "schema_version"),
        ("/id", Field::Id, "id"),
        ("/locales", Field::Locales, "locales"),
        ("/locales/0", Field::Locale(0), "locales[0]"),
        ("/default_locale", Field::DefaultLocale, "default_locale"),
        ("/cards", Field::Cards, "cards"),
        ("/cards/1", Field::Card(1), "cards[1]"),
        ("/cards/1/id", Field::CardId(1), "cards[1].id"),
        ("/cards/1/icon", Field::CardIcon(1), "cards[1].icon"),
        ("/quick_replies", Field::QuickReplies, "quick_replies"),
        ("/quick_replies/2", Field::QuickReply(2), "quick_replies[2]"),
    ] {
        assert_eq!(field.to_string(), expected);
        let mut input = example();
        *input.pointer_mut(pointer).unwrap() = Value::Null;
        reject(&input, field, Kind::InvalidShape);
    }
    let mut input = example();
    input["cards"][0].as_object_mut().unwrap().remove("icon");
    reject(&input, Field::CardIcon(0), Kind::InvalidShape);
}

#[test]
fn diagnostics_do_not_include_untrusted_content() {
    let mut input = example();
    input["id"] = json!("private-example");
    input["cards"][1]["icon"] = json!("private-example");
    let board = Board::from_json(&input.to_string()).unwrap();
    assert!(!format!("{board:?} {:?}", board.cards()).contains("private-example"));
    input["cards"][1]["id"] = json!("private-example ");
    let error = Board::from_json(&input.to_string()).unwrap_err();
    assert_eq!(error.field.to_string(), "cards[1].id");
    assert!(error.to_string().contains("cards[1].id"));
    let malformed = Board::from_json(r#"{"private-example": "#).unwrap_err();
    assert_eq!(malformed.kind, Kind::InvalidJson);
    for failure in [error, malformed] {
        assert!(!format!("{failure} {failure:?}").contains("private-example"));
        assert!(std::error::Error::source(&failure).is_none());
    }
}

#[test]
fn rejects_ambiguous_object_keys_and_unknown_fields() {
    let repeated_version = EXAMPLE.replacen('{', r#"{"schema_version": 2,"#, 1);
    let mut input = example();
    input["cards"] = json!([{"id":"example","icon":"star"}]);
    let repeated_id = input.to_string().replace(
        r#""id":"example""#,
        r#""id":"private-example","id":"example""#,
    );
    let unknown_key = EXAMPLE.replacen('{', r#"{"private-example": 1,"#, 1);
    for (json, field) in [
        (repeated_version, Field::Document),
        (repeated_id, Field::Card(0)),
        (unknown_key, Field::Document),
    ] {
        let error = Board::from_json(&json).unwrap_err();
        assert_eq!(
            error,
            BoardError {
                field,
                kind: Kind::InvalidShape
            }
        );
        assert!(!format!("{error} {error:?}").contains("private-example"));
    }
}

#[test]
fn rejects_positional_cards_and_wrong_collection_types() {
    let mut input = example();
    input["cards"][0] = json!(["example", "star"]);
    reject(&input, Field::Card(0), Kind::InvalidShape);
    input["cards"] = json!({"id": "example", "icon": "star"});
    reject(&input, Field::Cards, Kind::InvalidShape);
    let mut input = example();
    input["quick_replies"] = json!("example");
    reject(&input, Field::QuickReplies, Kind::InvalidShape);
    let mut input = example();
    input["schema_version"] = json!("1");
    reject(&input, Field::SchemaVersion, Kind::InvalidShape);
}

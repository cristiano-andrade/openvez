use openvez_core::editable::{EditableBoard, Label};
use openvez_talk::{
    MyTurn,
    editor::{Action, Draft, LayoutChange::*},
};
use std::num::NonZeroU32;

const LOCAL: &str = include_str!("../../../docs/architecture/examples/editable-board.json");

fn id(n: u32) -> NonZeroU32 {
    NonZeroU32::new(n).unwrap()
}

fn name(locale: &str, label: &str) -> Label {
    Label {
        locale: locale.to_owned(),
        label: label.to_owned(),
    }
}

fn order(board: &EditableBoard) -> Vec<(u32, u32)> {
    board
        .cards()
        .iter()
        .map(|c| (c.category_id.get(), c.id.get()))
        .collect()
}

#[test]
fn create_before_the_first_card_and_keep_ids_unique() {
    let talk = MyTurn::load().unwrap();
    let first = Create(name("en", "Outdoors")).preview(&talk, None).unwrap();
    let next = Create(name("en", "Home"))
        .preview(&talk, Some(&first))
        .unwrap();
    let mut draft = Draft::start(Action::Add, Some(&next), "pt-BR").unwrap();
    draft.category_id = Some(next.categories()[1].id);
    draft.phrase.label = "Window".into();
    draft.phrase.text = "Open the window.".into();
    let board = draft.preview(&talk, Some(&next)).unwrap();
    assert_eq!(order(&board), [(2, 3)]);
    assert!(first.cards().is_empty());
    assert_eq!(first.categories().len(), 1);
    assert!(
        Create(name("en", "   "))
            .preview(&talk, Some(&board))
            .is_none()
    );
    assert_eq!(board.category_label(id(2), "pt-BR").unwrap().label, "Home");
}

#[test]
fn rename_preserves_translations_and_does_not_touch_the_source() {
    let talk = MyTurn::load().unwrap();
    let saved = EditableBoard::from_json(LOCAL, talk.board()).unwrap();
    let rename = Rename {
        category: id(10),
        name: name("en", "School"),
    };
    let next = rename.preview(&talk, Some(&saved)).unwrap();
    assert_eq!(next.category_label(id(10), "en").unwrap().label, "School");
    assert_eq!(
        next.category_label(id(10), "pt-BR").unwrap().label,
        "Na escola"
    );
    assert_eq!(
        saved.category_label(id(10), "en").unwrap().label,
        "At school"
    );
    assert!(next.cards() == saved.cards());
}

#[test]
fn move_last_card_reorder_and_remove_an_empty_category() {
    let talk = MyTurn::load().unwrap();
    let saved = EditableBoard::from_json(LOCAL, talk.board()).unwrap();
    let move_to = |position| Move {
        card: id(42),
        destination: id(10),
        position,
    };
    let first = move_to(1).preview(&talk, Some(&saved)).unwrap();
    assert_eq!(order(&first), [(10, 42), (10, 41)]);
    let last = move_to(2).preview(&talk, Some(&first)).unwrap();
    assert_eq!(order(&last), [(10, 41), (10, 42)]);
    assert!(move_to(0).preview(&talk, Some(&first)).is_none());
    assert!(move_to(3).preview(&talk, Some(&first)).is_none());
    let back = Move {
        card: id(42),
        destination: id(20),
        position: 1,
    };
    assert_eq!(back.preview(&talk, Some(&last)).unwrap(), saved);
    let remove = Remove {
        category: id(20),
        destination: None,
    };
    let removed = remove.preview(&talk, Some(&last)).unwrap();
    assert_eq!(removed.categories().len(), 1);
    assert!(removed.cards() == last.cards());
    assert_eq!(order(&saved), [(10, 41), (20, 42)]);
}

#[test]
fn removing_a_group_preserves_all_cards_and_requires_a_real_destination() {
    let talk = MyTurn::load().unwrap();
    let saved = EditableBoard::from_json(LOCAL, talk.board()).unwrap();
    let copy = Draft::start(Action::Duplicate(id(41)), Some(&saved), "en").unwrap();
    let board = copy.preview(&talk, Some(&saved)).unwrap();
    let remove = |destination| {
        Remove {
            category: id(10),
            destination,
        }
        .preview(&talk, Some(&board))
    };
    for destination in [None, Some(id(10)), Some(id(99))] {
        assert!(remove(destination).is_none());
    }
    let next = remove(Some(id(20))).unwrap();
    assert_eq!(order(&next), [(20, 42), (20, 41), (20, 1)]);
    assert!(next.phrase(id(41), "en") == saved.phrase(id(41), "en"));
    let missing = Move {
        card: id(41),
        destination: id(99),
        position: 1,
    };
    assert!(missing.preview(&talk, Some(&next)).is_none());
    assert_eq!(
        EditableBoard::from_json(&serde_json::to_string(&next).unwrap(), talk.board()).unwrap(),
        next
    );
}

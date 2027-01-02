//! Pictures belong to a local revision, never to a Talk message or the layout API.
use openvez_core::{
    Board,
    editable::{EditableBoard, MAX_BYTES},
};
use openvez_talk::editor::Action;
use serde::{Deserialize, Serialize};
use serde_json::value::{RawValue, to_raw_value};
use std::{collections::BTreeMap, num::NonZeroU32, ops::Deref, sync::Arc};

pub(crate) type Picture = Arc<str>;
type Pictures = BTreeMap<NonZeroU32, Picture>;
const MAX_PICTURES: usize = 32;
const MAX_ENCODED: usize = 4 * 1024 * 1024;

#[derive(Clone, PartialEq, Eq)]
pub(crate) struct Content {
    board: Arc<EditableBoard>,
    pictures: Arc<Pictures>,
}

impl Deref for Content {
    type Target = EditableBoard;
    fn deref(&self) -> &Self::Target {
        &self.board
    }
}

// The embedded board keeps its strict v1 format and separate size limit.
// A text-only revision remains readable by earlier versions of Talk.
#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct LocalRecord<'a> {
    picture_version: u8,
    #[serde(borrow)]
    board: &'a RawValue,
    pictures: BTreeMap<NonZeroU32, &'a str>,
}

impl Content {
    pub(super) fn picture(&self, id: NonZeroU32) -> Option<Picture> {
        self.pictures.get(&id).cloned()
    }

    pub(super) fn lost_picture(&self, old: &Self) -> bool {
        old.pictures
            .keys()
            .any(|id| !self.pictures.contains_key(id))
    }

    // Rebuild by card ID so moves preserve pictures, deletion drops them,
    // and a reused ID never inherits a deleted card's picture.
    pub(super) fn updated(
        board: EditableBoard,
        saved: Option<&Self>,
        edit: Option<(Action, Option<Picture>)>,
    ) -> Option<Self> {
        let mut pictures = Pictures::new();
        for card in board.cards() {
            let changed = match &edit {
                Some((Action::Edit(id), _)) => card.id == *id,
                Some((Action::Add | Action::Duplicate(_), _)) => {
                    !saved.is_some_and(|old| old.cards().iter().any(|c| c.id == card.id))
                }
                _ => false,
            };
            let picture = if changed {
                edit.as_ref()?.1.clone()
            } else {
                saved.and_then(|old| old.picture(card.id))
            };
            if let Some(value) = picture {
                pictures.insert(card.id, value);
            }
        }
        Self::new(board, pictures)
    }

    fn new(board: EditableBoard, pictures: Pictures) -> Option<Self> {
        if pictures.len() > MAX_PICTURES
            || pictures.values().map(|s| s.len()).sum::<usize>() > MAX_ENCODED
        {
            return None;
        }
        Some(Self {
            board: Arc::new(board),
            pictures: Arc::new(pictures),
        })
    }

    pub(super) fn encode(&self) -> String {
        if self.pictures.is_empty() {
            return serde_json::to_string(&*self.board).expect("validated board");
        }
        let board = to_raw_value(&*self.board).expect("validated board");
        serde_json::to_string(&LocalRecord {
            picture_version: 1,
            board: &board,
            pictures: self
                .pictures
                .iter()
                .map(|(id, data)| (*id, data.as_ref()))
                .collect(),
        })
        .expect("validated local revision")
    }

    pub(super) fn decode(json: &str, bundled: &Board) -> Option<Self> {
        if json.len() > MAX_BYTES + MAX_ENCODED + 1024 {
            return None;
        }
        let Ok(record) = serde_json::from_str::<LocalRecord>(json) else {
            return Self::new(
                EditableBoard::from_json(json, bundled).ok()?,
                Pictures::new(),
            );
        };
        if record.picture_version != 1 || record.pictures.len() > MAX_PICTURES {
            return None;
        }
        let board = EditableBoard::from_json(record.board.get(), bundled).ok()?;
        // A damaged attachment must not take away the label, symbol or phrase.
        let pictures = record
            .pictures
            .into_iter()
            .filter(|(id, data)| {
                board.cards().iter().any(|c| c.id == *id) && super::pictures::valid_picture(data)
            })
            .map(|(id, data)| (id, Picture::from(data)))
            .collect();
        Self::new(board, pictures)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use openvez_talk::{
        MyTurn,
        editor::{Draft, LayoutChange},
    };

    const BOARD: &str = include_str!("../../../../docs/architecture/examples/editable-board.json");

    fn id(value: u32) -> NonZeroU32 {
        NonZeroU32::new(value).unwrap()
    }

    #[test]
    fn plain_revisions_still_use_the_original_board_schema() {
        let talk = MyTurn::load().unwrap();
        let saved = Content::decode(BOARD, talk.board()).unwrap();
        let board = EditableBoard::from_json(&saved.encode(), talk.board()).unwrap();
        assert!(board == *saved);
    }

    #[test]
    fn moving_or_removing_a_copy_keeps_the_original_picture() {
        let talk = MyTurn::load().unwrap();
        let board = EditableBoard::from_json(BOARD, talk.board()).unwrap();
        let first = id(41);
        let saved = Content::new(board, Pictures::from([(first, "pixels".into())])).unwrap();
        let edit = |saved: &Content, action: Action| {
            let mut draft = Draft::start(action, Some(saved), "pt-BR").unwrap();
            if action == Action::Add {
                draft.phrase.label = "A".into();
                draft.phrase.text = "A.".into();
            }
            let board = draft.preview(&talk, Some(saved)).unwrap();
            let picture = action.source().and_then(|id| saved.picture(id));
            Content::updated(board, Some(saved), Some((action, picture))).unwrap()
        };
        let copy = edit(&saved, Action::Duplicate(first));
        let second = copy.cards()[1].id;
        let layout = LayoutChange::Move {
            card: second,
            destination: id(20),
            position: 2,
        };
        let board = layout.preview(&talk, Some(&copy)).unwrap();
        let moved = Content::updated(board, Some(&copy), None).unwrap();
        assert_eq!(moved.picture(second).as_deref(), Some("pixels"));
        let removed = edit(&moved, Action::Remove(second));
        assert!(removed.lost_picture(&moved));
        let reused = edit(&removed, Action::Add);
        assert_eq!(reused.cards()[1].id, second);
        assert!(reused.picture(second).is_none());
        assert_eq!(reused.picture(first).as_deref(), Some("pixels"));
    }

    #[test]
    fn both_picture_count_and_encoded_bytes_are_bounded() {
        let talk = MyTurn::load().unwrap();
        let board = || EditableBoard::from_json(BOARD, talk.board()).unwrap();
        let data: Picture = "a".repeat(MAX_ENCODED / MAX_PICTURES).into();
        let mut pictures: Pictures = (1..=MAX_PICTURES as u32)
            .map(|n| (id(n), data.clone()))
            .collect();
        assert!(Content::new(board(), pictures.clone()).is_some());
        pictures.insert(id(1), "a".into());
        pictures.insert(id(33), "a".into());
        assert!(Content::new(board(), pictures.clone()).is_none());
        pictures.remove(&id(33));
        pictures.insert(id(1), format!("{data}a").into());
        assert!(Content::new(board(), pictures).is_none());
    }
}

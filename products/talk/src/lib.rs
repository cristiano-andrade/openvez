//! The offline My Turn board, bilingual messages and [local sessions](MyTurn::start_session).
//!
//! ```
//! use openvez_talk::MyTurn;
//!
//! let talk = MyTurn::load()?;
//! assert_eq!(talk.catalog(None).locale(), "pt-BR");
//! let english = talk.catalog(Some("en"));
//! assert_eq!(english.ui("title"), Some("My Turn"));
//! let id = talk.board().cards()[0].id();
//! let message = english.message(id).unwrap();
//! assert_eq!(message.label, "Listen to music");
//! assert_eq!(message.text, "I want to listen to music.");
//! # Ok::<(), openvez_talk::ContentError>(())
//! ```

mod catalog;
pub mod editor;
mod error;
pub mod exchange;
mod transition;

pub use catalog::{Catalog, Message};
pub use error::ContentError;
pub use transition::{
    Event, Outcome, Phase, Session, State, Transition, TransitionError, personal_id, personal_key,
};

use openvez_core::{Board, BoardField, Card};
use std::sync::Arc;

const BOARD: &str = include_str!("../../../docs/architecture/examples/board.json");
const PT_BR: &str = include_str!("../../../docs/architecture/examples/pt-BR.json");
const EN: &str = include_str!("../../../docs/architecture/examples/en.json");

/// Artwork the host can supply for a card.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Icon {
    MusicNote,
    Photo,
    WaterDrop,
    Moon,
    SpeechBubble,
    Clock,
}

const ICONS: &[(&str, Icon)] = &[
    ("music_note", Icon::MusicNote),
    ("photo", Icon::Photo),
    ("water_drop", Icon::WaterDrop),
    ("moon", Icon::Moon),
    ("speech_bubble", Icon::SpeechBubble),
    ("clock", Icon::Clock),
];

/// A board with a known icon for each card and complete text in both languages.
#[derive(Clone)]
pub struct MyTurn {
    content: Arc<Content>,
}

struct Content {
    board: Board,
    icons: Vec<Icon>,
    default: Catalog,
    alternate: Catalog,
}

impl MyTurn {
    /// Validates the bundled files together before making any content available.
    pub fn load() -> Result<Self, ContentError> {
        Self::from_sources(BOARD, PT_BR, EN, ICONS)
    }

    fn from_sources(
        board: &str,
        pt_br: &str,
        en: &str,
        mappings: &[(&str, Icon)],
    ) -> Result<Self, ContentError> {
        let board = Board::from_json(board).map_err(ContentError::Board)?;
        let mut icons = Vec::with_capacity(board.cards().len());
        for (index, card) in board.cards().iter().enumerate() {
            let Some(&(_, icon)) = mappings.iter().find(|(key, _)| *key == card.icon()) else {
                return Err(ContentError::UnknownIcon(BoardField::CardIcon(index)));
            };
            icons.push(icon);
        }

        let [mut default, mut alternate] = catalog::load(&board, pt_br, en)?;
        if board.default_locale() == alternate.locale() {
            std::mem::swap(&mut default, &mut alternate);
        }
        let content = Content {
            board,
            icons,
            default,
            alternate,
        };
        Ok(Self {
            content: Arc::new(content),
        })
    }

    pub fn board(&self) -> &Board {
        &self.content.board
    }

    /// Pairs each card with its resolved icon in board order.
    pub fn cards(&self) -> impl ExactSizeIterator<Item = (&Card, Icon)> {
        self.board()
            .cards()
            .iter()
            .zip(self.content.icons.iter().copied())
    }

    /// An absent or unsupported language tag selects the board default.
    pub fn catalog(&self, preferred: Option<&str>) -> &Catalog {
        if preferred.is_some_and(|tag| tag.eq_ignore_ascii_case(self.content.alternate.locale())) {
            &self.content.alternate
        } else {
            &self.content.default
        }
    }
}

#[cfg(test)]
mod tests;

use openvez_core::{BoardError, BoardField};
use std::fmt;

/// A file or board location without any submitted message, ID or icon key.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ContentError {
    Board(BoardError),
    BoardLocales,
    UnknownIcon(BoardField),
    UnknownMessage(BoardField),
    InvalidCatalog {
        locale: &'static str,
        line: usize,
        column: usize,
    },
    WrongLocale(&'static str),
    MissingTranslation {
        locale: &'static str,
        field: BoardField,
        part: &'static str,
    },
    MissingUi {
        locale: &'static str,
        key: &'static str,
    },
    ExtraMessage(&'static str),
    ExtraUi(&'static str),
}

impl fmt::Display for ContentError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        use ContentError::*;
        match self {
            Board(error) => write!(f, "board.json: {error}"),
            BoardLocales => f.write_str("board.json: locales must contain exactly pt-BR and en"),
            UnknownIcon(field) => write!(f, "board.json: no icon mapping for {field}"),
            UnknownMessage(field) => write!(f, "board.json: neither catalog defines {field}"),
            InvalidCatalog {
                locale,
                line,
                column,
            } => {
                write!(f, "{locale}.json:{line}:{column}: invalid catalog format")
            }
            WrongLocale(locale) => write!(f, "{locale}.json: expected locale {locale}"),
            MissingTranslation {
                locale,
                field,
                part,
            } => {
                write!(f, "{locale}.json: missing or blank {part} for {field}")
            }
            MissingUi { locale, key } => write!(f, "{locale}.json: missing or blank ui.{key}"),
            ExtraMessage(locale) => write!(f, "{locale}.json: message absent from the board"),
            ExtraUi(locale) => write!(f, "{locale}.json: unexpected UI key"),
        }
    }
}

impl std::error::Error for ContentError {}

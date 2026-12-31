use std::fmt;

/// A location in the schema. Indices are zero-based. No keys come from the input.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BoardField {
    Document,
    SchemaVersion,
    Id,
    DefaultLocale,
    Locales,
    Locale(usize),
    Cards,
    Card(usize),
    CardId(usize),
    CardIcon(usize),
    QuickReplies,
    QuickReply(usize),
}

impl fmt::Display for BoardField {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Document => f.write_str("$"),
            Self::SchemaVersion => f.write_str("schema_version"),
            Self::Id => f.write_str("id"),
            Self::DefaultLocale => f.write_str("default_locale"),
            Self::Locales => f.write_str("locales"),
            Self::Locale(i) => write!(f, "locales[{i}]"),
            Self::Cards => f.write_str("cards"),
            Self::Card(i) => write!(f, "cards[{i}]"),
            Self::CardId(i) => write!(f, "cards[{i}].id"),
            Self::CardIcon(i) => write!(f, "cards[{i}].icon"),
            Self::QuickReplies => f.write_str("quick_replies"),
            Self::QuickReply(i) => write!(f, "quick_replies[{i}]"),
        }
    }
}

/// The first failure encountered when reading a board.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct BoardError {
    pub field: BoardField,
    pub kind: BoardErrorKind,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BoardErrorKind {
    InvalidJson,
    InvalidShape,
    UnsupportedVersion,
    InvalidId,
    InvalidLocale,
    DefaultLocaleNotListed,
    InvalidIcon,
    Duplicate,
}

impl fmt::Display for BoardError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        use BoardErrorKind::*;
        let reason = match self.kind {
            InvalidJson => "invalid JSON",
            InvalidShape => "invalid fields or type",
            UnsupportedVersion => "unsupported board version",
            InvalidId => "blank ID or surrounding whitespace",
            InvalidLocale => "invalid language tag",
            DefaultLocaleNotListed => "default locale is missing from locales",
            InvalidIcon => "invalid icon key",
            Duplicate => "duplicate entry",
        };
        write!(f, "{}: {reason}", self.field)
    }
}

impl std::error::Error for BoardError {}

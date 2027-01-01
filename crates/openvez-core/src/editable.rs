//! Local board content, separate from the bundled board and session events.

use crate::Board;
use serde::{Deserialize, Deserializer, Serialize, de};
use serde_json::value::RawValue;
use std::{collections::BTreeSet, fmt, num::NonZeroU32};

pub const MAX_BYTES: usize = 1024 * 1024;
pub const MAX_CATEGORIES: usize = 32;
pub const MAX_CARDS: usize = 256;
pub const MAX_LABEL_CHARS: usize = 64;
pub const MAX_TEXT_CHARS: usize = 280;

/// A validated local document. Only the host decides when to save a revision.
#[derive(Clone, PartialEq, Eq, Serialize)]
#[serde(transparent)]
pub struct EditableBoard(Document);

#[derive(Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Document {
    schema_version: u64,
    default_locale: String,
    #[serde(deserialize_with = "objects")]
    categories: Vec<Category>,
    #[serde(deserialize_with = "objects")]
    cards: Vec<PersonalCard>,
}

#[derive(Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Category {
    pub id: NonZeroU32,
    #[serde(deserialize_with = "objects")]
    pub labels: Vec<Label>,
}

/// IDs belong to the local document and are independent of message keys.
#[derive(Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct PersonalCard {
    pub id: NonZeroU32,
    pub category_id: NonZeroU32,
    pub icon: String,
    #[serde(deserialize_with = "objects")]
    pub translations: Vec<Phrase>,
}

#[derive(Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Label {
    pub locale: String,
    pub label: String,
}

/// Keep the label, spoken sentence and language together on fallback.
#[derive(Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Phrase {
    pub locale: String,
    pub label: String,
    pub text: String,
}

impl fmt::Debug for EditableBoard {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("EditableBoard(..)")
    }
}

/// Indices are zero-based. Neither formatting nor the error source reveals input.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum EditError {
    InvalidDocument,
    UnsupportedVersion,
    LimitExceeded,
    UnsupportedDefault,
    DuplicateCategory(usize),
    DuplicateCard(usize),
    MissingCategory(usize),
    UnknownIcon(usize),
    InvalidLabels(usize),
    InvalidTranslations(usize),
}

impl fmt::Display for EditError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::InvalidDocument => f.write_str("invalid local board document"),
            Self::UnsupportedVersion => f.write_str("unsupported local board version"),
            Self::LimitExceeded => f.write_str("local board exceeds size or item limit"),
            Self::UnsupportedDefault => f.write_str("unsupported default locale"),
            Self::DuplicateCategory(i) => write!(f, "categories[{i}].id is already in use"),
            Self::DuplicateCard(i) => write!(f, "cards[{i}].id is already in use"),
            Self::MissingCategory(i) => write!(f, "cards[{i}].category_id has no category"),
            Self::UnknownIcon(i) => write!(f, "cards[{i}].icon is unavailable"),
            Self::InvalidLabels(i) => write!(f, "categories[{i}].labels are invalid"),
            Self::InvalidTranslations(i) => write!(f, "cards[{i}].translations are invalid"),
        }
    }
}

impl std::error::Error for EditError {}

impl EditableBoard {
    /// Read local format v1 using the bundled board's supported locales and icons.
    /// Unknown fields, duplicate keys and positional records are rejected.
    pub fn from_json(json: &str, bundled: &Board) -> Result<Self, EditError> {
        if json.len() > MAX_BYTES {
            return Err(EditError::LimitExceeded);
        }
        let data: Document = object(json).ok_or(EditError::InvalidDocument)?;
        Self::validate(data, bundled)
    }

    /// Check an edited copy before it can be previewed, used or saved.
    pub fn from_parts(
        default_locale: &str,
        categories: Vec<Category>,
        cards: Vec<PersonalCard>,
        bundled: &Board,
    ) -> Result<Self, EditError> {
        let board = Self::validate(
            Document {
                schema_version: 1,
                default_locale: default_locale.to_owned(),
                categories,
                cards,
            },
            bundled,
        )?;
        if serde_json::to_vec(&board)
            .map_err(|_| EditError::InvalidDocument)?
            .len()
            > MAX_BYTES
        {
            return Err(EditError::LimitExceeded);
        }
        Ok(board)
    }

    fn validate(data: Document, bundled: &Board) -> Result<Self, EditError> {
        if data.schema_version != 1 {
            return Err(EditError::UnsupportedVersion);
        }
        if data.categories.len() > MAX_CATEGORIES || data.cards.len() > MAX_CARDS {
            return Err(EditError::LimitExceeded);
        }
        if !bundled.locales().contains(&data.default_locale) {
            return Err(EditError::UnsupportedDefault);
        }

        let mut ids = BTreeSet::new();
        for (index, category) in data.categories.iter().enumerate() {
            if !ids.insert(category.id) {
                return Err(EditError::DuplicateCategory(index));
            }
            let locales = category.labels.iter().map(|l| &l.locale);
            if !valid_locales(locales, &data.default_locale, bundled)
                || category
                    .labels
                    .iter()
                    .any(|l| !valid_text(&l.label, MAX_LABEL_CHARS))
            {
                return Err(EditError::InvalidLabels(index));
            }
        }
        for (index, card) in data.cards.iter().enumerate() {
            if !ids.insert(card.id) {
                return Err(EditError::DuplicateCard(index));
            }
            if !data.categories.iter().any(|c| c.id == card.category_id) {
                return Err(EditError::MissingCategory(index));
            }
            if !bundled.cards().iter().any(|c| c.icon() == card.icon) {
                return Err(EditError::UnknownIcon(index));
            }
            let locales = card.translations.iter().map(|t| &t.locale);
            if !valid_locales(locales, &data.default_locale, bundled)
                || card.translations.iter().any(|t| {
                    !valid_text(&t.label, MAX_LABEL_CHARS) || !valid_text(&t.text, MAX_TEXT_CHARS)
                })
            {
                return Err(EditError::InvalidTranslations(index));
            }
        }
        Ok(Self(data))
    }

    pub fn schema_version(&self) -> u64 {
        self.0.schema_version
    }

    pub fn default_locale(&self) -> &str {
        &self.0.default_locale
    }

    pub fn categories(&self) -> &[Category] {
        &self.0.categories
    }

    pub fn cards(&self) -> &[PersonalCard] {
        &self.0.cards
    }

    /// Returns None only for an unknown category ID.
    pub fn category_label(&self, id: NonZeroU32, preferred: &str) -> Option<&Label> {
        let category = self.categories().iter().find(|c| c.id == id)?;
        resolve(&category.labels, preferred, self.default_locale(), |l| {
            &l.locale
        })
    }

    /// Returns None only for an unknown card ID. Use the returned locale for speech.
    pub fn phrase(&self, id: NonZeroU32, preferred: &str) -> Option<&Phrase> {
        let card = self.cards().iter().find(|c| c.id == id)?;
        resolve(&card.translations, preferred, self.default_locale(), |t| {
            &t.locale
        })
    }
}

fn resolve<'a, T>(
    items: &'a [T],
    preferred: &str,
    default: &str,
    locale: impl Fn(&T) -> &str,
) -> Option<&'a T> {
    items
        .iter()
        .find(|t| locale(t).eq_ignore_ascii_case(preferred))
        .or_else(|| items.iter().find(|t| locale(t) == default))
}

fn valid_locales<'a>(
    locales: impl Iterator<Item = &'a String>,
    default: &str,
    bundled: &Board,
) -> bool {
    let mut seen = BTreeSet::new();
    for locale in locales {
        if !bundled.locales().contains(locale) || !seen.insert(locale.as_str()) {
            return false;
        }
    }
    seen.contains(default)
}

fn valid_text(value: &str, limit: usize) -> bool {
    !value.is_empty()
        && value.trim() == value
        && value.chars().count() <= limit
        && !value
            .chars()
            .any(|c| c.is_control() || matches!(c, '\u{2028}' | '\u{2029}'))
}

// Serde also accepts structs as positional arrays, which could swap label and speech.
fn object<T: de::DeserializeOwned>(json: &str) -> Option<T> {
    if !json.trim_start().starts_with('{') {
        return None;
    }
    serde_json::from_str(json).ok()
}

fn objects<'de, D, T>(input: D) -> Result<Vec<T>, D::Error>
where
    D: Deserializer<'de>,
    T: de::DeserializeOwned,
{
    Vec::<&RawValue>::deserialize(input)?
        .into_iter()
        .map(|raw| object(raw.get()).ok_or_else(|| de::Error::custom("invalid record")))
        .collect()
}

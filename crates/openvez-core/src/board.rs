mod error;

pub use error::{BoardError, BoardErrorKind, BoardField};

use super::{MessageId, validate_id};
use BoardErrorKind as Kind;
use BoardField as Field;
use oxilangtag::LanguageTag;
use serde::{Deserialize, Serialize};
use serde_json::{Value, value::RawValue};
use std::{collections::BTreeSet, fmt};

// Decode objects as structs so duplicate keys cannot silently overwrite values.
// Missing fields default to null for location-specific errors. Decode cards
// individually so a malformed card can be reported by its index.
#[derive(Default, Deserialize)]
#[serde(default, deny_unknown_fields)]
struct BoardInput<'a> {
    schema_version: Value,
    id: Value,
    default_locale: Value,
    locales: Value,
    #[serde(borrow)]
    cards: Option<&'a RawValue>,
    quick_replies: Value,
}

#[derive(Default, Deserialize)]
#[serde(default, deny_unknown_fields)]
struct CardInput {
    id: Value,
    icon: Value,
}

/// A validated board definition. The host resolves its icon keys and translations.
#[derive(Clone, PartialEq, Eq, Serialize)]
pub struct Board {
    schema_version: u64,
    id: String,
    default_locale: String,
    locales: Vec<String>,
    cards: Vec<Card>,
    quick_replies: Vec<MessageId>,
}

/// A message reference and its local icon key.
#[derive(Clone, PartialEq, Eq, Serialize)]
pub struct Card {
    id: MessageId,
    icon: String,
}

impl Card {
    pub fn id(&self) -> &MessageId {
        &self.id
    }

    pub fn icon(&self) -> &str {
        &self.icon
    }
}

impl Board {
    /// Reads a version 1 JSON board, preserving the order of all three lists.
    ///
    /// # Errors
    ///
    /// Returns a [`BoardError`] with a schema location and no input data.
    /// Message IDs must be unique within each list. A card and a quick reply
    /// can use the same ID.
    ///
    /// ```
    /// use openvez_core::Board;
    ///
    /// let board = Board::from_json(r#"{
    ///     "schema_version": 1, "id": "example",
    ///     "default_locale": "en", "locales": ["en"],
    ///     "cards": [{"id": "greeting", "icon": "wave"}],
    ///     "quick_replies": ["greeting"]
    /// }"#)?;
    /// assert_eq!(board.cards()[0].id(), &board.quick_replies()[0]);
    /// # Ok::<(), openvez_core::BoardError>(())
    /// ```
    pub fn from_json(json: &str) -> Result<Self, BoardError> {
        let raw: &RawValue =
            serde_json::from_str(json).map_err(|_| Field::Document.error(Kind::InvalidJson))?;
        let input: BoardInput = Field::Document.object(raw)?;
        let schema_version = input
            .schema_version
            .as_u64()
            .ok_or(Field::SchemaVersion.error(Kind::InvalidShape))?;
        if schema_version != 1 {
            return Err(Field::SchemaVersion.error(Kind::UnsupportedVersion));
        }

        let id = Field::Id.text(&input.id)?;
        validate_id(id).map_err(|_| Field::Id.error(Kind::InvalidId))?;
        let default_locale = Field::DefaultLocale.locale(&input.default_locale)?;

        Ok(Self {
            schema_version,
            id: id.to_owned(),
            default_locale: default_locale.to_owned(),
            locales: parse_locales(&input.locales, default_locale)?,
            cards: parse_cards(input.cards)?,
            quick_replies: parse_replies(&input.quick_replies)?,
        })
    }

    pub fn schema_version(&self) -> u64 {
        self.schema_version
    }

    pub fn id(&self) -> &str {
        &self.id
    }

    pub fn default_locale(&self) -> &str {
        &self.default_locale
    }

    pub fn locales(&self) -> &[String] {
        &self.locales
    }

    pub fn cards(&self) -> &[Card] {
        &self.cards
    }

    /// Reorder a copy only if every original card ID occurs exactly once.
    /// Icons, quick replies and locale metadata stay attached to the template.
    pub fn with_card_order(&self, ids: &[&str]) -> Option<Self> {
        if ids.len() != self.cards.len() {
            return None;
        }
        let mut board = self.clone();
        for (index, id) in ids.iter().enumerate() {
            let offset = board.cards[index..]
                .iter()
                .position(|card| card.id.as_str() == *id)?;
            board.cards.swap(index, index + offset);
        }
        Some(board)
    }

    pub fn quick_replies(&self) -> &[MessageId] {
        &self.quick_replies
    }
}

fn parse_locales(input: &Value, default: &str) -> Result<Vec<String>, BoardError> {
    let mut locales = Vec::new();
    let mut seen = BTreeSet::new();
    for (i, value) in Field::Locales.list(input)?.iter().enumerate() {
        let locale = Field::Locale(i).locale(value)?;
        if !seen.insert(locale.to_ascii_lowercase()) {
            return Err(Field::Locale(i).error(Kind::Duplicate));
        }
        locales.push(locale.to_owned());
    }
    if !locales.iter().any(|tag| tag == default) {
        return Err(Field::DefaultLocale.error(Kind::DefaultLocaleNotListed));
    }
    Ok(locales)
}

fn parse_cards(input: Option<&RawValue>) -> Result<Vec<Card>, BoardError> {
    let invalid = Field::Cards.error(Kind::InvalidShape);
    let entries: Vec<&RawValue> =
        serde_json::from_str(input.ok_or(invalid)?.get()).map_err(|_| invalid)?;
    let mut cards = Vec::with_capacity(entries.len());
    for (i, entry) in entries.into_iter().enumerate() {
        let card: CardInput = Field::Card(i).object(entry)?;
        let id = Field::CardId(i).message(&card.id)?;
        let icon = Field::CardIcon(i).text(&card.icon)?;
        if icon.is_empty()
            || !icon
                .bytes()
                .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'_' | b'-'))
        {
            return Err(Field::CardIcon(i).error(Kind::InvalidIcon));
        }
        cards.push(Card {
            id,
            icon: icon.to_owned(),
        });
    }
    check_unique(cards.iter().map(Card::id), Field::CardId)?;
    Ok(cards)
}

fn parse_replies(input: &Value) -> Result<Vec<MessageId>, BoardError> {
    let replies = Field::QuickReplies
        .list(input)?
        .iter()
        .enumerate()
        .map(|(i, value)| Field::QuickReply(i).message(value))
        .collect::<Result<Vec<_>, _>>()?;
    check_unique(replies.iter(), Field::QuickReply)?;
    Ok(replies)
}

fn check_unique<'a>(
    ids: impl Iterator<Item = &'a MessageId>,
    field: fn(usize) -> Field,
) -> Result<(), BoardError> {
    let mut seen = BTreeSet::new();
    for (i, id) in ids.enumerate() {
        if !seen.insert(id.as_str()) {
            return Err(field(i).error(Kind::Duplicate));
        }
    }
    Ok(())
}

impl Field {
    fn error(self, kind: Kind) -> BoardError {
        BoardError { field: self, kind }
    }

    fn object<'a, T: Deserialize<'a>>(self, input: &'a RawValue) -> Result<T, BoardError> {
        // Serde also accepts positional arrays for structs. Boards require named fields.
        if !input.get().starts_with('{') {
            return Err(self.error(Kind::InvalidShape));
        }
        serde_json::from_str(input.get()).map_err(|_| self.error(Kind::InvalidShape))
    }

    fn text(self, value: &Value) -> Result<&str, BoardError> {
        value.as_str().ok_or(self.error(Kind::InvalidShape))
    }

    fn list(self, value: &Value) -> Result<&[Value], BoardError> {
        value
            .as_array()
            .map(Vec::as_slice)
            .ok_or(self.error(Kind::InvalidShape))
    }

    fn locale(self, value: &Value) -> Result<&str, BoardError> {
        let tag = self.text(value)?;
        LanguageTag::parse(tag).map_err(|_| self.error(Kind::InvalidLocale))?;
        Ok(tag)
    }

    fn message(self, value: &Value) -> Result<MessageId, BoardError> {
        MessageId::new(self.text(value)?).map_err(|_| self.error(Kind::InvalidId))
    }
}

impl fmt::Debug for Board {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("Board(..)")
    }
}

impl fmt::Debug for Card {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("Card(..)")
    }
}

use crate::ContentError;
use openvez_core::{Board, BoardField, MessageId};
use serde::{Deserialize, Deserializer, de};
use std::collections::{BTreeMap, BTreeSet};
use std::{fmt, marker::PhantomData};

// Parity alone would miss a control removed from both catalogs.
const UI_KEYS: &[&str] = &[
    "title",
    "language",
    "large",
    "contrast",
    "settings",
    "motion",
    "save_settings",
    "reset_settings",
    "personal",
    "board_hint",
    "back_board",
    "organize_cards",
    "back_cards",
    "new_category",
    "category",
    "category_name",
    "rename_category",
    "remove_category",
    "empty_category",
    "only_category",
    "move_card",
    "destination",
    "pick_category",
    "append_cards",
    "position",
    "review_layout",
    "layout_preview",
    "undo_deletion",
    "category_invalid",
    "new_card",
    "saved_cards",
    "edit_card",
    "duplicate_card",
    "remove_card",
    "remove_question",
    "copy_preview",
    "remove_hint",
    "card_preview",
    "revise_card",
    "picture_choose",
    "picture_replace",
    "picture_remove",
    "picture_preview",
    "picture_hint",
    "picture_ready",
    "picture_loading",
    "picture_invalid",
    "picture_size",
    "picture_limit",
    "card_symbol",
    "symbol_music_note",
    "symbol_photo",
    "symbol_water_drop",
    "symbol_moon",
    "symbol_speech_bubble",
    "symbol_clock",
    "card_label",
    "card_text",
    "review_board",
    "save_board",
    "reset_board",
    "board_reset_warning",
    "confirm_reset",
    "reload_board",
    "board_saved",
    "board_reset",
    "board_unavailable",
    "board_invalid",
    "board_recovered",
    "board_broken",
    "board_conflict",
    "board_quota",
    "board_failed",
    "settings_hint",
    "build",
    "build_unknown",
    "settings_saved",
    "settings_reset",
    "settings_unavailable",
    "reset_failed",
    "choose",
    "replies",
    "paused",
    "review",
    "confirm",
    "correct",
    "cleared",
    "showing",
    "play",
    "stop",
    "resume",
    "reset",
    "audio_unavailable",
    "offline_ready",
    "offline_unavailable",
    "portal",
    "pair",
    "pair_title",
    "scope",
    "name",
    "bad_name",
    "create",
    "code",
    "bad_code",
    "join",
    "scan",
    "stop_scan",
    "camera_off",
    "scanned",
    "invited",
    "consent",
    "as_sender",
    "as_partner",
    "accept",
    "waiting",
    "connecting",
    "connected",
    "cancel",
    "end",
    "ended",
    "invalid",
    "expired",
    "host_off",
    "lost",
    "failed_offline",
    "reconnect",
    "await_peer",
    "private",
    "send",
    "pending",
    "delivered",
    "failed",
    "answered",
    "responded",
    "received",
    "sent",
    "withdraw",
    "withdrawn",
    "bring",
    "understood",
    "repeat",
    "your_reply",
];

/// The short choice label and the full sentence to display or speak.
pub struct Message {
    pub label: String,
    pub text: String,
}

// Require named fields. Serde's derived struct reader also accepts a pair
// of strings, which could interchange the label and the spoken sentence.
impl<'de> Deserialize<'de> for Message {
    fn deserialize<D: Deserializer<'de>>(input: D) -> Result<Self, D::Error> {
        let mut fields = unique_entries(input)?;
        // Report missing text with its board location in check_message.
        let label = fields.remove("label").unwrap_or_default();
        let text = fields.remove("text").unwrap_or_default();
        if !fields.is_empty() {
            return Err(de::Error::custom("unexpected message field"));
        }
        Ok(Self { label, text })
    }
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct CatalogFile {
    locale: String,
    #[serde(deserialize_with = "unique_entries")]
    messages: BTreeMap<String, Message>,
    #[serde(deserialize_with = "unique_entries")]
    ui: BTreeMap<String, String>,
}

// Deserializing a map directly would silently keep the last translation.
fn unique_entries<'de, D, T>(input: D) -> Result<BTreeMap<String, T>, D::Error>
where
    D: Deserializer<'de>,
    T: Deserialize<'de>,
{
    struct Entries<T>(PhantomData<T>);

    impl<'de, T: Deserialize<'de>> de::Visitor<'de> for Entries<T> {
        type Value = BTreeMap<String, T>;

        fn expecting(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
            f.write_str("a translation object with unique keys")
        }

        fn visit_map<M: de::MapAccess<'de>>(self, mut map: M) -> Result<Self::Value, M::Error> {
            let mut entries = BTreeMap::new();
            while let Some((key, value)) = map.next_entry()? {
                if entries.insert(key, value).is_some() {
                    return Err(de::Error::custom("duplicate translation"));
                }
            }
            Ok(entries)
        }
    }

    input.deserialize_map(Entries(PhantomData))
}

/// All messages and controls for a single language.
pub struct Catalog {
    locale: &'static str,
    messages: BTreeMap<String, Message>,
    ui: BTreeMap<String, String>,
}

impl Catalog {
    pub fn locale(&self) -> &str {
        self.locale
    }

    /// Cards and quick replies share one set of messages.
    pub fn message(&self, id: &MessageId) -> Option<&Message> {
        self.messages.get(id.as_str())
    }

    pub fn ui(&self, key: &str) -> Option<&str> {
        self.ui.get(key).map(String::as_str)
    }

    fn read(locale: &'static str, json: &str) -> Result<Self, ContentError> {
        if !json.trim_start().starts_with('{') {
            return Err(ContentError::InvalidCatalog {
                locale,
                line: 1,
                column: 1,
            });
        }
        let file: CatalogFile =
            serde_json::from_str(json).map_err(|e| ContentError::InvalidCatalog {
                locale,
                line: e.line(),
                column: e.column(),
            })?;
        if file.locale != locale {
            return Err(ContentError::WrongLocale(locale));
        }
        for &key in UI_KEYS {
            if file.ui.get(key).is_none_or(|text| text.trim().is_empty()) {
                return Err(ContentError::MissingUi { locale, key });
            }
        }
        if file.ui.len() != UI_KEYS.len() {
            return Err(ContentError::ExtraUi(locale));
        }
        Ok(Self {
            locale,
            messages: file.messages,
            ui: file.ui,
        })
    }

    fn check_message(&self, id: &MessageId, field: BoardField) -> Result<(), ContentError> {
        let part = match self.message(id) {
            None => "message",
            Some(m) if m.label.trim().is_empty() => "label",
            Some(m) if m.text.trim().is_empty() => "text",
            Some(_) => return Ok(()),
        };
        Err(ContentError::MissingTranslation {
            locale: self.locale,
            field,
            part,
        })
    }
}

pub(super) fn load(board: &Board, pt_br: &str, en: &str) -> Result<[Catalog; 2], ContentError> {
    let catalogs = [Catalog::read("pt-BR", pt_br)?, Catalog::read("en", en)?];
    if board.locales().len() != catalogs.len()
        || !catalogs
            .iter()
            .all(|c| board.locales().iter().any(|tag| tag == c.locale))
    {
        return Err(ContentError::BoardLocales);
    }

    let cards = board
        .cards()
        .iter()
        .enumerate()
        .map(|(i, card)| (card.id(), BoardField::CardId(i)));
    let replies = board
        .quick_replies()
        .iter()
        .enumerate()
        .map(|(i, id)| (id, BoardField::QuickReply(i)));
    let mut ids = BTreeSet::new();
    for (id, field) in cards.chain(replies) {
        if !ids.insert(id.as_str()) {
            continue;
        }
        if catalogs.iter().all(|c| c.message(id).is_none()) {
            return Err(ContentError::UnknownMessage(field));
        }
        for catalog in &catalogs {
            catalog.check_message(id, field)?;
        }
    }
    for catalog in &catalogs {
        if catalog.messages.len() != ids.len() {
            return Err(ContentError::ExtraMessage(catalog.locale));
        }
    }
    Ok(catalogs)
}

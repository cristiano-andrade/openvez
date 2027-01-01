//! Personal card drafts never change a saved board or the current conversation.
mod layout;
pub use layout::LayoutChange;

use crate::MyTurn;
use openvez_core::editable::{Category, EditableBoard, Label, PersonalCard, Phrase};
use std::{collections::BTreeSet, num::NonZeroU32};

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Action {
    Add,
    Edit(NonZeroU32),
    Duplicate(NonZeroU32),
    Remove(NonZeroU32),
}

impl Action {
    pub fn source(self) -> Option<NonZeroU32> {
        match self {
            Self::Add => None,
            Self::Edit(id) | Self::Duplicate(id) | Self::Remove(id) => Some(id),
        }
    }
}

#[derive(Clone)]
pub struct Draft {
    pub action: Action,
    pub category_id: Option<NonZeroU32>,
    pub phrase: Phrase,
    pub icon: String,
}

impl Draft {
    /// Pin the actual translation being edited even if the interface changes language.
    pub fn start(action: Action, saved: Option<&EditableBoard>, language: &str) -> Option<Self> {
        if let Some(id) = action.source() {
            let board = saved?;
            let card = board.cards().iter().find(|card| card.id == id)?;
            return Some(Self {
                action,
                category_id: Some(card.category_id),
                phrase: board.phrase(id, language)?.clone(),
                icon: card.icon.clone(),
            });
        }
        Some(Self {
            action,
            category_id: saved.and_then(|b| b.categories().first().map(|c| c.id)),
            phrase: Phrase {
                locale: saved
                    .map_or(language, EditableBoard::default_locale)
                    .to_owned(),
                label: String::new(),
                text: String::new(),
            },
            icon: "speech_bubble".to_owned(),
        })
    }

    /// Build a separate validated candidate. Keep IDs, order and untouched translations.
    pub fn preview(&self, talk: &MyTurn, saved: Option<&EditableBoard>) -> Option<EditableBoard> {
        let mut categories = saved.map_or_else(Vec::new, |b| b.categories().to_vec());
        let mut cards = saved.map_or_else(Vec::new, |b| b.cards().to_vec());
        let locale = saved.map_or(self.phrase.locale.as_str(), EditableBoard::default_locale);
        let mut free = free_ids(&categories, &cards);

        match self.action {
            Action::Add => {
                if categories.is_empty() {
                    let labels = talk
                        .board()
                        .locales()
                        .iter()
                        .map(|tag| Label {
                            locale: tag.clone(),
                            label: talk
                                .catalog(Some(tag))
                                .ui("personal")
                                .expect("validated catalog")
                                .to_owned(),
                        })
                        .collect();
                    categories.push(Category {
                        id: free.next()?,
                        labels,
                    });
                }
                let category_id = self.category_id.unwrap_or(categories[0].id);
                let at = cards
                    .iter()
                    .rposition(|c| c.category_id == category_id)
                    .map_or(cards.len(), |i| i + 1);
                cards.insert(
                    at,
                    PersonalCard {
                        id: free.next()?,
                        category_id,
                        icon: self.icon.clone(),
                        translations: vec![self.phrase.clone()],
                    },
                );
            }
            Action::Remove(id) => {
                let index = cards.iter().position(|card| card.id == id)?;
                cards.remove(index);
            }
            Action::Edit(id) | Action::Duplicate(id) => {
                let index = cards.iter().position(|card| card.id == id)?;
                let mut card = cards[index].clone();
                card.icon.clone_from(&self.icon);
                let translation = card
                    .translations
                    .iter_mut()
                    .find(|p| p.locale == self.phrase.locale)?;
                translation.clone_from(&self.phrase);
                if self.action == Action::Duplicate(id) {
                    card.id = free.next()?;
                    cards.insert(index + 1, card);
                } else {
                    cards[index] = card;
                }
            }
        }
        EditableBoard::from_parts(locale, categories, cards, talk.board()).ok()
    }
}

fn free_ids(
    categories: &[Category],
    cards: &[PersonalCard],
) -> impl Iterator<Item = NonZeroU32> + use<> {
    let used: BTreeSet<_> = categories
        .iter()
        .map(|c| c.id)
        .chain(cards.iter().map(|c| c.id))
        .collect();
    (1..=u32::MAX)
        .filter_map(NonZeroU32::new)
        .filter(move |id| !used.contains(id))
}

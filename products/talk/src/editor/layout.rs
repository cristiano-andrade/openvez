//! Each operation builds a candidate. The host reviews it before committing.
use super::free_ids;
use crate::MyTurn;
use openvez_core::editable::{Category, EditableBoard, Label};
use std::num::NonZeroU32;

#[derive(Clone)]
pub enum LayoutChange {
    Create(Label),
    Rename {
        category: NonZeroU32,
        name: Label,
    },
    /// A nonempty category needs a different destination for all its cards.
    Remove {
        category: NonZeroU32,
        destination: Option<NonZeroU32>,
    },
    /// One-based position in the destination after lifting the card out.
    Move {
        card: NonZeroU32,
        destination: NonZeroU32,
        position: usize,
    },
}

impl LayoutChange {
    pub fn preview(&self, talk: &MyTurn, saved: Option<&EditableBoard>) -> Option<EditableBoard> {
        let mut categories = saved.map_or_else(Vec::new, |b| b.categories().to_vec());
        let mut cards = saved.map_or_else(Vec::new, |b| b.cards().to_vec());
        let locale = match (saved, self) {
            (Some(board), _) => board.default_locale(),
            (None, Self::Create(label)) => &label.locale,
            _ => return None,
        };
        match self {
            Self::Create(name) => {
                let id = free_ids(&categories, &cards).next()?;
                categories.push(Category {
                    id,
                    labels: vec![name.clone()],
                });
            }
            Self::Rename { category, name } => {
                let item = categories.iter_mut().find(|c| c.id == *category)?;
                let current = item.labels.iter_mut().find(|l| l.locale == name.locale)?;
                current.label.clone_from(&name.label);
            }
            Self::Remove {
                category,
                destination,
            } => {
                let index = categories.iter().position(|c| c.id == *category)?;
                categories.remove(index);
                if let Some(target) = destination {
                    if !categories.iter().any(|c| c.id == *target) {
                        return None;
                    }
                    // Append the whole group after existing cards, preserving relative order.
                    cards.sort_by_key(|card| card.category_id == *category);
                    for card in cards.iter_mut().filter(|c| c.category_id == *category) {
                        card.category_id = *target;
                    }
                } else if cards.iter().any(|c| c.category_id == *category) {
                    return None;
                }
            }
            Self::Move {
                card,
                destination,
                position,
            } => {
                let index = cards.iter().position(|c| c.id == *card)?;
                let mut moved = cards.remove(index);
                moved.category_id = *destination;
                let mut places = cards
                    .iter()
                    .enumerate()
                    .filter_map(|(i, c)| (c.category_id == *destination).then_some(i))
                    .chain(std::iter::once(cards.len()));
                let at = places.nth(position.checked_sub(1)?)?;
                cards.insert(at, moved);
            }
        }
        // A stable sort keeps each group's explicit order, even on interleaved input.
        cards.sort_by_key(|card| categories.iter().position(|c| c.id == card.category_id));
        EditableBoard::from_parts(locale, categories, cards, talk.board()).ok()
    }
}

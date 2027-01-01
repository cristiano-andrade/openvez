//! Only a reviewed, validated document crosses the storage boundary.
mod editor;
mod organizer;
pub use editor::panel;
use organizer::Mode;

use crate::{Board, board::focus, speech};
use leptos::prelude::*;
use openvez_core::editable::EditableBoard;
use openvez_talk::{State, editor::Draft, personal_key};
use std::sync::Arc;
use wasm_bindgen::prelude::*;
use wasm_bindgen_futures::spawn_local;

#[wasm_bindgen(module = "/src/storage.js")]
extern "C" {
    type Revisions;

    #[wasm_bindgen(method, getter)]
    fn revision(this: &Revisions) -> f64;
    #[wasm_bindgen(method, getter)]
    fn latest(this: &Revisions) -> Option<String>;
    #[wasm_bindgen(method, getter)]
    fn previous(this: &Revisions) -> Option<String>;

    #[wasm_bindgen(catch, js_name = loadBoard)]
    async fn load() -> Result<Revisions, JsValue>;
    #[wasm_bindgen(catch, js_name = saveBoard)]
    async fn save(
        expected: f64,
        next: Option<String>,
        previous: Option<String>,
    ) -> Result<f64, JsValue>;
}

type Content = Arc<EditableBoard>;

#[derive(Clone)]
enum Review {
    Change(Content),
    Reset,
}

#[derive(Clone, Copy)]
pub struct Library {
    board: Board,
    saved: RwSignal<Option<Content>>,
    undo: RwSignal<Option<Content>>,
    mode: RwSignal<Mode>,
    revision: RwSignal<Option<f64>>,
    busy: RwSignal<bool>,
    notice: RwSignal<Option<&'static str>>,
    draft: RwSignal<Option<Draft>>,
    review: RwSignal<Option<Review>>,
}

impl Library {
    pub fn new(board: Board) -> Self {
        let library = Self {
            board,
            saved: RwSignal::new(None),
            undo: RwSignal::new(None),
            mode: RwSignal::new(Mode::Cards),
            revision: RwSignal::new(None),
            busy: RwSignal::new(false),
            notice: RwSignal::new(None),
            draft: RwSignal::new(None),
            review: RwSignal::new(None),
        };
        // A late load or commit cannot change the meaning of a choice in progress.
        Effect::new(move |_| {
            let saved = library.saved.get();
            if board.state.with(|s| s == &State::default())
                && board.personal.get_untracked() != saved
            {
                board.personal.set(saved);
            }
        });
        library.reload();
        let exit = window_event_listener_untyped("pagehide", move |_| library.discard());
        on_cleanup(move || exit.remove());
        library
    }

    fn discard(self) {
        self.review.set(None);
        self.draft.set(None);
        self.mode.set(Mode::Cards);
        speech::stop_preview();
    }

    // Reuse the existing recovery copy. Never expose a broken record or undo a reset.
    fn replace(self, saved: Option<Content>, previous: Option<Content>) {
        let undo = previous.filter(|old| {
            saved.as_ref().is_some_and(|current| {
                old.categories().len() > current.categories().len()
                    || old.cards().len() > current.cards().len()
            })
        });
        self.undo.set(undo);
        self.saved.set(saved);
    }

    fn reload(self) {
        if self.busy.get_untracked() {
            return;
        }
        self.busy.set(true);
        spawn_local(async move {
            let result = load().await;
            self.busy.set(false);
            let Ok(rows) = result else {
                self.notice.set(Some("board_unavailable"));
                return;
            };
            let parse = |json: &str| {
                self.board.talk.with_value(|talk| {
                    EditableBoard::from_json(json, talk.board())
                        .ok()
                        .map(Arc::new)
                })
            };
            let previous = rows.previous().as_deref().and_then(parse);
            let (saved, status) = match rows.latest() {
                None => (None, None),
                Some(json) => match parse(&json) {
                    Some(board) => (Some(board), None),
                    None => match previous.clone() {
                        Some(board) => (Some(board), Some("board_recovered")),
                        None => (None, Some("board_broken")),
                    },
                },
            };
            return_focus("reload-board", "card-label");
            self.discard();
            self.replace(saved, previous);
            self.revision.set(Some(rows.revision()));
            self.notice.set(status);
        });
    }

    fn review(self, action: Review) {
        self.notice.set(None);
        self.review.set(Some(action));
        focus_later("board-preview");
    }

    fn commit(self) {
        if self.busy.get_untracked() {
            return;
        }
        let (Some(expected), Some(review)) =
            (self.revision.get_untracked(), self.review.get_untracked())
        else {
            return;
        };
        let next = match review {
            Review::Change(board) => Some(board),
            Review::Reset => None,
        };
        let encode =
            |content: &Content| serde_json::to_string(content).expect("validated document");
        let previous = self.saved.get_untracked().as_ref().map(encode);
        speech::stop_preview();
        self.busy.set(true);
        spawn_local(async move {
            let result = save(expected, next.as_ref().map(encode), previous).await;
            self.busy.set(false);
            let status = match result {
                Ok(0.0) => "board_conflict",
                Err(error) if error.as_string().as_deref() == Some("quota") => "board_quota",
                Err(_) => "board_failed",
                Ok(revision) => {
                    let reset = next.is_none();
                    self.revision.set(Some(revision));
                    let organizing = !matches!(self.mode.get_untracked(), Mode::Cards);
                    self.replace(next, self.saved.get_untracked());
                    self.discard();
                    if organizing {
                        self.mode.set(Mode::Groups);
                    }
                    return_focus(
                        "save-board",
                        if organizing {
                            "groups-heading"
                        } else {
                            "card-label"
                        },
                    );
                    if reset { "board_reset" } else { "board_saved" }
                }
            };
            self.notice.set(Some(status));
        });
    }
}

// A delayed database response must not steal focus from the conversation.
fn return_focus(button: &str, target: &'static str) {
    if document()
        .active_element()
        .is_some_and(|el| el.id() == button)
    {
        focus_later(target);
    }
}

fn focus_later(id: &'static str) {
    queue_microtask(move || {
        focus(id);
    });
}

pub fn cards(board: Board) -> impl IntoView {
    move || {
        let content = board.personal.get().filter(|b| !b.cards().is_empty())?;
        let locale = board.locale.get();
        let groups = content
            .categories()
            .iter()
            .filter_map(|category| {
                let label = content.category_label(category.id, &locale)?;
                let mut cards = content
                    .cards()
                    .iter()
                    .filter(|c| c.category_id == category.id)
                    .peekable();
                cards.peek()?;
                let tiles = cards
                    .map(|card| crate::choice(board, &personal_key(card.id), &card.icon, false))
                    .collect_view();
                let title = format!("category-{}", category.id);
                Some(view! {
                    <h2 id=title.clone() lang=label.locale.clone()>{label.label.clone()}</h2>
                    <div class="choices" role="group" aria-labelledby=title>{tiles}</div>
                })
            })
            .collect_view();
        Some(view! { <div id="personal-cards">{groups}</div> })
    }
}

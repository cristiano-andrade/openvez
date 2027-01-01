//! Only a reviewed, validated document crosses the storage boundary.
mod editor;
pub use editor::panel;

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
        speech::stop_preview();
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
            let (saved, status) = match rows.latest() {
                None => (None, None),
                Some(json) => match parse(&json) {
                    Some(board) => (Some(board), None),
                    None => match rows.previous().as_deref().and_then(parse) {
                        Some(board) => (Some(board), Some("board_recovered")),
                        None => (None, Some("board_broken")),
                    },
                },
            };
            return_focus("reload-board");
            self.discard();
            self.saved.set(saved);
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
                    self.saved.set(next);
                    self.discard();
                    return_focus("save-board");
                    if reset { "board_reset" } else { "board_saved" }
                }
            };
            self.notice.set(Some(status));
        });
    }
}

// A delayed database response must not steal focus from the conversation.
fn return_focus(button: &str) {
    if document()
        .active_element()
        .is_some_and(|el| el.id() == button)
    {
        focus_later("card-label");
    }
}

fn focus_later(id: &'static str) {
    queue_microtask(move || {
        focus(id);
    });
}

pub fn cards(board: Board) -> impl IntoView {
    move || {
        let content = board.personal.get()?;
        let tiles = content
            .cards()
            .iter()
            .map(|card| crate::choice(board, &personal_key(card.id), &card.icon, false))
            .collect_view();
        Some(view! {
            <h2 id="personal-title">{move || board.ui("personal")}</h2>
            <div class="choices" id="personal-cards" role="group" aria-labelledby="personal-title">{tiles}</div>
        })
    }
}

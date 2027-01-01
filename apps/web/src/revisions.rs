//! Only a reviewed, validated document crosses the storage boundary.
use crate::{Board, board::focus};
use leptos::prelude::*;
use openvez_core::editable::EditableBoard;
use openvez_talk::{MyTurn, State, personal_key};
use serde_json::json;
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
    Add(Content),
    Reset,
}

#[derive(Clone, Copy)]
pub struct Library {
    board: Board,
    saved: RwSignal<Option<Content>>,
    revision: RwSignal<Option<f64>>,
    busy: RwSignal<bool>,
    notice: RwSignal<Option<&'static str>>,
    label: RwSignal<String>,
    text: RwSignal<String>,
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
            label: RwSignal::new(String::new()),
            text: RwSignal::new(String::new()),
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
        self.label.set(String::new());
        self.text.set(String::new());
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

    fn preview(self) {
        let candidate = self.board.talk.with_value(|talk| {
            append(
                talk,
                self.saved.get_untracked().as_deref(),
                &self.board.locale.get_untracked(),
                &self.label.get_untracked(),
                &self.text.get_untracked(),
            )
        });
        match candidate {
            Some(board) => self.review(Review::Add(Arc::new(board))),
            None => self.notice.set(Some("board_invalid")),
        }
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
            Review::Add(board) => Some(board),
            Review::Reset => None,
        };
        let encode =
            |content: &Content| serde_json::to_string(content).expect("validated document");
        let previous = self.saved.get_untracked().as_ref().map(encode);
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

// Start in the first category. Keep all existing IDs, translations and order.
fn append(
    talk: &MyTurn,
    saved: Option<&EditableBoard>,
    locale: &str,
    label: &str,
    text: &str,
) -> Option<EditableBoard> {
    let mut data = match saved {
        Some(board) => serde_json::to_value(board).ok()?,
        None => json!({"schema_version":1, "default_locale":locale, "categories":[], "cards":[]}),
    };
    let mut used = std::collections::BTreeSet::new();
    if let Some(board) = saved {
        used.extend(board.categories().iter().map(|c| c.id.get()));
        used.extend(board.cards().iter().map(|c| c.id.get()));
    }
    let mut free = (1..=u32::MAX).filter(|id| !used.contains(id));
    if data["categories"].as_array()?.is_empty() {
        let labels = talk
            .board()
            .locales()
            .iter()
            .map(|tag| json!({"locale":tag, "label":talk.catalog(Some(tag)).ui("personal")}))
            .collect::<Vec<_>>();
        data["categories"] = json!([{"id":free.next()?, "labels":labels}]);
    }
    let card = json!({
        "id":free.next()?, "category_id":data["categories"][0]["id"], "icon":"speech_bubble",
        "translations":[{"locale":data["default_locale"], "label":label, "text":text}]
    });
    data["cards"].as_array_mut()?.push(card);
    EditableBoard::from_json(&data.to_string(), talk.board()).ok()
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

pub fn panel(library: Library) -> impl IntoView {
    let Library {
        board,
        saved,
        busy,
        label,
        text,
        review,
        notice,
        revision,
    } = library;
    let language = move || {
        saved
            .with(|content| content.as_ref().map(|b| b.default_locale().to_owned()))
            .unwrap_or_else(|| board.locale.get())
    };
    let conflict = move || notice.get() == Some("board_conflict");
    let unavailable = move || notice.get() == Some("board_unavailable");
    let editing = move || review.with(Option::is_none);
    let preview_language = move || {
        review.with(|action| match action {
            Some(Review::Add(candidate)) => candidate.default_locale().to_owned(),
            _ => board.locale.get(),
        })
    };
    let resetting = move || review.with(|action| matches!(action, Some(Review::Reset)));
    let cancel = move |_| {
        library.discard();
        if !conflict() && !unavailable() {
            notice.set(None);
        }
        focus_later(if conflict() || unavailable() {
            "reload-board"
        } else {
            "card-label"
        });
    };
    view! {
        <section class="preferences library" aria-labelledby="board-heading">
            <h2 id="board-heading">{move || board.ui("personal")}</h2>
            <p>{move || board.ui("board_hint")}</p>
            <Show when=move || editing() && revision.get().is_some() && !conflict() && !unavailable()>
                <label>{move || format!("{} ({})", board.ui("card_label"), language())}
                    <input id="card-label" class="ov-focus" lang=language autocomplete="off" spellcheck="false"
                        prop:value=move || label.get() on:input=move |event| label.set(event_target_value(&event))/>
                </label>
                <label>{move || board.ui("card_text")}
                    <input id="card-text" class="ov-focus" lang=language autocomplete="off" spellcheck="false"
                        prop:value=move || text.get() on:input=move |event| text.set(event_target_value(&event))/>
                </label>
                <button class="talk-control talk-action ov-focus" id="review-board"
                    on:click=move |_| library.preview()>{move || board.ui("review_board")}</button>
                <Show when=move || saved.with(Option::is_some) || notice.get()==Some("board_broken")>
                    <button class="talk-control ov-focus" id="reset-board"
                        on:click=move |_| library.review(Review::Reset)>{move || board.ui("reset_board")}</button>
                </Show>
            </Show>
            <Show when=move || !editing()>
                <div id="board-preview" class="ov-focus" tabindex="-1">
                    <Show when=resetting fallback=move || view! {
                        <strong lang=preview_language>{move || label.get()}</strong>
                        <p lang=preview_language>{move || text.get()}</p>
                    }>
                        {move || board.ui("board_reset_warning")}
                    </Show>
                </div>
                <button id="save-board" class="talk-control talk-action ov-focus"
                    aria-disabled=move || (busy.get() || conflict() || unavailable()).to_string()
                    on:click=move |_| if !conflict() && !unavailable() { library.commit() }>
                    {move || board.ui(if resetting() {"confirm_reset"} else {"save_board"})}
                </button>
                <button id="cancel-board" class="talk-control ov-focus" disabled=move || busy.get()
                    on:click=cancel>{move || board.ui("cancel")}</button>
            </Show>
            <p id="board-notice" aria-live="polite" aria-atomic="true">
                {move || notice.get().map(|key| board.ui(key))}
            </p>
            <Show when=move || conflict() || unavailable()>
                <button class="talk-control ov-focus" id="reload-board" disabled=move || busy.get()
                    on:click=move |_| library.reload()>{move || board.ui("reload_board")}</button>
            </Show>
        </section>
    }
}

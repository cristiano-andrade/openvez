use super::{Content, Library, Review, focus, focus_later, organizer, pictures, visual};
use crate::{
    speech::{self, Audio},
    symbol,
};
use leptos::prelude::*;
use openvez_talk::editor::{Action, Draft};

impl Library {
    fn start(self, action: Action) -> Option<Draft> {
        Draft::start(
            action,
            self.saved.get_untracked().as_deref(),
            &self.board.locale.get_untracked(),
        )
    }

    pub(super) fn change(self, update: impl FnOnce(&mut Draft)) {
        self.notice.set(None);
        self.draft.update(|draft| {
            let draft = draft.get_or_insert_with(|| self.start(Action::Add).expect("new card"));
            update(draft);
        });
    }

    fn select(self, action: Action) {
        let Some(draft) = self.start(action) else {
            return;
        };
        self.notice.set(None);
        let picture = action
            .source()
            .and_then(|id| self.saved.with_untracked(|b| b.as_ref()?.picture(id)));
        self.attachment.set(picture);
        self.draft.set(Some(draft));
        if matches!(action, Action::Remove(_)) {
            self.preview();
        } else {
            focus_later("card-label");
        }
    }

    fn preview(self) {
        if self.attachment.pending.get_untracked() {
            return;
        }
        let saved = self.saved.get_untracked();
        let candidate = self.draft.with_untracked(|draft| {
            let draft = draft.as_ref()?;
            let board = self
                .board
                .talk
                .with_value(|talk| draft.preview(talk, saved.as_deref()))?;
            Some((board, draft.action))
        });
        let Some((board, action)) = candidate else {
            self.notice.set(Some("board_invalid"));
            return;
        };
        let edit = (action, self.attachment.value.get_untracked());
        match Content::updated(board, saved.as_ref(), Some(edit)) {
            Some(content) => self.review(Review::Change(content)),
            None => self.notice.set(Some("picture_limit")),
        }
    }

    fn cancel(self) {
        let action = self.action();
        let blocked = self.blocked();
        self.discard();
        if !blocked {
            self.notice.set(None);
        }
        queue_microtask(move || {
            if blocked {
                focus("reload-board");
            } else if !action
                .source()
                .is_some_and(|id| focus(&format!("{}-{id}", action_key(action))))
            {
                focus("card-label");
            }
        });
    }

    fn action(self) -> Action {
        self.draft
            .with(|d| d.as_ref().map_or(Action::Add, |d| d.action))
    }

    fn language(self) -> String {
        self.draft
            .with(|draft| draft.as_ref().map(|d| d.phrase.locale.clone()))
            .or_else(|| {
                self.saved
                    .with(|b| b.as_ref().map(|b| b.default_locale().to_owned()))
            })
            .unwrap_or_else(|| self.board.locale.get())
    }

    pub(super) fn blocked(self) -> bool {
        matches!(
            self.notice.get(),
            Some("board_conflict" | "board_unavailable")
        )
    }
}

fn action_key(action: Action) -> &'static str {
    match action {
        Action::Add => "new_card",
        Action::Edit(_) => "edit_card",
        Action::Duplicate(_) => "duplicate_card",
        Action::Remove(_) => "remove_card",
    }
}

fn symbols(library: Library) -> impl IntoView {
    let board = library.board;
    let options = board.talk.with_value(|talk| {
        talk.board().cards().iter().map(|card| {
            let icon = StoredValue::new(card.icon().to_owned());
            let name = StoredValue::new(format!("symbol_{}", card.icon()));
            view! {
                <label class="symbol-option">
                    <input type="radio" name="card-symbol" value=card.icon().to_owned()
                        prop:checked=move || library.draft.with(|d| {
                            let selected = d.as_ref().map_or("speech_bubble", |d| d.icon.as_str());
                            icon.with_value(|value| value == selected)
                        })
                        on:change=move |_| library.change(|draft| draft.icon = icon.get_value())/>
                    {symbol(card.icon())}
                    <span>{move || name.with_value(|key| board.ui(key))}</span>
                </label>
            }
        }).collect_view()
    });
    view! {
        <fieldset class="card-symbols">
            <legend>{move || board.ui("card_symbol")}</legend>
            <div>{options}</div>
        </fieldset>
    }
}

fn form(library: Library) -> impl IntoView {
    let Library { board, draft, .. } = library;
    view! {
        <h3 id="card-heading">{move || board.ui(action_key(library.action()))}</h3>
        {organizer::card_category(library)}
        <div class="card-fields" role="group" aria-labelledby="card-heading">
            <label>{move || format!("{} ({})", board.ui("card_label"), library.language())}
                <input id="card-label" class="ov-focus" lang=move || library.language() autocomplete="off" spellcheck="false"
                    prop:value=move || draft.with(|d| d.as_ref().map(|d| d.phrase.label.clone()).unwrap_or_default())
                    on:input=move |event| library.change(|d| d.phrase.label = event_target_value(&event))/>
            </label>
            <label>{move || board.ui("card_text")}
                <input id="card-text" class="ov-focus" lang=move || library.language() autocomplete="off" spellcheck="false"
                    prop:value=move || draft.with(|d| d.as_ref().map(|d| d.phrase.text.clone()).unwrap_or_default())
                    on:input=move |event| library.change(|d| d.phrase.text = event_target_value(&event))/>
            </label>
        </div>
        {symbols(library)}
        {pictures::picker(library)}
        <div class="card-actions">
            <button class="talk-control talk-action ov-focus" id="review-board" disabled=move || library.attachment.pending.get()
                on:click=move |_| library.preview()>{move || board.ui("review_board")}</button>
            <Show when=move || draft.with(Option::is_some)>
                <button class="talk-control ov-focus" id="discard-card"
                    on:click=move |_| library.cancel()>{move || board.ui("cancel")}</button>
            </Show>
        </div>
    }
}

fn saved_cards(library: Library) -> impl IntoView {
    let board = library.board;
    move || {
        let saved = library.saved.get()?;
        if saved.cards().is_empty() {
            return None;
        }
        let language = board.locale.get();
        let rows = saved.cards().iter().enumerate().map(|(index, card)| {
            let id = card.id;
            let phrase = saved.phrase(id, &language).expect("validated card");
            let category = saved.category_label(card.category_id, &language).expect("validated category");
            let actions = [Action::Edit(id), Action::Duplicate(id), Action::Remove(id)]
                .into_iter().map(|action| {
                    let key = action_key(action);
                    let name = format!("{} · {}. {}", board.ui(key), index + 1, phrase.label);
                    view! {
                        <button class="talk-control ov-focus" id=format!("{key}-{id}") aria-label=name
                            on:click=move |_| library.select(action)>{board.ui(key)}</button>
                    }
                }).collect_view();
            view! {
                <li>
                    {visual(&card.icon, saved.picture(card.id))}
                    <div lang=phrase.locale.clone()>
                        <strong>{phrase.label.clone()}</strong>
                        <p>{phrase.text.clone()}</p>
                        {(saved.categories().len() > 1).then(|| view! {
                            <span lang=category.locale.clone()>{category.label.clone()}</span>
                        })}
                    </div>
                    <div class="card-actions">{actions}</div>
                </li>
            }
        }).collect_view();
        Some(view! {
            <h3>{board.ui("saved_cards")}</h3>
            <ul class="saved-cards">{rows}</ul>
        })
    }
}

fn review(library: Library) -> impl IntoView {
    let Library {
        board,
        busy,
        draft,
        review,
        ..
    } = library;
    let resetting = move || review.with(|r| matches!(r, Some(Review::Reset)));
    let removing = move || matches!(library.action(), Action::Remove(_));
    let audio = move || board.audio_for(&library.language());
    view! {
        <div id="board-preview" class="ov-focus" tabindex="-1" role="group"
            aria-labelledby="preview-heading"
            aria-describedby=move || (!resetting()).then_some("preview-details")>
            <Show when=resetting fallback=move || view! {
                <h3 id="preview-heading">{move || board.ui(match library.action() {
                    Action::Remove(_) => "remove_question",
                    Action::Duplicate(_) => "copy_preview",
                    _ => "card_preview",
                })}</h3>
                {move || draft.get().map(|card| view! {
                    <div class="preview-content" id="preview-details">
                        <span role="img" aria-label=if library.attachment.value.with(Option::is_some) {
                            board.ui("picture_preview")
                        } else {board.ui(&format!("symbol_{}", card.icon))}>
                            {visual(&card.icon, library.attachment.value.get())}
                        </span>
                        <div lang=card.phrase.locale>
                            <strong>{card.phrase.label}</strong><p>{card.phrase.text}</p>
                            {card.category_id.and_then(|id| library.saved.with(|saved| {
                                let saved = saved.as_ref().filter(|b| b.categories().len() > 1)?;
                                let name = saved.category_label(id, &board.locale.get())?;
                                Some(view! { <span lang=name.locale.clone()>{name.label.clone()}</span> })
                            }))}
                        </div>
                    </div>
                })}
                <Show when=removing><p>{move || board.ui("remove_hint")}</p></Show>
            }>
                <span id="preview-heading">{move || board.ui("board_reset_warning")}</span>
            </Show>
        </div>
        <div class="card-actions">
            <button id="save-board" class="talk-control talk-action ov-focus"
                aria-disabled=move || (busy.get() || library.blocked()).to_string()
                on:click=move |_| if !library.blocked() { library.commit() }>
                {move || board.ui(if resetting() {"confirm_reset"} else if removing() {"remove_card"} else {"save_board"})}
            </button>
            <Show when=move || !resetting() && !removing()>
                <button id="play-preview" class="talk-control ov-focus"
                    disabled=move || audio() == Audio::Unavailable || busy.get()
                    on:click=move |_| match untrack(audio) {
                        Audio::Playing => speech::stop(),
                        Audio::Ready => draft.with_untracked(|d| {
                            if let Some(d) = d { speech::preview(&d.phrase.text, &d.phrase.locale); }
                        }),
                        Audio::Unavailable => {}
                    }>
                    {move || board.ui(if audio() == Audio::Playing { "stop" } else { "play" })}
                </button>
                <Show when=move || !library.blocked()>
                    <button id="revise-card" class="talk-control ov-focus" disabled=move || busy.get()
                        on:click=move |_| {
                            speech::stop_preview();
                            library.notice.set(None);
                            review.set(None);
                            focus_later("card-label");
                        }>{move || board.ui("revise_card")}</button>
                </Show>
            </Show>
            <button id="cancel-board" class="talk-control ov-focus" disabled=move || busy.get()
                on:click=move |_| library.cancel()>{move || board.ui("cancel")}</button>
        </div>
        <Show when=move || !resetting() && !removing() && audio() == Audio::Unavailable>
            <p>{move || board.ui("audio_unavailable")}</p>
        </Show>
    }
}

pub fn panel(library: Library, expanded: RwSignal<bool>) -> impl IntoView {
    let Library {
        board,
        saved,
        busy,
        draft,
        notice,
        revision,
        ..
    } = library;
    on_cleanup(speech::stop_preview);
    view! {
        <section class="preferences library" aria-labelledby="board-heading">
            <div class="library-heading">
                <h2 id="board-heading">{move || board.ui("personal")}</h2>
                <button class="talk-control ov-focus" id="back-board" on:click=move |_| {
                    expanded.set(false);
                    queue_microtask(|| { if !focus("turn") { focus("question"); } });
                }>
                    <svg aria-hidden="true"><use href="#return"/></svg>
                    {move || board.ui("back_board")}
                </button>
            </div>
            <p>{move || board.ui("board_hint")}</p>
            <Show when=move || !library.organizing() fallback=move || organizer::panel(library)>
                <Show when=move || library.review.with(Option::is_none) fallback=move || review(library)>
                    <Show when=move || revision.get().is_some() && !library.blocked()>
                        <Show when=move || draft.with(Option::is_none)>
                            {organizer::entry(library)}
                        </Show>
                        {form(library)}
                        <Show when=move || draft.with(Option::is_none)>
                            {saved_cards(library)}
                            <Show when=move || saved.with(Option::is_some) || notice.get()==Some("board_broken")>
                                <button class="talk-control ov-focus" id="reset-board"
                                    on:click=move |_| library.review(Review::Reset)>{move || board.ui("reset_board")}</button>
                            </Show>
                        </Show>
                    </Show>
                </Show>
            </Show>
            <p id="board-notice" aria-live="polite" aria-atomic="true">
                {move || if library.attachment.pending.get() { Some(board.ui("picture_loading")) } else {notice.get().map(|key| board.ui(key))}}
            </p>
            <Show when=move || library.blocked()>
                <button class="talk-control ov-focus" id="reload-board" disabled=move || busy.get()
                    on:click=move |_| library.reload()>{move || board.ui("reload_board")}</button>
            </Show>
        </section>
    }
}

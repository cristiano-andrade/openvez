use super::{Content, Library, Review, focus, focus_later, visual};
use leptos::prelude::*;
use openvez_core::editable::{EditableBoard, Label};
use openvez_talk::editor::{Action, LayoutChange};
use std::num::NonZeroU32;

#[derive(Clone)]
pub(super) enum Mode {
    Cards,
    Groups,
    Editing(LayoutChange),
    Undo,
}

impl Library {
    pub(super) fn organizing(self) -> bool {
        !self.mode.with(|mode| matches!(mode, Mode::Cards))
    }

    fn navigate(self, mode: Mode, target: &'static str) {
        self.review.set(None);
        self.notice.set(None);
        self.mode.set(mode);
        focus_later(target);
    }

    fn edit_layout(self, change: LayoutChange) {
        let target = match change {
            LayoutChange::Create(_) | LayoutChange::Rename { .. } => "category-name",
            _ => "layout-heading",
        };
        self.navigate(Mode::Editing(change), target);
    }

    fn preview_layout(self) {
        let Mode::Editing(change) = self.mode.get_untracked() else {
            return;
        };
        let saved = self.saved.get_untracked();
        let candidate = self
            .board
            .talk
            .with_value(|talk| change.preview(talk, saved.as_deref()))
            .and_then(|board| Content::updated(board, saved.as_ref(), None));
        match candidate {
            Some(board) => self.review(Review::Change(board)),
            None => self.notice.set(Some(match change {
                LayoutChange::Remove { .. } => "pick_category",
                _ => "category_invalid",
            })),
        }
    }

    fn cancel_layout(self) {
        let target = match self.mode.get_untracked() {
            Mode::Editing(LayoutChange::Rename { category, .. }) => {
                format!("rename-category-{category}")
            }
            Mode::Editing(LayoutChange::Remove { category, .. }) => {
                format!("remove-category-{category}")
            }
            Mode::Editing(LayoutChange::Move { card, .. }) => format!("move-card-{card}"),
            Mode::Undo => "undo-deletion".into(),
            _ => "new-category".into(),
        };
        self.review.set(None);
        if self.blocked() {
            self.mode.set(Mode::Cards);
            focus_later("reload-board");
        } else {
            self.mode.set(Mode::Groups);
            self.notice.set(None);
            queue_microtask(move || {
                focus(&target);
            });
        }
    }
}

pub(super) fn entry(library: Library) -> impl IntoView {
    view! {
        <button id="organize-cards" class="talk-control ov-focus"
            on:click=move |_| library.navigate(Mode::Groups, "groups-heading")>
            {move || library.board.ui("organize_cards")}
        </button>
    }
}

fn options(
    saved: &EditableBoard,
    locale: &str,
    exclude: Option<NonZeroU32>,
    selected: Option<NonZeroU32>,
) -> impl IntoView + use<> {
    saved.categories().iter().filter(|c| Some(c.id) != exclude).map(|c| {
        let name = saved.category_label(c.id, locale).expect("validated category");
        view! {
            <option value=c.id.to_string() lang=name.locale.clone() selected={Some(c.id) == selected}>
                {name.label.clone()}
            </option>
        }
    }).collect_view()
}

pub(super) fn card_category(library: Library) -> impl IntoView {
    let Library {
        saved,
        draft,
        board,
        ..
    } = library;
    view! {
        <Show when=move || saved.with(|b| b.as_ref().is_some_and(|b| b.categories().len() > 1))
            && draft.with(|d| d.as_ref().is_none_or(|d| d.action == Action::Add))>
            <div class="card-fields">
                <label>{move || board.ui("category")}
                    <select class="ov-focus" id="card-category"
                        on:change=move |ev| library.change(|d| d.category_id = event_target_value(&ev).parse().ok())>
                        {move || {
                            let saved = saved.get()?;
                            let selected = draft.with(|d| d.as_ref()?.category_id);
                            Some(options(&saved, &board.locale.get(), None, selected))
                        }}
                    </select>
                </label>
            </div>
        </Show>
    }
}

fn groups(library: Library, content: &Content, editing: bool) -> impl IntoView + use<> {
    let board = library.board;
    let locale = board.locale.get();
    content.categories().iter().enumerate().map(|(index, category)| {
        let category = category.id;
        let name = content.category_label(category, &locale).expect("validated category");
        let mut cards = content.cards().iter().filter(|c| c.category_id == category).peekable();
        let empty = cards.peek().is_none();
        let items = cards.enumerate().map(|(i, card)| {
            let phrase = content.phrase(card.id, &locale).expect("validated card");
            let position = i + 1;
            let id = card.id;
            view! {
                <li>
                    {visual(&card.icon, content.picture(card.id))}
                    <strong lang=phrase.locale.clone()>{phrase.label.clone()}</strong>
                    {editing.then(|| view! {
                        <div class="card-actions">
                            <button class="talk-control ov-focus" id=format!("move-card-{id}")
                                aria-label=format!("{} · {} · {}. {}", board.ui("move_card"), name.label, position, phrase.label)
                                on:click=move |_| library.edit_layout(LayoutChange::Move {card:id, destination:category, position})>
                                {board.ui("move_card")}
                            </button>
                        </div>
                    })}
                </li>
            }
        }).collect_view();
        let actions = editing.then(|| {
            let label = name.clone();
            let only = !empty && content.categories().len() == 1;
            let action_name = |key| format!("{} · {}. {}", board.ui(key), index + 1, name.label);
            view! {
                <div class="card-actions">
                    <button class="talk-control ov-focus" id=format!("rename-category-{category}")
                        aria-label=action_name("rename_category")
                        on:click=move |_| library.edit_layout(LayoutChange::Rename {category, name:label.clone()})>
                        {board.ui("rename_category")}
                    </button>
                    <button class="talk-control ov-focus" id=format!("remove-category-{category}")
                        aria-label=action_name("remove_category") disabled=only
                        on:click=move |_| library.edit_layout(LayoutChange::Remove {category, destination:None})>
                        {board.ui("remove_category")}
                    </button>
                    {only.then(|| view! { <p>{board.ui("only_category")}</p> })}
                </div>
            }
        });
        view! {
            <section class="card-group" aria-labelledby=format!("group-{category}")>
                <h4 id=format!("group-{category}") lang=name.locale.clone()>{name.label.clone()}</h4>
                {actions}
                {empty.then(|| view! { <p>{board.ui("empty_category")}</p> })}
                <ol class="saved-cards">{items}</ol>
            </section>
        }
    }).collect_view()
}

fn overview(library: Library) -> impl IntoView {
    let Library {
        board, undo, saved, ..
    } = library;
    view! {
        <h3 id="groups-heading" tabindex="-1" class="ov-focus">{move || board.ui("organize_cards")}</h3>
        <div class="card-actions">
            <button class="talk-control talk-action ov-focus" id="new-category" on:click=move |_| {
                let locale = saved.with_untracked(|b| b.as_ref().map(|b| b.default_locale().to_owned()))
                    .unwrap_or_else(|| board.locale.get_untracked());
                library.edit_layout(LayoutChange::Create(Label {locale, label:String::new()}));
            }>{move || board.ui("new_category")}</button>
            <Show when=move || undo.with(Option::is_some)>
                <button class="talk-control ov-focus" id="undo-deletion" on:click=move |_| {
                    if let Some(previous) = undo.get_untracked() {
                        library.mode.set(Mode::Undo);
                        library.review(Review::Change(previous));
                    }
                }>{move || board.ui("undo_deletion")}</button>
            </Show>
            <button class="talk-control ov-focus" id="close-groups"
                on:click=move |_| library.navigate(Mode::Cards, "organize-cards")>
                {move || board.ui("back_cards")}
            </button>
        </div>
        {move || saved.get().map(|content| groups(library, &content, true))}
    }
}

fn destination(library: Library, exclude: Option<NonZeroU32>) -> impl IntoView {
    let Library {
        board, mode, saved, ..
    } = library;
    view! {
        <label>{move || board.ui("destination")}
            <select class="ov-focus" id="move-destination" on:change=move |ev| {
                let selected = event_target_value(&ev).parse().ok();
                library.notice.set(None);
                mode.update(|mode| match mode {
                    Mode::Editing(LayoutChange::Remove { destination, .. }) => *destination = selected,
                    Mode::Editing(LayoutChange::Move { destination, position, .. }) => {
                        if let Some(id) = selected {
                            *destination = id;
                            *position = 1;
                        }
                    }
                    _ => {}
                });
            }>
                {exclude.map(|_| view! { <option value="">{move || board.ui("pick_category")}</option> })}
                {move || {
                    let saved = saved.get()?;
                    let current = mode.with_untracked(|m| match m {
                        Mode::Editing(LayoutChange::Move { destination, .. }) => Some(*destination),
                        Mode::Editing(LayoutChange::Remove { destination, .. }) => *destination,
                        _ => None,
                    });
                    Some(options(&saved, &board.locale.get(), exclude, current))
                }}
            </select>
        </label>
    }
}

fn positions(library: Library) -> impl IntoView {
    let Library {
        board, mode, saved, ..
    } = library;
    view! {
        <label>{move || board.ui("position")}
            <select id="move-position" class="ov-focus" on:change=move |ev| {
                if let Ok(value) = event_target_value(&ev).parse() {
                    mode.update(|m| if let Mode::Editing(LayoutChange::Move {position, ..}) = m {
                        *position = value;
                    });
                }
            }>
                {move || {
                    let Mode::Editing(LayoutChange::Move {card, destination, position}) = mode.get() else { return None };
                    let saved = saved.get()?;
                    let others = saved.cards().iter().filter(|c| c.category_id == destination && c.id != card).count();
                    Some((1..=others + 1).map(|i| view! {
                        <option value=i.to_string() selected={i == position}>{i}</option>
                    }).collect_view())
                }}
            </select>
        </label>
    }
}

fn change_title(library: Library) -> impl IntoView {
    let board = library.board;
    move || {
        let Mode::Editing(change) = library.mode.get_untracked() else {
            return None;
        };
        let saved = library.saved.get();
        let locale = board.locale.get();
        let (key, subject) = match change {
            LayoutChange::Create(_) => ("new_category", None),
            LayoutChange::Rename { .. } => ("rename_category", None),
            LayoutChange::Remove { category, .. } => {
                let name = saved.as_ref()?.category_label(category, &locale)?;
                ("remove_category", Some((&name.label, &name.locale)))
            }
            LayoutChange::Move { card, .. } => {
                let phrase = saved.as_ref()?.phrase(card, &locale)?;
                ("move_card", Some((&phrase.label, &phrase.locale)))
            }
        };
        Some(view! {
            {board.ui(key)}
            {subject.map(|(name, lang)| view! { " · "<span lang=lang.clone()>{name.clone()}</span> })}
        })
    }
}

fn form(library: Library) -> impl IntoView {
    let Library { board, mode, .. } = library;
    let Mode::Editing(change) = mode.get_untracked() else {
        return None;
    };
    let fields = match change {
        LayoutChange::Create(name) | LayoutChange::Rename { name, .. } => {
            let language = name.locale.clone();
            view! {
                <label>{move || format!("{} ({language})", board.ui("category_name"))}
                    <input id="category-name" class="ov-focus" lang=name.locale prop:value=name.label
                        autocomplete="off" spellcheck="false" on:input=move |ev| {
                            library.notice.set(None);
                            mode.update(|m| {
                                if let Mode::Editing(LayoutChange::Create(name) | LayoutChange::Rename {name, ..}) = m {
                                    name.label = event_target_value(&ev);
                                }
                            });
                        }/>
                </label>
            }.into_any()
        }
        LayoutChange::Remove { category, .. } => {
            let has_cards = library
                .saved
                .get_untracked()?
                .cards()
                .iter()
                .any(|c| c.category_id == category);
            has_cards
                .then(|| {
                    view! {
                        <p>{move || board.ui("append_cards")}</p>
                        {destination(library, Some(category))}
                    }
                })
                .into_any()
        }
        LayoutChange::Move { .. } => {
            view! { {destination(library, None)} {positions(library)} }.into_any()
        }
    };
    Some(view! {
        <h3 id="layout-heading" tabindex="-1" class="ov-focus">
            {change_title(library)}
        </h3>
        <div class="card-fields">{fields}</div>
        <div class="card-actions">
            <button class="talk-control talk-action ov-focus" id="review-layout"
                on:click=move |_| library.preview_layout()>{move || board.ui("review_layout")}</button>
            {cancel(library)}
        </div>
    })
}

fn cancel(library: Library) -> impl IntoView {
    view! {
        <button id="cancel-board" class="talk-control ov-focus" disabled=move || library.busy.get()
            on:click=move |_| library.cancel_layout()>{move || library.board.ui("cancel")}</button>
    }
}

fn preview(library: Library) -> impl IntoView {
    let Library {
        board,
        mode,
        busy,
        review,
        ..
    } = library;
    let undo = mode.with_untracked(|m| matches!(m, Mode::Undo));
    let removing = mode.with_untracked(|m| matches!(m, Mode::Editing(LayoutChange::Remove { .. })));
    view! {
        <div id="board-preview" class="ov-focus" tabindex="-1" role="group" aria-labelledby="preview-heading">
            <h3 id="preview-heading">
                {removing.then(|| change_title(library))}
                {move || (!removing).then(|| board.ui(if undo {"undo_deletion"} else {"layout_preview"}))}
            </h3>
            {move || match review.get() {
                Some(Review::Change(content)) => Some(groups(library, &content, false)),
                _ => None,
            }}
        </div>
        <div class="card-actions">
            <button id="save-board" class="talk-control talk-action ov-focus"
                aria-disabled=move || (busy.get() || library.blocked()).to_string()
                on:click=move |_| if !library.blocked() {library.commit()}>
                {move || board.ui(if removing {"remove_category"} else {"save_board"})}
            </button>
            <Show when=move || !undo && !library.blocked()>
                <button id="revise-layout" class="talk-control ov-focus" disabled=move || busy.get()
                    on:click=move |_| if let Mode::Editing(change) = mode.get_untracked() { library.edit_layout(change) }>
                    {move || board.ui("revise_card")}
                </button>
            </Show>
            {cancel(library)}
        </div>
    }
}

pub(super) fn panel(library: Library) -> impl IntoView {
    view! {
        <Show when=move || library.review.with(Option::is_none) fallback=move || preview(library)>
            <Show when=move || library.mode.with(|m| matches!(m, Mode::Groups)) fallback=move || form(library)>
                {overview(library)}
            </Show>
        </Show>
    }
}

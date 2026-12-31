mod board;

use board::Board;
use leptos::{ev, mount::mount_to_body, prelude::*};
use openvez_core::MessageId;
use openvez_talk::{Event, MyTurn, Phase};

fn main() {
    // Leave the bilingual HTML in place until both content and UI are ready.
    let Ok(talk) = MyTurn::load() else { return };
    mount_to_body(move || app(talk));
    if let Some(fallback) = document().get_element_by_id("fallback") {
        fallback.remove();
    }
}

fn app(talk: MyTurn) -> impl IntoView {
    let board = Board::new(talk);
    let (cards, replies) = board.talk.with_value(|talk| {
        let cards = talk.board().cards();
        let replies = talk.board().quick_replies();
        // A shared card has its only button in the quick replies.
        let tiles = cards
            .iter()
            .filter(|card| !replies.contains(card.id()))
            .map(|card| choice(board, card.id(), card.icon(), false))
            .collect_view();
        let shortcuts = replies
            .iter()
            .map(|id| {
                let icon = cards
                    .iter()
                    .find(|card| card.id() == id)
                    .map_or(id.as_str(), |card| card.icon());
                choice(board, id, icon, true)
            })
            .collect_view();
        (tiles, shortcuts)
    });

    view! {
        {toolbar(board)}
        <main class="wrap" on:keydown=prevent_repeat on:focusin=move |event| board.remember_focus(event)>
            <p class="eyebrow">{move || board.ui("title")}</p>
            <h1 id="question">{move || board.ui("choose")}</h1>
            <div class="choices" id="cards" role="group" aria-labelledby="question">{cards}</div>
            <h2 id="quick">{move || board.ui("replies")}</h2>
            <div class="choices" id="replies" role="group" aria-labelledby="quick">{replies}</div>
            {turn(board)}
            <div class="feedback" role="status" aria-atomic="true">{board.feedback}</div>
        </main>
    }
}

// Keep native button behavior, including Space on keyup. A held Enter must
// not activate the next button when focus moves after correction or resume.
fn prevent_repeat(event: ev::KeyboardEvent) {
    if event.repeat() && event.key() == "Enter" {
        event.prevent_default();
    }
}

fn toolbar(board: Board) -> impl IntoView {
    let large = RwSignal::new(false);
    let contrast = RwSignal::new(false);
    Effect::new(move |_| {
        let root = document().document_element().unwrap();
        let _ = root.toggle_attribute_with_force("data-large", large.get());
        let _ = root.set_attribute(
            "data-ov-contrast",
            if contrast.get() { "high" } else { "normal" },
        );
    });
    view! {
        <header>
            <div class="wrap bar">
                <div class="brand">
                    <img src="openvez.svg" alt="OpenVez" width="148" height="36"/>
                    "Talk"
                </div>
                <select id="language" class="ov-focus" aria-label=move || board.ui("language")
                    prop:value=move || board.locale.get()
                    on:change=move |event| board.set_language(&event_target_value(&event))>
                    <option lang="pt-BR" value="pt-BR">"Português"</option>
                    <option lang="en" value="en">"English"</option>
                </select>
                <div class="settings" on:keydown=prevent_repeat>
                    <button class="ov-focus" id="large" aria-pressed=move || large.get().to_string()
                        on:click=move |_| large.update(|v| *v = !*v)>
                        <b aria-hidden="true">"Aa"</b>{move || board.ui("large")}
                    </button>
                    <button class="ov-focus" id="contrast" aria-pressed=move || contrast.get().to_string()
                        on:click=move |_| contrast.update(|v| *v = !*v)>
                        <svg aria-hidden="true"><use href="#contrast-icon"/></svg>
                        {move || board.ui("contrast")}
                    </button>
                </div>
            </div>
        </header>
    }
}

fn choice(board: Board, id: &MessageId, icon: &str, reply: bool) -> impl IntoView + use<> {
    let key = id.as_str().to_owned();
    let id = StoredValue::new(id.clone());
    let style = if reply { "talk-reply" } else { "talk-card" };
    let view_box = if reply { "0 0 24 24" } else { "0 0 112 96" };
    view! {
        <button id=format!("choice-{key}") data-id=key class=format!("talk-control ov-focus {style}")
            aria-pressed=move || id.with_value(|id| board.pressed(id)).to_string()
            on:click=move |_| board.dispatch(Event::Select(id.get_value()))>
            <svg aria-hidden="true" viewBox=view_box><use href=format!("#{icon}")/></svg>
            <span>{move || id.with_value(|id| board.label(id))}</span>
        </button>
    }
}

fn turn(board: Board) -> impl IntoView {
    let paused = move || board.state.with(|s| s.is_paused());
    let reviewing = move || {
        board
            .state
            .with(|s| matches!(s.phase(), Phase::Reviewing(_)))
    };
    let showing = move || board.state.with(|s| matches!(s.phase(), Phase::Showing(_)));
    let status = move || {
        if paused() {
            "paused"
        } else if reviewing() {
            "review"
        } else {
            "showing"
        }
    };

    view! {
        <Show when=move || paused() || reviewing() || showing()>
            <div class="turn">
                <h2 id="turn" class="message ov-focus" tabindex="-1">
                    <strong id="status" class:talk-paused=paused>{move || board.ui(status())}</strong>
                    <span id="sentence" class:confirmed=move || showing() && !paused()>
                        {move || board.sentence()}
                    </span>
                </h2>
                <div class="actions">
                    <Show when=paused>
                        <button class="talk-control talk-action ov-focus" id="resume"
                            on:click=move |_| board.dispatch(Event::Resume)>
                            <svg aria-hidden="true"><use href="#return"/></svg>
                            {move || board.ui("resume")}
                        </button>
                    </Show>
                    <Show when=move || !paused() && reviewing()>
                        <button class="talk-control talk-action ov-focus" id="confirm"
                            on:click=move |_| board.dispatch(Event::Confirm)>
                            {move || board.ui("confirm")}
                        </button>
                    </Show>
                    <Show when=move || !paused()>
                        <button class="talk-control ov-focus" id="correct"
                            on:click=move |_| board.dispatch(Event::Correct)>
                            <svg aria-hidden="true"><use href="#return"/></svg>
                            {move || board.ui("correct")}
                        </button>
                    </Show>
                    <button class="talk-control ov-focus" id="reset" class:talk-action=move || showing() && !paused()
                        on:click=move |_| board.dispatch(Event::Reset)>
                        {move || board.ui("reset")}
                    </button>
                </div>
                <Show when=move || showing() && !paused()>
                    <div class="audio">
                        <button class="talk-control" disabled aria-describedby="unavailable">
                            <svg aria-hidden="true"><use href="#muted"/></svg>
                            {move || board.ui("play")}
                        </button>
                        <span id="unavailable">{move || board.ui("audio_unavailable")}</span>
                    </div>
                </Show>
            </div>
        </Show>
    }
}

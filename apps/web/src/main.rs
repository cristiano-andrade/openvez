mod board;
mod connection;
mod pairing;
mod revisions;
mod settings;
mod sharing;
mod speech;

use board::Board;
use leptos::{ev, mount::mount_to_body, prelude::*};
use openvez_core::MessageId;
use openvez_talk::{Event, MyTurn, Phase};
use sharing::Sharing;
use speech::Audio;
use wasm_bindgen::prelude::*;

#[wasm_bindgen(module = "/src/offline.js")]
extern "C" {
    #[wasm_bindgen(js_name = watchOffline)]
    fn watch_offline(report: JsValue);
}

fn main() {
    // Leave the bilingual HTML in place until both content and UI are ready.
    let Ok(talk) = MyTurn::load() else { return };
    mount_to_body(move || app(talk));
    if let Some(fallback) = document().get_element_by_id("fallback") {
        fallback.remove();
    }
}

fn app(talk: MyTurn) -> impl IntoView {
    let saved = RwSignal::new(None);
    let board = Board::new(talk, saved.read_only());
    let sharing = Sharing::new(board);
    let library = revisions::Library::new(board, saved);
    // Only the combined Pages build has a portal one directory above Talk.
    let portal = document()
        .document_element()
        .is_some_and(|root| root.has_attribute("data-ov-portal"));
    let ui = move |key: &str| sharing.named(key);
    // Alternate live regions so two accepted turns with identical text
    // each populate an empty region. Only the latest notice stays on the page.
    let first = RwSignal::new(String::new());
    let second = RwSignal::new(String::new());
    let announce = move |text| {
        let (previous, next) = if first.with_untracked(String::is_empty) {
            (second, first)
        } else {
            (first, second)
        };
        previous.set(String::new());
        next.set(text);
    };
    Effect::watch(
        move || sharing.link.status.get(),
        move |_, _, _| announce(sharing.notice()),
        false,
    );
    // Language changes redraw visible labels without replaying a previous alert.
    Effect::watch(
        move || board.locale.get(),
        move |_, _, _| announce(String::new()),
        false,
    );
    let offline = RwSignal::new(None);
    let report = Closure::<dyn Fn(bool, bool)>::new(move |ready, existing| {
        offline.set(Some((ready, existing)));
    });
    watch_offline(report.into_js_value());
    let (cards, replies) = board.talk.with_value(|talk| {
        let cards = talk.board().cards();
        let replies = talk.board().quick_replies();
        // A shared card has its only button in the quick replies.
        let tiles = cards
            .iter()
            .filter(|card| !replies.contains(card.id()))
            .map(|card| choice(board, card.id(), symbol(card.icon()), false))
            .collect_view();
        let shortcuts = replies
            .iter()
            .map(|id| {
                let icon = cards
                    .iter()
                    .find(|card| card.id() == id)
                    .map_or(id.as_str(), |card| card.icon());
                choice(board, id, symbol(icon), true)
            })
            .collect_view();
        (tiles, shortcuts)
    });

    view! {
        {settings::toolbar(board, library)}
        <main class="wrap" on:keydown=prevent_repeat on:focusin=move |event| board.remember_focus(event)>
            <div class="intro">
                <div>
                    <p class="eyebrow">{move || board.ui("title")}</p>
                    <h1 id="question" class="ov-focus" tabindex="-1">{move || board.ui("choose")}</h1>
                </div>
                {(!portal).then(|| pairing::badge(sharing.link,ui))}
            </div>
            {(!portal).then(|| pairing::panel(sharing.link,ui))}
            <Show when=move || !sharing.speaker()>{sharing.inbox()}</Show>
            <div id="pair-live" class="feedback">
                <div aria-live="polite">{first}</div>
                <div aria-live="polite">{second}</div>
            </div>
            <div class="choices" id="cards" role="group" aria-labelledby="question">{cards}</div>
            <h2 id="quick">{move || board.ui("replies")}</h2>
            <div class="choices" id="replies" role="group" aria-labelledby="quick">{replies}</div>
            {turn(board,sharing)}
            {revisions::cards(board)}
            <Show when=move || sharing.speaker()>{sharing.inbox()}</Show>
            <div class="feedback" role="status" aria-atomic="true">{board.feedback}</div>
        </main>
        <footer class="wrap">
            <div id="offline">
                // On a cold start the reader already reads the cached page from the top.
                {move || (offline.get() == Some((true, true))).then(|| board.ui("offline_ready"))}
                <span aria-live="polite" aria-atomic="true">
                    {move || match offline.get() {
                        Some((false, _)) => Some(board.ui("offline_unavailable")),
                        Some((true, false)) => Some(board.ui("offline_ready")),
                        _ => None,
                    }}
                </span>
            </div>
            {portal.then(|| view! {
                <a class="talk-control ov-focus" href="../">{move || board.ui("portal")}</a>
            })}
        </footer>
    }
}

// Keep native button behavior, including Space on keyup. A held Enter must
// not activate the next button when focus moves after correction or resume.
fn prevent_repeat(event: ev::KeyboardEvent) {
    if event.repeat() && event.key() == "Enter" {
        event.prevent_default();
    }
}

fn symbol(icon: &str) -> impl IntoView + use<> {
    let view_box = if matches!(icon, "yes" | "no" | "clock" | "speech_bubble") {
        "0 0 24 24"
    } else {
        "0 0 112 96"
    };
    view! { <svg aria-hidden="true" viewBox=view_box><use href=format!("#{icon}")/></svg> }
}

fn choice<V: IntoView + 'static>(
    board: Board,
    id: &MessageId,
    visual: V,
    reply: bool,
) -> impl IntoView + use<V> {
    let key = id.as_str().to_owned();
    let id = StoredValue::new(id.clone());
    let style = if reply { "talk-reply" } else { "talk-card" };

    view! {
        <button id=format!("choice-{key}") data-id=key class=format!("talk-control ov-focus {style}")
            aria-pressed=move || id.with_value(|id| board.pressed(id)).to_string()
            on:click=move |_| board.dispatch(Event::Select(id.get_value()))>
            {visual}
            <span lang=move || id.with_value(|id| board.language(id))>{move || id.with_value(|id| board.label(id))}</span>
        </button>
    }
}

fn audio(board: Board) -> impl IntoView {
    let unavailable = move || board.audio() == Audio::Unavailable;
    let playing = move || board.audio() == Audio::Playing;
    view! {
        <button id="audio" class="talk-control ov-focus"
            disabled=unavailable
            aria-describedby=move || unavailable().then_some("unavailable")
            on:click=move |_| match untrack(|| board.audio()) {
                Audio::Ready => board.dispatch(Event::Play),
                Audio::Playing => speech::stop(),
                Audio::Unavailable => {}
            }>
            <svg aria-hidden="true"><use href=move || match board.audio() {
                Audio::Unavailable => "#muted",
                Audio::Ready => "#speaker",
                Audio::Playing => "#stop",
            }/></svg>
            {move || board.ui(if playing() { "stop" } else { "play" })}
        </button>
    }
}

fn turn(board: Board, sharing: Sharing) -> impl IntoView {
    let paused = move || board.state.with(|s| s.is_paused());
    let reviewing = move || {
        board
            .state
            .with(|s| matches!(s.phase(), Phase::Reviewing(_)))
    };
    let showing = move || board.state.with(|s| matches!(s.phase(), Phase::Showing(_)));
    let paired = move || {
        sharing.speaker()
            && board
                .state
                .with(|s| openvez_talk::exchange::confirmed(s).is_some())
    };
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
            <div class="turn" class:paired=paired>
                <h2 id="turn" class="message ov-focus" tabindex="-1">
                    <strong id="status" class:talk-paused=paused>{move || board.ui(status())}</strong>
                    <span id="sentence" lang=move || board.sentence_language() class:confirmed=move || showing() && !paused()>
                        {move || board.sentence()}
                    </span>
                </h2>
                <Show when=paired>{sharing.delivery()}</Show>
                <div class="actions">
                    <Show when=paired>{audio(board)}</Show>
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
                    <button class="talk-control ov-focus" id="reset" class:talk-action=move || showing() && !paused() && !paired()
                        on:click=move |_| board.dispatch(Event::Reset)>
                        <Show when=paired><svg aria-hidden="true"><use href="#again"/></svg></Show>
                        // Reset also lets the speaker correct a paused choice without resuming.
                        {move || board.ui(if paused() && (reviewing() || showing()) { "correct" } else { "reset" })}
                    </button>
                    <Show when=paired>{sharing.send_button()}</Show>
                </div>
                <Show when=move || showing() && !paused()>
                    <div class="audio">
                        <Show when=move || !paired()>{audio(board)}</Show>
                        <span id="unavailable" aria-live="polite">
                            {move || (board.audio()==Audio::Unavailable).then(||board.ui("audio_unavailable"))}
                        </span>
                    </div>
                </Show>
            </div>
        </Show>
    }
}

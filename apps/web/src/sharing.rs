use crate::{
    Board,
    connection::{Connection, Stage},
    speech::{self, Audio},
};
use leptos::prelude::*;
use openvez_core::session::{Delivery, Role};
use openvez_talk::exchange::{REPLIES, Talk, confirmed};

#[derive(Clone, Copy)]
pub struct Sharing {
    board: Board,
    pub link: Connection,
}

impl Sharing {
    pub fn new(board: Board) -> Self {
        Self {
            board,
            link: Connection::watch::<Talk>(),
        }
    }

    pub fn speaker(self) -> bool {
        self.link.stage.get() == Stage::Connected && self.link.role.get() == Role::Initiator
    }

    pub fn named(self, key: &str) -> String {
        if key.is_empty() {
            return String::new();
        }
        self.board.ui(key).replace("{name}", &self.link.peer.get())
    }

    pub fn notice(self) -> String {
        let key = self.link.status.get();
        let mut label = self.named(key);
        if let Some(s) = self.link.shared.get() {
            match key {
                "received" => label.push_str(&format!(". {}", self.board.translate_id(&s.request))),
                "answered" => {
                    if let Some(reply) = s.reply {
                        label.push_str(&format!(
                            ". {} {}",
                            self.board.translate_id(&s.request),
                            self.board.ui(&reply)
                        ))
                    }
                }
                _ => {}
            }
        }
        label
    }

    fn current(self) -> Option<Delivery> {
        let id = self.board.local_id.get();
        self.link
            .shared
            .with(|s| s.as_ref().filter(|s| s.local_id == id).map(|s| s.delivery))
    }

    pub fn delivery(self) -> impl IntoView {
        view! {
            <strong id="delivery">
                <Show when=move ||self.current().is_none()><svg aria-hidden="true"><use href="#lock"/></svg></Show>
                {move ||self.named(self.current().map_or("private",status))}
            </strong>
        }
    }

    pub fn send_button(self) -> impl IntoView {
        let sent = move || self.current().is_some_and(|d| d != Delivery::Failed);
        view! {
            <button id="send" class="talk-control talk-action ov-focus"
                aria-disabled=move ||sent().to_string()
                on:click=move |_| {
                    if let Some(id)=confirmed(&self.board.state.get_untracked()){
                        self.link.transmit("phrase",Some(id),self.board.local_id.get_untracked());
                    }
                }>
                <svg aria-hidden="true"><use href="#plane"/></svg>
                {move ||self.named("send")}
            </button>
        }
    }

    fn play(self, key: &str) {
        match untrack(|| self.board.partner_audio()) {
            Audio::Ready => speech::speak(
                &self.board.translate_id(key),
                true,
                &self.board.locale.get_untracked(),
            ),
            Audio::Playing => speech::stop(),
            Audio::Unavailable => {}
        }
    }

    pub fn inbox(self) -> impl IntoView {
        let link = self.link;
        let active = move || {
            link.shared
                .with(|s| s.as_ref().map(|s| (s.turn, s.withdrawn)))
        };
        view! {
            <For each=move ||active().into_iter() key=|entry|*entry let:entry>
                {self.shared_turn(entry.0,entry.1)}
            </For>
        }
    }

    // Key reply controls to the actual turn. A delayed click on a detached
    // button must never answer the replacement.
    fn shared_turn(self, turn: u32, withdrawn: bool) -> impl IntoView {
        let link = self.link;
        let board = self.board;
        let request = link
            .shared
            .with_untracked(|s| s.as_ref().unwrap().request.clone());
        let icon = board.talk.with_value(|talk| {
            talk.board()
                .cards()
                .iter()
                .find(|card| card.id().as_str() == request)
                .map_or(request.as_str(), |card| card.icon())
                .to_owned()
        });
        let id = StoredValue::new(request);
        let partner = link.role.get_untracked() == Role::Partner;
        if partner {
            on_cleanup(speech::stop_received);
        }
        let same_message = move || {
            !partner
                && self.current().is_some()
                && board.state.with(|state| confirmed(state).is_some())
        };
        let current = move || link.shared.get().filter(|s| s.turn == turn);
        let can_reply =
            move || current().is_some_and(|s| s.reply.is_none() || s.delivery == Delivery::Failed);
        let reply = move || current().and_then(|s| s.reply).map(|key| board.ui(&key));
        let show_status = move || {
            if same_message() {
                return false;
            }
            if withdrawn {
                return true;
            }
            if partner {
                reply().is_some()
            } else {
                reply().is_none()
            }
        };
        let valid = move || {
            link.shared
                .with_untracked(|s| s.as_ref().is_some_and(|s| s.turn == turn && !s.withdrawn))
        };
        let unavailable = move || board.partner_audio() == Audio::Unavailable;
        let playing = move || board.partner_audio() == Audio::Playing;
        let controls = REPLIES
            .into_iter()
            .map(move |key| {
                view! {
                    <button class="talk-control ov-focus" id=format!("reply-{key}")
                        aria-disabled=move ||(!can_reply()).to_string()
                        on:click=move |_|if valid(){link.transmit("reply",Some(key),0)}>
                        {move ||board.ui(key)}
                    </button>
                }
            })
            .collect_view();
        view! {
            <section id="shared" class:receipt=same_message on:focusin=|event|event.stop_propagation()>
                <Show when=move ||!same_message()>
                    <h2>{move ||self.named(if partner{"received"}else{"sent"})}</h2>
                    <div class="shared-phrase" class:withdrawn=withdrawn>
                        <svg aria-hidden="true"><use href=format!("#{icon}")/></svg>
                        <strong id="shared-text">{move ||id.with_value(|id|board.translate_id(id))}</strong>
                    </div>
                </Show>
                <Show when=move ||reply().is_some()>
                    <p id="shared-reply">
                        {move ||self.named(if partner{"your_reply"}else{"answered"})}" · "
                        <strong>{reply}</strong>
                    </p>
                </Show>
                <Show when=show_status>
                    <strong id="shared-status">{move ||current().map(|s|self.named(status(s.delivery)))}</strong>
                </Show>
                <Show when=move ||!withdrawn && !partner>
                    <button class="talk-control ov-focus" id="withdraw"
                        aria-disabled=move ||current().is_some_and(|s|s.delivery==Delivery::Pending).to_string()
                        on:click=move |_|if valid(){link.transmit("withdraw",None,0)}>
                        <svg aria-hidden="true"><use href="#return"/></svg>
                        {move ||board.ui("withdraw")}
                    </button>
                </Show>
                <Show when=move ||!withdrawn && partner>
                    <div class="pair-row">
                        <button class="talk-control ov-focus" id="pair-play" disabled=unavailable
                            on:click=move |_|if valid(){id.with_value(|key|self.play(key))}>
                            <svg aria-hidden="true"><use href=move ||if playing(){"#stop"}else if unavailable(){"#muted"}else{"#speaker"}/></svg>
                            {move ||board.ui(if playing(){"stop"}else{"play"})}
                        </button>
                        {controls.clone()}
                    </div>
                    <Show when=unavailable><p>{move ||board.ui("audio_unavailable")}</p></Show>
                </Show>
            </section>
        }
    }
}

fn status(delivery: Delivery) -> &'static str {
    match delivery {
        Delivery::Pending => "pending",
        Delivery::Delivered => "delivered",
        Delivery::Failed => "failed",
        Delivery::Answered => "responded",
        Delivery::Superseded => "withdrawn",
    }
}

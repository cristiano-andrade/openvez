use crate::connection::{Connection, Stage, scan, stop_camera, valid_code};
use leptos::{html, prelude::*};
use openvez_core::session::Role;
use qrcodegen::{QrCode, QrCodeEcc};
use std::fmt::Write;
use wasm_bindgen::prelude::*;

fn qr(code: &str) -> impl IntoView + use<> {
    let qr = QrCode::encode_text(code, QrCodeEcc::Medium).expect("16 character invitation");
    let mut path = String::new();
    for y in 0..qr.size() {
        for x in 0..qr.size() {
            if qr.get_module(x, y) {
                write!(path, "M{x} {y}h1v1h-1z").unwrap();
            }
        }
    }
    let size = qr.size() + 8;
    view! {
        <svg id="pair-qr" aria-hidden="true" viewBox=format!("-4 -4 {size} {size}") shape-rendering="crispEdges">
            <path fill="black" d=path/>
        </svg>
    }
}

fn camera(link: Connection) {
    if link.scanning.get_untracked() {
        stop_camera();
        link.scanning.set(false);
        return;
    }
    link.scanning.set(true);
    link.status.set("");
    let decode = Closure::<dyn Fn(u32, u32, Vec<u8>) -> String>::new(
        move |w: u32, h: u32, pixels: Vec<u8>| {
            let mut decoder = quircs::Quirc::default();
            decoder
                .identify(w as usize, h as usize, &pixels)
                .flatten()
                .filter_map(|c| String::from_utf8(c.decode().ok()?.payload).ok())
                .find(|s| valid_code(s))
                .unwrap_or_default()
        },
    );
    scan(decode.into_js_value());
}

pub fn badge(
    link: Connection,
    ui: impl Fn(&str) -> String + Copy + Send + Sync + 'static,
) -> impl IntoView {
    let local = move || link.stage.get() == Stage::Local;
    let paired = move || {
        matches!(
            link.stage.get(),
            Stage::Connected | Stage::Offline | Stage::Lost
        )
    };
    view! {
        <div class="connection" class:online=move || link.stage.get()==Stage::Connected
            on:focusin=|event|event.stop_propagation()>
            <Show when=move || link.stage.get()==Stage::Connected>
                <strong id="pair-peer">
                    <svg aria-hidden="true"><use href="#devices"/></svg>
                    {move || ui("connected")}
                </strong>
            </Show>
            <button class="talk-control ov-focus" id="pair"
                on:click=move |_| {
                    if local(){
                        link.stage.set(Stage::Setup);
                        link.status.set("");
                    }else{
                        link.end(if paired(){"ended"}else{""});
                    }
                }>
                <Show when=local><svg aria-hidden="true"><use href="#devices"/></svg></Show>
                {move ||ui(if local(){"pair"}else if paired(){"end"}else{"cancel"})}
            </button>
        </div>
    }
}

pub fn panel(
    link: Connection,
    ui: impl Fn(&str) -> String + Copy + Send + Sync + 'static,
) -> impl IntoView {
    let name = NodeRef::<html::Input>::new();
    let start = move |create| {
        if let Some(input) = name.get_untracked() {
            link.start(&input.value(), create)
        }
    };
    let stage = move || link.stage.get();
    let setup = move || stage() == Stage::Setup;
    view! {
        <div class="pair-panel" on:focusin=|event|event.stop_propagation()>
            <Show when=move ||stage()!=Stage::Connected && !link.status.get().is_empty()>
                <strong id="pair-status">{move ||ui(link.status.get())}</strong>
            </Show>
            <Show when=setup>
                <h2>{move ||ui("pair_title")}</h2>
                <p>{move ||ui("scope")}</p>
                <div class="pair-row">
                    <label>{move ||ui("name")}
                        <input id="pair-name" class="ov-focus" node_ref=name maxlength="24" autocomplete="off" spellcheck="false"/>
                    </label>
                    <button id="pair-create" class="talk-control talk-action ov-focus"
                        on:click=move |_|start(true)>{move ||ui("create")}</button>
                </div>
                <div class="pair-row">
                    <label>{move ||ui("code")}
                        <input id="pair-code" class="ov-focus" maxlength="23" autocomplete="off" spellcheck="false"
                            autocapitalize="characters" prop:value=move ||link.code.get()
                            on:input=move |event|link.code.set(event_target_value(&event))/>
                    </label>
                    <button id="pair-scan" class="talk-control ov-focus" on:click=move |_|camera(link)>
                        {move ||ui(if link.scanning.get(){"stop_scan"}else{"scan"})}
                    </button>
                    <button id="pair-join" class="talk-control talk-action ov-focus"
                        on:click=move |_|start(false)>{move ||ui("join")}</button>
                </div>
                <video id="pair-camera" muted playsinline hidden=move ||!link.scanning.get() aria-hidden="true"></video>
            </Show>
            <Show when=move ||stage()==Stage::Invite>
                <div class="pair-row">
                    {move ||link.code.with(|code|valid_code(code).then(||qr(code)))}
                    <p>{move ||ui("code")}
                        <strong id="pair-invite">
                            {move ||link.code.get().as_bytes().chunks(4).map(String::from_utf8_lossy).collect::<Vec<_>>().join(" ")}
                        </strong>
                    </p>
                </div>
            </Show>
            <Show when=move ||stage()==Stage::Consent>
                <p>{move ||ui(if link.role.get()==Role::Initiator{"as_sender"}else{"as_partner"})}</p>
                <p>{move ||ui("scope")}</p>
                <button id="pair-accept" class="talk-control talk-action ov-focus"
                    on:click=move |_|link.accept()>{move ||ui("accept")}</button>
            </Show>
            <Show when=move ||stage()==Stage::Offline>
                <button id="pair-reconnect" class="talk-control ov-focus" on:click=move |_|link.resume()>
                    {move ||ui("reconnect")}
                </button>
            </Show>
            <Show when=move ||stage()==Stage::Lost>
                <p>{move ||ui("await_peer")}</p>
            </Show>
        </div>
    }
}

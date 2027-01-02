use super::{Board, prevent_repeat};
use leptos::prelude::*;
use wasm_bindgen::prelude::*;
use wasm_bindgen_futures::spawn_local;

#[wasm_bindgen(module = "/src/storage.js")]
extern "C" {
    type Saved;

    #[wasm_bindgen(method, getter)]
    fn locale(this: &Saved) -> String;
    #[wasm_bindgen(method, getter = textLevel)]
    fn level(this: &Saved) -> u8;
    #[wasm_bindgen(method, getter = highContrast)]
    fn contrast(this: &Saved) -> bool;
    #[wasm_bindgen(method, getter = reduceMotion)]
    fn motion(this: &Saved) -> bool;

    #[wasm_bindgen(js_name = portalSettings)]
    fn defaults() -> Saved;
    #[wasm_bindgen(catch, js_name = loadSettings)]
    async fn load() -> Result<Option<Saved>, JsValue>;
    #[wasm_bindgen(catch, js_name = saveSettings)]
    async fn save(locale: &str, level: u8, contrast: bool, motion: bool) -> Result<(), JsValue>;
    #[wasm_bindgen(catch, js_name = clearSettings)]
    async fn clear() -> Result<(), JsValue>;
}

#[derive(Clone, Copy)]
struct Settings {
    level: RwSignal<u8>,
    contrast: RwSignal<bool>,
    motion: RwSignal<bool>,
    revision: StoredValue<u32>,
    busy: RwSignal<bool>,
    notice: RwSignal<Option<&'static str>>,
}

impl Settings {
    fn new(board: Board) -> Self {
        let settings = Self {
            level: RwSignal::new(0),
            contrast: RwSignal::new(false),
            motion: RwSignal::new(false),
            revision: StoredValue::new(0),
            busy: RwSignal::new(false),
            notice: RwSignal::new(None),
        };

        settings.apply(board, defaults());
        // Render immediately. A late read must never replace a local edit or reset.
        spawn_local(async move {
            let result = load().await;
            if settings.revision.get_value() != 0 {
                return;
            }
            match result {
                Ok(Some(saved)) => settings.apply(board, saved),
                Ok(None) => {}
                Err(_) => settings.notice.set(Some("settings_unavailable")),
            }
        });
        Effect::new(move |_| {
            let root = document().document_element().unwrap();
            let level = settings.level.get();
            if level == 0 {
                let _ = root.remove_attribute("data-large");
            } else {
                let _ = root.set_attribute("data-large", &level.to_string());
            }
            let _ = root.toggle_attribute_with_force("data-reduce-motion", settings.motion.get());
            let _ = root.set_attribute(
                "data-ov-contrast",
                if settings.contrast.get() {
                    "high"
                } else {
                    "normal"
                },
            );
        });
        settings
    }

    fn apply(self, board: Board, values: Saved) {
        board.set_language(Some(&values.locale()));
        self.level.set(values.level());
        self.contrast.set(values.contrast());
        self.motion.set(values.motion());
    }

    fn edit(self) {
        self.revision.update_value(|n| *n += 1);
        self.notice.set(None);
    }

    fn toggle(self, flag: RwSignal<bool>) {
        self.edit();
        flag.update(|v| *v = !*v);
    }

    fn persist(self, board: Board, reset: bool) {
        if self.busy.get_untracked() {
            return;
        }
        self.edit();
        let revision = self.revision.get_value();
        self.busy.set(true);
        if reset {
            self.apply(board, defaults());
        }
        let locale = board.locale.get_untracked();
        let level = self.level.get_untracked();
        let contrast = self.contrast.get_untracked();
        let motion = self.motion.get_untracked();
        spawn_local(async move {
            let result = if reset {
                clear().await
            } else {
                save(&locale, level, contrast, motion).await
            };
            self.busy.set(false);
            if self.revision.get_value() == revision || result.is_err() {
                self.notice.set(Some(match (reset, result) {
                    (true, Ok(())) => "settings_reset",
                    (true, Err(_)) => "reset_failed",
                    (false, Ok(())) => "settings_saved",
                    (false, Err(_)) => "settings_unavailable",
                }));
            }
        });
    }
}

fn build_label(board: Board) -> String {
    let revision = document()
        .document_element()
        .and_then(|root| root.get_attribute("data-ov-revision"));
    match revision.filter(|id| !id.is_empty()) {
        Some(id) => format!("{} {id}", board.ui("build")),
        None => board.ui("build_unknown"),
    }
}

pub fn toolbar(board: Board, library: crate::revisions::Library) -> impl IntoView {
    let settings = Settings::new(board);
    let expanded = RwSignal::new(false);
    let Settings {
        level,
        contrast,
        motion,
        busy,
        notice,
        ..
    } = settings;
    view! {
        <header>
            <div class="wrap bar">
                <div class="brand">
                    <img src="openvez.svg" alt="OpenVez" width="148" height="36"/>
                    "Talk"
                </div>
                <select id="language" class="ov-focus" aria-label=move || board.ui("language")
                    prop:value=move || board.locale.get()
                    on:change=move |event| {
                        settings.edit();
                        board.set_language(Some(&event_target_value(&event)));
                    }>
                    <option lang="pt-BR" value="pt-BR">"Português"</option>
                    <option lang="en" value="en">"English"</option>
                </select>
                <div class="settings" on:keydown=prevent_repeat>
                    <button class="ov-focus" id="large" aria-pressed=move || (level.get() > 0).to_string()
                        on:click=move |_| {
                            settings.edit();
                            level.set(if level.get_untracked() == 0 { 8 } else { 0 });
                        }>
                        <b aria-hidden="true">"Aa"</b>{move || board.ui("large")}
                    </button>
                    <button class="ov-focus" id="contrast" aria-pressed=move || contrast.get().to_string()
                        on:click=move |_| settings.toggle(contrast)>
                        <svg aria-hidden="true"><use href="#contrast-icon"/></svg>
                        {move || board.ui("contrast")}
                    </button>
                    <button class="ov-focus" id="settings" aria-controls="settings-panel"
                        aria-expanded=move || expanded.get().to_string()
                        on:click=move |_| expanded.update(|v| *v = !*v)>
                        {move || board.ui("settings")}
                    </button>
                </div>
            </div>
            <div class="wrap" id="settings-panel" on:keydown=prevent_repeat>
                <Show when=move || expanded.get()>
                    <div class="preferences" role="group" aria-labelledby="settings">
                        <button class="talk-control ov-focus" id="motion"
                            aria-pressed=move || motion.get().to_string()
                            on:click=move |_| settings.toggle(motion)>
                            <span class="switch" aria-hidden="true"></span>{move || board.ui("motion")}
                        </button>
                        <button class="talk-control talk-action ov-focus" id="save-settings"
                            aria-disabled=move || busy.get().to_string()
                            on:click=move |_| settings.persist(board, false)>
                            {move || board.ui("save_settings")}
                        </button>
                        <button class="talk-control ov-focus" id="reset-settings"
                            aria-disabled=move || busy.get().to_string()
                            on:click=move |_| settings.persist(board, true)>
                            {move || board.ui("reset_settings")}
                        </button>
                        <p>
                            <span hidden=move || notice.get().is_some()>{move || board.ui("settings_hint")}</span>
                            <span role="status" aria-atomic="true">
                                {move || notice.get().map(|key| board.ui(key))}
                            </span>
                        </p>
                        <p id="build-revision">{move || build_label(board)}</p>
                    </div>
                    {crate::revisions::panel(library, expanded)}
                </Show>
            </div>
        </header>
    }
}

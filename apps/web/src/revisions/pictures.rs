use super::{Library, content::Picture, focus_later};
use leptos::prelude::*;
use wasm_bindgen::prelude::*;
use wasm_bindgen_futures::spawn_local;

#[wasm_bindgen(module = "/src/pictures.js")]
extern "C" {
    #[wasm_bindgen(catch, js_name = readPicture)]
    async fn read_picture(input: JsValue) -> Result<JsValue, JsValue>;
    #[wasm_bindgen(js_name = validPicture)]
    pub(super) fn valid_picture(encoded: &str) -> bool;
}

#[derive(Clone, Copy)]
pub(super) struct Attachment {
    pub value: RwSignal<Option<Picture>>,
    pub pending: RwSignal<bool>,
    request: StoredValue<u64>,
}

impl Attachment {
    pub fn new() -> Self {
        Self {
            value: RwSignal::new(None),
            pending: RwSignal::new(false),
            request: StoredValue::new(0),
        }
    }

    // A late decode must not replace a newer selection or revive a cancelled draft.
    fn stop(self) {
        self.request.update_value(|id| *id += 1);
        self.pending.set(false);
    }

    pub fn set(self, picture: Option<Picture>) {
        self.stop();
        self.value.set(picture);
    }

    fn choose(self, library: Library, input: JsValue) {
        self.stop();
        let request = self.request.get_value();
        library.change(|_| {});
        self.pending.set(true);
        spawn_local(async move {
            let result = read_picture(input).await;
            if self.request.try_get_value() != Some(request) {
                return;
            }
            self.pending.set(false);
            match result {
                Ok(value) => {
                    if let Some(data) = value.as_string() {
                        self.value.set(Some(Picture::from(data)));
                        library.notice.set(Some("picture_ready"));
                    }
                }
                Err(error) => {
                    library
                        .notice
                        .set(Some(if error.as_string().as_deref() == Some("size") {
                            "picture_size"
                        } else {
                            "picture_invalid"
                        }))
                }
            }
        });
    }
}

pub(crate) fn visual(icon: &str, picture: Option<Picture>) -> impl IntoView + use<> {
    view! {
        {picture.map(|data| view! {
            <img alt="" class="local-picture" src=format!("data:image/jpeg;base64,{data}")
                on:load=|event| { event_target::<web_sys::HtmlElement>(&event).set_hidden(false); }
                on:error=|event| { event_target::<web_sys::HtmlElement>(&event).set_hidden(true); } />
        })}
        {crate::symbol(icon)}
    }
}

pub(super) fn picker(library: Library) -> impl IntoView {
    let Library {
        board, attachment, ..
    } = library;
    on_cleanup(move || attachment.stop());
    let provided = move || attachment.value.with(Option::is_some);
    view! {
        <div class="card-actions picture-controls">
            {move || attachment.value.get().map(|data| view! {
                <img class="local-picture" alt=board.ui("picture_preview") src=format!("data:image/jpeg;base64,{data}")/>
            })}
            <label class="talk-control picture-picker">
                {move || board.ui(if provided() {"picture_replace"} else {"picture_choose"})}
                <input id="card-picture" type="file" accept="image/jpeg,image/png"
                    aria-describedby="picture-hint"
                    on:change=move |event| if let Some(target) = event.target() {
                        attachment.choose(library, target.into());
                    }/>
            </label>
            <Show when=provided>
                <button id="remove-picture" class="talk-control ov-focus" on:click=move |_| {
                    library.change(|_| {});
                    attachment.set(None);
                    focus_later("card-picture");
                }>{move || board.ui("picture_remove")}</button>
            </Show>
            <p id="picture-hint">{move || board.ui("picture_hint")}</p>
        </div>
    }
}

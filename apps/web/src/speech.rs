use leptos::prelude::*;
use wasm_bindgen::prelude::*;

#[wasm_bindgen(module = "/src/speech.js")]
extern "C" {
    #[wasm_bindgen(js_name = watchSpeech)]
    fn watch_speech(report: JsValue);
    pub fn refresh();
    pub fn speak(text: &str, from_partner: bool, language: &str);
    #[wasm_bindgen(js_name = stopReceived)]
    pub fn stop_received();
    pub fn preview(text: &str, language: &str);
    #[wasm_bindgen(js_name = stopPreview)]
    pub fn stop_preview();
    pub fn stop();
}

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Audio {
    Unavailable,
    Ready,
    Playing,
}

#[derive(Clone, Copy, Default)]
pub struct Voices {
    english: bool,
    portuguese: bool,
    playing: bool,
}

impl Voices {
    pub fn status(self, locale: &str) -> Audio {
        if self.playing {
            Audio::Playing
        } else if (locale == "en" && self.english) || (locale == "pt-BR" && self.portuguese) {
            Audio::Ready
        } else {
            Audio::Unavailable
        }
    }
}

pub fn watch() -> ReadSignal<Voices> {
    let (voices, set_voices) = signal(Voices::default());
    let report = Closure::<dyn Fn(bool, bool, bool)>::new(move |english, portuguese, playing| {
        set_voices.set(Voices {
            english,
            portuguese,
            playing,
        });
    });
    watch_speech(report.into_js_value());
    voices
}

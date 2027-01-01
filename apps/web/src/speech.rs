use leptos::prelude::*;
use wasm_bindgen::prelude::*;

#[wasm_bindgen(module = "/src/speech.js")]
extern "C" {
    #[wasm_bindgen(js_name = watchSpeech)]
    fn watch_speech(locale: &str, report: JsValue);
    #[wasm_bindgen(js_name = setLanguage)]
    pub fn set_language(locale: &str);
    pub fn speak(text: &str, from_partner: bool);
    #[wasm_bindgen(js_name = stopReceived)]
    pub fn stop_received();
    pub fn stop();
}

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Audio {
    Unavailable,
    Ready,
    Playing,
}

pub fn watch(locale: &str) -> ReadSignal<Audio> {
    let (audio, set_audio) = signal(Audio::Unavailable);
    let report = Closure::<dyn Fn(bool, bool)>::new(move |available, playing| {
        set_audio.set(if playing {
            Audio::Playing
        } else if available {
            Audio::Ready
        } else {
            Audio::Unavailable
        });
    });
    watch_speech(locale, report.into_js_value());
    audio
}

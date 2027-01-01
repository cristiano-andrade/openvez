use super::speech::{self, Audio};
use leptos::{ev, prelude::*, wasm_bindgen::JsCast};
use openvez_core::{
    MessageId,
    editable::{EditableBoard, Phrase},
};
use openvez_talk::{Catalog, Event, MyTurn, Outcome, Phase, State, personal_id};
use std::sync::Arc;

#[derive(Clone, Copy)]
pub struct Board {
    pub talk: StoredValue<MyTurn>,
    pub state: RwSignal<State>,
    pub personal: Memo<Option<Arc<EditableBoard>>>,
    pub locale: RwSignal<String>,
    pub feedback: RwSignal<String>,
    pub local_id: RwSignal<u32>,
    voices: ReadSignal<speech::Voices>,
    resume_focus: StoredValue<Option<String>>,
}

impl Board {
    pub fn new(talk: MyTurn, saved: ReadSignal<Option<Arc<EditableBoard>>>) -> Self {
        let locale = resolve_locale(&talk, None, window().navigator().language().as_deref());
        let state = RwSignal::new(State::default());
        // Freeze the layout for the turn. When it ends, render the latest save
        // in the same update so focus resolves against the new buttons.
        let personal = Memo::new(move |previous| {
            if state.with(|s| s == &State::default()) {
                saved.get()
            } else {
                previous.cloned().flatten()
            }
        });
        let board = Self {
            local_id: RwSignal::new(0),
            voices: speech::watch(),
            locale: RwSignal::new(locale.to_owned()),
            talk: StoredValue::new(talk),
            state,
            personal,
            feedback: RwSignal::new(String::new()),
            resume_focus: StoredValue::new(None),
        };
        Effect::new(move |_| {
            let root = document().document_element().unwrap();
            let _ = root.set_attribute("lang", &board.locale.get());
            document().set_title(&format!("{} · OpenVez Talk", board.ui("title")));
        });
        // A page restored from browser history must not expose the last turn.
        let exit = window_event_listener_untyped("pagehide", move |_| {
            speech::stop();
            board.resume_focus.set_value(None);
            board.feedback.set(String::new());
            board.state.set(State::default());
        });
        on_cleanup(move || exit.remove());
        board
    }

    pub fn set_language(self, language: Option<&str>) {
        self.talk.with_value(|talk| {
            let browser = window().navigator().language();
            let locale = resolve_locale(talk, language, browser.as_deref());
            if locale != self.locale.get_untracked() {
                speech::stop();
                speech::refresh();
                self.locale.set(locale.to_owned());
                self.feedback.set(self.summary());
            }
        });
    }

    fn translate(self, read: impl FnOnce(&Catalog) -> String) -> String {
        self.talk
            .with_value(|talk| self.locale.with(|locale| read(talk.catalog(Some(locale)))))
    }

    pub fn ui(self, key: &str) -> String {
        self.translate(|catalog| catalog.ui(key).expect("validated control").to_owned())
    }

    fn personal_phrase(self, id: &MessageId) -> Option<Phrase> {
        let key = personal_id(id)?;
        self.personal
            .with(|board| board.as_ref()?.phrase(key, &self.locale.get()).cloned())
    }

    pub fn label(self, id: &MessageId) -> String {
        if personal_id(id).is_some() {
            return self
                .personal_phrase(id)
                .map(|p| p.label)
                .unwrap_or_default();
        }
        self.translate(|catalog| catalog.message(id).expect("validated choice").label.clone())
    }

    pub fn language(self, id: &MessageId) -> String {
        self.personal_phrase(id)
            .map(|p| p.locale)
            .unwrap_or_else(|| self.locale.get())
    }

    pub fn sentence_language(self) -> String {
        let state = self.state.get();
        match selected(&state) {
            Some(id) if !state.is_paused() => self.language(id),
            _ => self.locale.get(),
        }
    }

    pub fn audio_for(self, locale: &str) -> Audio {
        self.voices.get().status(locale)
    }

    pub fn audio(self) -> Audio {
        self.audio_for(&self.sentence_language())
    }

    pub fn partner_audio(self) -> Audio {
        self.audio_for(&self.locale.get())
    }

    pub fn sentence(self) -> String {
        let state = self.state.get();
        let id = if state.is_paused() {
            MessageId::new("more_time").unwrap()
        } else if let Some(id) = selected(&state) {
            id.clone()
        } else {
            return String::new();
        };
        if let Some(phrase) = self.personal_phrase(&id) {
            return phrase.text;
        }
        self.translate_id(id.as_str())
    }

    pub fn translate_id(self, key: &str) -> String {
        let Ok(id) = MessageId::new(key) else {
            return String::new();
        };
        self.translate(|catalog| {
            catalog
                .message(&id)
                .map(|m| m.text.clone())
                .unwrap_or_default()
        })
    }

    pub fn pressed(self, id: &MessageId) -> bool {
        self.state.with(|state| {
            (id.as_str() == "more_time" && state.is_paused()) || selected(state) == Some(id)
        })
    }

    // Track the last board position even when assistive technology activates
    // More time without focusing it. Resume may remount the original button.
    pub fn remember_focus(self, event: ev::FocusEvent) {
        let id = event_target::<web_sys::HtmlElement>(&event).id();
        if !id.is_empty()
            && id != "choice-more_time"
            && !self.state.with_untracked(State::is_paused)
        {
            self.resume_focus.set_value(Some(id));
        }
    }

    fn summary(self) -> String {
        untrack(|| {
            let state = self.state.get();
            if state.is_paused() {
                return self.sentence();
            }
            match state.phase() {
                Phase::Choosing => self.ui("choose"),
                Phase::Reviewing(_) => format!("{} {}", self.ui("review"), self.sentence()),
                Phase::Showing(_) => format!("{} — {}", self.ui("showing"), self.sentence()),
            }
        })
    }

    pub fn dispatch(self, event: Event) {
        let state = self.state.get_untracked();
        let choice = || {
            selected(&state)
                .map(|id| format!("choice-{}", id.as_str()))
                .unwrap_or_else(|| "choice-more_time".to_owned())
        };
        let target = match event {
            Event::Correct | Event::Reset => choice(),
            Event::Resume => self.resume_focus.get_value().unwrap_or_else(choice),
            _ => "turn".to_owned(),
        };
        let cleared = matches!(event, Event::Correct | Event::Reset);
        let confirming = matches!(event, Event::Confirm);
        let next = self.talk.with_value(|talk| {
            self.personal
                .with_untracked(|board| talk.transition_local(state, event, board.as_deref()))
        });
        if let Outcome::RequestLocalSpeech(_) = next.outcome {
            untrack(|| speech::speak(&self.sentence(), false, &self.sentence_language()));
            return;
        }
        if self.state.with_untracked(|current| *current == next.state) {
            return;
        }
        speech::stop();
        self.feedback.set(String::new());
        if confirming {
            self.local_id.update(|id| *id += 1);
        }
        self.state.set(next.state);
        // Let Leptos mount the controls before the next key event. A focused
        // heading reads its own name, so only announce returns to a control.
        queue_microtask(move || {
            // Send can disappear and Play can become disabled during a pause.
            let on_heading = if focus(&target) {
                target == "turn"
            } else if cleared {
                focus("choice-no");
                false
            } else {
                focus("turn")
            };
            if !on_heading {
                let message = if cleared {
                    untrack(|| self.ui("cleared"))
                } else {
                    self.summary()
                };
                self.feedback.set(message);
            }
        });
    }
}

pub fn focus(id: &str) -> bool {
    let doc = document();
    let Some(element) = doc.get_element_by_id(id) else {
        return false;
    };
    if let Some(control) = element.dyn_ref::<web_sys::HtmlElement>() {
        let _ = control.focus();
    }
    // Calling focus() on a disabled button can succeed without moving focus.
    doc.active_element().as_ref() == Some(&element)
}

fn selected(state: &State) -> Option<&MessageId> {
    match state.phase() {
        Phase::Choosing => None,
        Phase::Reviewing(id) | Phase::Showing(id) => Some(id),
    }
}

fn resolve_locale<'a>(talk: &'a MyTurn, explicit: Option<&str>, browser: Option<&str>) -> &'a str {
    let board = talk.board();
    let supported = board.locales();
    fn primary(tag: &str) -> &str {
        tag.split_once('-').map_or(tag, |(language, _)| language)
    }
    explicit
        .and_then(|tag| supported.iter().find(|it| it.eq_ignore_ascii_case(tag)))
        .or_else(|| {
            let language = primary(browser?);
            supported
                .iter()
                .find(|it| primary(it).eq_ignore_ascii_case(language))
        })
        .map_or(board.default_locale(), String::as_str)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn language_precedence() {
        let talk = MyTurn::load().unwrap();
        for (explicit, browser, expected) in [
            (Some("pt-BR"), Some("en-US"), "pt-BR"),
            (Some("EN"), Some("pt-BR"), "en"),
            (Some("de"), Some("en-GB"), "en"),
            (None, Some("pt-PT"), "pt-BR"),
            (None, Some("fr"), talk.board().default_locale()),
            (None, None, talk.board().default_locale()),
        ] {
            assert_eq!(resolve_locale(&talk, explicit, browser), expected);
        }
    }
}

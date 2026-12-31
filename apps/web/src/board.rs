use leptos::{prelude::*, wasm_bindgen::JsCast};
use openvez_core::MessageId;
use openvez_talk::{Catalog, Event, MyTurn, Phase, State};

#[derive(Clone, Copy)]
pub struct Board {
    pub talk: StoredValue<MyTurn>,
    pub state: RwSignal<State>,
    pub locale: RwSignal<String>,
}

impl Board {
    pub fn new(talk: MyTurn) -> Self {
        let locale = resolve_locale(&talk, None, window().navigator().language().as_deref());
        let board = Self {
            locale: RwSignal::new(locale.to_owned()),
            talk: StoredValue::new(talk),
            state: RwSignal::new(State::default()),
        };
        Effect::new(move |_| {
            let root = document().document_element().unwrap();
            let _ = root.set_attribute("lang", &board.locale.get());
            document().set_title(&format!("{} · OpenVez Talk", board.ui("title")));
        });
        // A page restored from browser history must not expose the last turn.
        let exit = window_event_listener_untyped("pagehide", move |_| {
            board.state.set(State::default());
        });
        on_cleanup(move || exit.remove());
        board
    }

    pub fn set_language(self, language: &str) {
        self.talk.with_value(|talk| {
            let browser = window().navigator().language();
            let locale = resolve_locale(talk, Some(language), browser.as_deref());
            self.locale.set(locale.to_owned());
        });
    }

    fn translate(self, read: impl FnOnce(&Catalog) -> String) -> String {
        self.talk
            .with_value(|talk| self.locale.with(|locale| read(talk.catalog(Some(locale)))))
    }

    pub fn ui(self, key: &str) -> String {
        self.translate(|catalog| catalog.ui(key).expect("validated control").to_owned())
    }

    pub fn label(self, id: &MessageId) -> String {
        self.translate(|catalog| catalog.message(id).expect("validated choice").label.clone())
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
        self.translate(|catalog| catalog.message(&id).expect("validated choice").text.clone())
    }

    pub fn pressed(self, id: &MessageId) -> bool {
        self.state.with(|state| {
            (id.as_str() == "more_time" && state.is_paused()) || selected(state) == Some(id)
        })
    }

    pub fn dispatch(self, event: Event) {
        let state = self.state.get_untracked();
        let target = match event {
            Event::Correct | Event::Reset | Event::Resume => selected(&state)
                .map(|id| format!("choice-{}", id.as_str()))
                .unwrap_or_else(|| "choice-more_time".to_owned()),
            _ => "turn".to_owned(),
        };
        let next = self.talk.with_value(|talk| talk.transition(state, event));
        self.state.set(next.state);
        // Wait for Leptos to mount the message before moving keyboard focus.
        request_animation_frame(move || {
            if let Some(element) = document().get_element_by_id(&target)
                && let Some(control) = element.dyn_ref::<web_sys::HtmlElement>()
            {
                let _ = control.focus();
            }
        });
    }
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

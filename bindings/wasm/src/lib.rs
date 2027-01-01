//! Browser bindings for a local Talk session. Only Talk and TalkSession own Wasm handles.

use openvez_core::MessageId;
use openvez_talk::{Event, MyTurn, Outcome, Phase, Session, TransitionError};
use serde::{Deserialize, Serialize};
use tsify::{Ts, Tsify};
use wasm_bindgen::prelude::*;

#[derive(Serialize, Tsify)]
#[serde(tag = "code", rename_all = "snake_case")]
pub enum TalkError {
    InvalidContent,
    InvalidAction,
    InvalidId,
    UnknownMessage,
    InvalidTransition,
    ConversionFailed,
}

impl From<TalkError> for JsValue {
    fn from(error: TalkError) -> Self {
        // Throw a plain object. Never include the input or a deserializer diagnostic.
        match error.into_js() {
            Ok(value) => value.into(),
            Err(_) => JsError::new("conversion_failed").into(),
        }
    }
}

#[derive(Serialize, Tsify)]
pub struct Choice {
    id: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    icon: Option<String>,
    label: String,
    text: String,
}

#[derive(Serialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct Board {
    id: String,
    locale: String,
    cards: Vec<Choice>,
    quick_replies: Vec<Choice>,
}

#[wasm_bindgen]
pub struct Talk(MyTurn);

#[wasm_bindgen]
impl Talk {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Result<Talk, TalkError> {
        MyTurn::load()
            .map(Talk)
            .map_err(|_| TalkError::InvalidContent)
    }

    pub fn board(&self, locale: Option<String>) -> Result<Ts<Board>, TalkError> {
        let board = self.0.board();
        let catalog = self.0.catalog(locale.as_deref());
        let choice = |id: &MessageId, icon: Option<&str>| {
            let message = catalog.message(id).ok_or(TalkError::InvalidContent)?;
            Ok(Choice {
                id: id.as_str().to_owned(),
                icon: icon.map(str::to_owned),
                label: message.label.clone(),
                text: message.text.clone(),
            })
        };
        Board {
            id: board.id().to_owned(),
            locale: catalog.locale().to_owned(),
            cards: board
                .cards()
                .iter()
                .map(|card| choice(card.id(), Some(card.icon())))
                .collect::<Result<_, TalkError>>()?,
            quick_replies: board
                .quick_replies()
                .iter()
                .map(|id| choice(id, None))
                .collect::<Result<_, TalkError>>()?,
        }
        .into_ts()
        .map_err(|_| TalkError::ConversionFailed)
    }

    #[wasm_bindgen(js_name = startSession)]
    pub fn start_session(&self) -> TalkSession {
        TalkSession(self.0.start_session())
    }
}

#[derive(Deserialize, Tsify)]
#[serde(tag = "event", rename_all = "snake_case", deny_unknown_fields)]
pub enum Action {
    Select { id: String },
    Confirm {},
    Correct {},
    Resume {},
    Play {},
    Reset {},
}

impl TryFrom<Action> for Event {
    type Error = TalkError;

    fn try_from(action: Action) -> Result<Self, TalkError> {
        Ok(match action {
            Action::Select { id } => {
                Self::Select(MessageId::new(&id).map_err(|_| TalkError::InvalidId)?)
            }
            Action::Confirm {} => Self::Confirm,
            Action::Correct {} => Self::Correct,
            Action::Resume {} => Self::Resume,
            Action::Play {} => Self::Play,
            Action::Reset {} => Self::Reset,
        })
    }
}

#[derive(Serialize, Tsify)]
#[serde(tag = "phase", rename_all = "snake_case")]
pub enum State {
    Choosing { paused: bool },
    Reviewing { id: String, paused: bool },
    Showing { id: String, paused: bool },
}

impl From<&openvez_talk::State> for State {
    fn from(state: &openvez_talk::State) -> Self {
        let paused = state.is_paused();
        match state.phase() {
            Phase::Choosing => Self::Choosing { paused },
            Phase::Reviewing(id) => Self::Reviewing {
                id: id.as_str().to_owned(),
                paused,
            },
            Phase::Showing(id) => Self::Showing {
                id: id.as_str().to_owned(),
                paused,
            },
        }
    }
}

#[derive(Serialize, Tsify)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum Effect {
    RequestLocalSpeech { id: String },
}

#[derive(Serialize, Tsify)]
pub struct Update {
    state: State,
    #[serde(skip_serializing_if = "Option::is_none")]
    effect: Option<Effect>,
}

#[wasm_bindgen]
pub struct TalkSession(Session);

#[wasm_bindgen]
impl TalkSession {
    /// Read a snapshot without replaying a speech request.
    pub fn state(&self) -> Result<Ts<State>, TalkError> {
        State::from(self.0.state())
            .into_ts()
            .map_err(|_| TalkError::ConversionFailed)
    }

    /// Handle an effect once in the host. A rejected action throws a TalkError.
    pub fn dispatch(&mut self, action: Ts<Action>) -> Result<Ts<Update>, TalkError> {
        let action = action.to_rust().map_err(|_| TalkError::InvalidAction)?;
        let effect = match self.0.dispatch(action.try_into()?) {
            Outcome::Silent => None,
            Outcome::RequestLocalSpeech(id) => Some(Effect::RequestLocalSpeech {
                id: id.as_str().to_owned(),
            }),
            Outcome::Rejected(TransitionError::UnknownMessage) => {
                return Err(TalkError::UnknownMessage);
            }
            Outcome::Rejected(TransitionError::InvalidTransition) => {
                return Err(TalkError::InvalidTransition);
            }
        };
        Update {
            state: self.0.state().into(),
            effect,
        }
        .into_ts()
        .map_err(|_| TalkError::ConversionFailed)
    }
}

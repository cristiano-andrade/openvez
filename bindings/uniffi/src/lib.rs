//! Owned values and session handles for local Talk clients.

use openvez_core::MessageId;
use openvez_talk::{Event, MyTurn, Outcome, Session, TransitionError};
use std::sync::{Arc, Mutex};

uniffi::setup_scaffolding!();

#[cfg(test)]
mod tests;

#[derive(Debug, thiserror::Error, uniffi::Error)]
pub enum TalkError {
    #[error("invalid_content")]
    InvalidContent,
    #[error("invalid_id")]
    InvalidId,
    #[error("unknown_message")]
    UnknownMessage,
    #[error("invalid_transition")]
    InvalidTransition,
    #[error("session_unavailable")]
    SessionUnavailable,
}

#[derive(uniffi::Record)]
pub struct Choice {
    pub id: String,
    pub icon: Option<String>,
    pub label: String,
    pub text: String,
}

#[derive(uniffi::Record)]
pub struct Board {
    pub id: String,
    pub locale: String,
    pub cards: Vec<Choice>,
    pub quick_replies: Vec<Choice>,
}

#[derive(uniffi::Object)]
pub struct Talk(MyTurn);

#[uniffi::export]
impl Talk {
    #[uniffi::constructor]
    pub fn new() -> Result<Arc<Self>, TalkError> {
        let talk = MyTurn::load().map_err(|_| TalkError::InvalidContent)?;
        Ok(Arc::new(Self(talk)))
    }

    pub fn board(&self, locale: Option<String>) -> Result<Board, TalkError> {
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
        Ok(Board {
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
        })
    }

    pub fn start_session(&self) -> Arc<TalkSession> {
        Arc::new(TalkSession(Mutex::new(self.0.start_session())))
    }
}

#[derive(uniffi::Enum)]
pub enum Action {
    Select { id: String },
    Confirm,
    Correct,
    Resume,
    Play,
    Reset,
}

impl TryFrom<Action> for Event {
    type Error = TalkError;

    fn try_from(action: Action) -> Result<Self, TalkError> {
        Ok(match action {
            Action::Select { id } => {
                Self::Select(MessageId::new(&id).map_err(|_| TalkError::InvalidId)?)
            }
            Action::Confirm => Self::Confirm,
            Action::Correct => Self::Correct,
            Action::Resume => Self::Resume,
            Action::Play => Self::Play,
            Action::Reset => Self::Reset,
        })
    }
}

#[derive(uniffi::Enum)]
pub enum Phase {
    Choosing,
    Reviewing { id: String },
    Showing { id: String },
}

#[derive(uniffi::Record)]
pub struct State {
    pub phase: Phase,
    pub paused: bool,
}

impl From<&openvez_talk::State> for State {
    fn from(state: &openvez_talk::State) -> Self {
        use openvez_talk::Phase as RustPhase;
        let phase = match state.phase() {
            RustPhase::Choosing => Phase::Choosing,
            RustPhase::Reviewing(id) => Phase::Reviewing {
                id: id.as_str().to_owned(),
            },
            RustPhase::Showing(id) => Phase::Showing {
                id: id.as_str().to_owned(),
            },
        };
        Self {
            phase,
            paused: state.is_paused(),
        }
    }
}

#[derive(uniffi::Record)]
pub struct Update {
    pub state: State,
    /// Handle this request once with a local voice. Reading state never replays it.
    pub local_speech_id: Option<String>,
}

#[derive(uniffi::Object)]
pub struct TalkSession(Mutex<Session>);

#[uniffi::export]
impl TalkSession {
    pub fn state(&self) -> Result<State, TalkError> {
        let session = self.0.lock().map_err(|_| TalkError::SessionUnavailable)?;
        Ok(session.state().into())
    }

    pub fn dispatch(&self, action: Action) -> Result<Update, TalkError> {
        let event = action.try_into()?;
        // Keep the outcome and its snapshot together if callers share a handle.
        let mut session = self.0.lock().map_err(|_| TalkError::SessionUnavailable)?;
        let local_speech_id = match session.dispatch(event) {
            Outcome::Silent => None,
            Outcome::RequestLocalSpeech(id) => Some(id.as_str().to_owned()),
            Outcome::Rejected(TransitionError::UnknownMessage) => {
                return Err(TalkError::UnknownMessage);
            }
            Outcome::Rejected(TransitionError::InvalidTransition) => {
                return Err(TalkError::InvalidTransition);
            }
        };
        Ok(Update {
            state: session.state().into(),
            local_speech_id,
        })
    }
}

use crate::MyTurn;
use openvez_core::MessageId;
use std::fmt;

/// The active phase, or the phase to restore when the person resumes.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub enum Phase {
    #[default]
    Choosing,
    Reviewing(MessageId),
    Showing(MessageId),
}

/// A fresh turn starts in [`Phase::Choosing`]. Only [`MyTurn::transition`]
/// can change the phase or confirm a message.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct State {
    phase: Phase,
    paused: bool,
}

impl State {
    pub fn phase(&self) -> &Phase {
        &self.phase
    }

    pub fn is_paused(&self) -> bool {
        self.paused
    }
}

/// Yes and No are selections. Confirm and Correct act on the current choice.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Event {
    Select(MessageId),
    Confirm,
    Correct,
    Resume,
    Play,
    Reset,
}

/// Only a successful Play event can ask the host to speak.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Outcome {
    Silent,
    RequestLocalSpeech(MessageId),
    Rejected(TransitionError),
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum TransitionError {
    UnknownMessage,
    InvalidTransition,
}

impl TransitionError {
    /// Stable codes for clients. Neither code contains the submitted value.
    pub fn code(self) -> &'static str {
        match self {
            Self::UnknownMessage => "unknown_message",
            Self::InvalidTransition => "invalid_transition",
        }
    }
}

impl fmt::Display for TransitionError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(self.code())
    }
}

impl std::error::Error for TransitionError {}

/// On rejection, `state` is unchanged and there is no speech request.
#[must_use]
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Transition {
    pub state: State,
    pub outcome: Outcome,
}

impl MyTurn {
    /// Applies one event without reading a clock, playing audio or saving the turn.
    ///
    /// ```
    /// use openvez_talk::{Event, MyTurn, Outcome, State};
    ///
    /// let talk = MyTurn::load()?;
    /// let id = talk.board().cards()[0].id().clone();
    /// let review = talk.transition(State::default(), Event::Select(id.clone()));
    /// let confirmed = talk.transition(review.state, Event::Confirm);
    /// assert_eq!(confirmed.outcome, Outcome::Silent);
    /// let play = talk.transition(confirmed.state, Event::Play);
    /// assert_eq!(play.outcome, Outcome::RequestLocalSpeech(id));
    /// # Ok::<(), openvez_talk::ContentError>(())
    /// ```
    pub fn transition(&self, mut state: State, event: Event) -> Transition {
        let mut outcome = Outcome::Silent;
        match (event, state.paused, &state.phase) {
            (Event::Select(id), ..) if !self.has_message(&id) => {
                outcome = Outcome::Rejected(TransitionError::UnknownMessage);
            }
            // Repeated requests keep the same phase and never stack pauses.
            (Event::Select(id), ..) if id.as_str() == "more_time" => state.paused = true,
            (Event::Select(id), ..) => {
                state.phase = Phase::Reviewing(id);
                state.paused = false;
            }
            (Event::Resume, true, _) => state.paused = false,
            (Event::Confirm, false, Phase::Reviewing(id)) => {
                state.phase = Phase::Showing(id.clone());
            }
            (Event::Play, false, Phase::Showing(id)) => {
                outcome = Outcome::RequestLocalSpeech(id.clone());
            }
            (Event::Correct, false, Phase::Reviewing(_) | Phase::Showing(_))
            | (Event::Reset, ..) => state = State::default(),
            _ => outcome = Outcome::Rejected(TransitionError::InvalidTransition),
        }
        Transition { state, outcome }
    }

    fn has_message(&self, id: &MessageId) -> bool {
        self.board().cards().iter().any(|card| card.id() == id)
            || self.board().quick_replies().contains(id)
    }
}

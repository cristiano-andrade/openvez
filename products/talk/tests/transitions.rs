use openvez_core::MessageId;
use openvez_talk::TransitionError::{InvalidTransition, UnknownMessage};
use openvez_talk::{Event, MyTurn, Outcome, Phase, State, TransitionError};
use serde::Deserialize;

const TRACES: &str = include_str!("../../../docs/architecture/examples/transitions.json");

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Traces {
    schema_version: u64,
    board: String,
    initial: String,
    cases: Vec<Case>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Case {
    name: String,
    steps: Vec<Step>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Step {
    event: String,
    id: Option<String>,
    state: String,
    effect: Option<String>,
    error: Option<String>,
}

fn id(key: &str) -> MessageId {
    MessageId::new(key).unwrap()
}

fn select(key: &str) -> Event {
    Event::Select(id(key))
}

impl Step {
    fn event(&self) -> Event {
        match (self.event.as_str(), self.id.as_deref()) {
            ("select", Some(key)) => select(key),
            ("confirm", None) => Event::Confirm,
            ("correct", None) => Event::Correct,
            ("play", None) => Event::Play,
            ("resume", None) => Event::Resume,
            ("reset", None) => Event::Reset,
            _ => panic!("invalid fixture event"),
        }
    }
}

// Keep the trace notation confined to synthetic test data.
fn describe(state: &State) -> String {
    let prefix = if state.is_paused() { "paused:" } else { "" };
    match state.phase() {
        Phase::Choosing => format!("{prefix}choosing"),
        Phase::Reviewing(id) => format!("{prefix}reviewing:{}", id.as_str()),
        Phase::Showing(id) => format!("{prefix}showing:{}", id.as_str()),
    }
}

#[test]
fn replay_every_step_in_the_canonical_conversations() {
    let talk = MyTurn::load().unwrap();
    let traces: Traces = serde_json::from_str(TRACES).unwrap();
    assert_eq!(traces.schema_version, talk.board().schema_version());
    assert_eq!(traces.board, talk.board().id());
    assert_eq!(traces.initial, describe(&State::default()));
    assert!(!traces.cases.is_empty());

    for case in traces.cases {
        let mut session = talk.start_session();
        let mut state = State::default();
        assert!(!case.steps.is_empty());
        for (index, step) in case.steps.iter().enumerate() {
            let result = talk.transition(state, step.event());
            let at = format!("{} step {}", case.name, index + 1);
            assert_eq!(session.dispatch(step.event()), result.outcome, "{at}");
            assert_eq!(session.state(), &result.state, "{at}");
            assert_eq!(describe(&result.state), step.state, "{at}: state");
            let (effect, error) = match result.outcome {
                Outcome::Silent => (None, None),
                Outcome::RequestLocalSpeech(id) => {
                    (Some(format!("request_local_speech:{}", id.as_str())), None)
                }
                Outcome::Rejected(reason) => (None, Some(reason.code())),
            };
            assert_eq!(effect, step.effect, "{at}: effect");
            assert_eq!(error, step.error.as_deref(), "{at}: error");
            state = result.state;
        }
    }
}

#[test]
fn resetting_one_paused_session_leaves_the_other_ready_to_resume() {
    let talk = MyTurn::load().unwrap();
    let mut first = talk.start_session();
    let mut second = talk.start_session();

    assert_eq!(first.dispatch(select("water")), Outcome::Silent);
    assert_eq!(second.dispatch(select("no")), Outcome::Silent);
    assert_eq!(second.dispatch(Event::Confirm), Outcome::Silent);
    for session in [&mut first, &mut second] {
        assert_eq!(session.dispatch(select("more_time")), Outcome::Silent);
        assert!(session.state().is_paused());
    }

    assert_eq!(first.dispatch(Event::Reset), Outcome::Silent);
    assert_eq!(first.state(), &State::default());
    assert!(second.state().is_paused());
    assert_eq!(second.state().phase(), &Phase::Showing(id("no")));
    assert_eq!(second.dispatch(Event::Resume), Outcome::Silent);
    assert_eq!(
        second.dispatch(Event::Play),
        Outcome::RequestLocalSpeech(id("no"))
    );
    assert_eq!(
        first.dispatch(Event::Play),
        Outcome::Rejected(InvalidTransition)
    );
    assert_eq!(first.state(), &State::default());
}

fn silent(talk: &MyTurn, state: State, event: Event) -> State {
    let next = talk.transition(state, event);
    assert_eq!(next.outcome, Outcome::Silent);
    next.state
}

fn reject(talk: &MyTurn, state: &State, event: Event, reason: TransitionError) {
    let next = talk.transition(state.clone(), event);
    assert_eq!(&next.state, state);
    assert_eq!(next.outcome, Outcome::Rejected(reason));
}

#[test]
fn yes_and_no_replace_a_draft_without_confirming_or_correcting() {
    let talk = MyTurn::load().unwrap();
    let draft = silent(&talk, State::default(), select("photos"));
    let yes = silent(&talk, draft, select("yes"));
    assert_eq!(yes.phase(), &Phase::Reviewing(id("yes")));
    let confirmed = silent(&talk, yes, Event::Confirm);
    assert_eq!(confirmed.phase(), &Phase::Showing(id("yes")));
    let no = silent(&talk, confirmed, select("no"));
    assert_eq!(no.phase(), &Phase::Reviewing(id("no")));
    assert_eq!(silent(&talk, no, Event::Correct), State::default());
}

#[test]
fn one_resume_restores_each_phase_after_repeated_pauses() {
    let talk = MyTurn::load().unwrap();
    let draft = silent(&talk, State::default(), select("rest"));
    let confirmed = silent(&talk, draft.clone(), Event::Confirm);
    for original in [State::default(), draft, confirmed] {
        let paused = silent(&talk, original.clone(), select("more_time"));
        assert!(paused.is_paused());
        assert_eq!(paused.phase(), original.phase());
        assert_eq!(silent(&talk, paused.clone(), select("more_time")), paused);
        for event in [Event::Play, Event::Confirm, Event::Correct] {
            reject(&talk, &paused, event, InvalidTransition);
        }
        reject(&talk, &paused, select("unknown"), UnknownMessage);
        assert_eq!(
            silent(&talk, paused.clone(), Event::Reset),
            State::default()
        );
        assert_eq!(silent(&talk, paused, Event::Resume), original);
    }
}

#[test]
fn a_new_choice_replaces_a_paused_draft() {
    let talk = MyTurn::load().unwrap();
    let draft = silent(&talk, State::default(), select("music"));
    let paused = silent(&talk, draft, select("more_time"));
    let replacement = silent(&talk, paused, select("something_else"));
    assert!(!replacement.is_paused());
    assert_eq!(replacement.phase(), &Phase::Reviewing(id("something_else")));
    reject(&talk, &replacement, Event::Resume, InvalidTransition);
}

#[test]
fn speech_is_only_requested_for_explicit_play_after_confirmation() {
    let talk = MyTurn::load().unwrap();
    let start = State::default();
    for event in [Event::Play, Event::Correct, Event::Resume] {
        reject(&talk, &start, event, InvalidTransition);
    }
    let draft = silent(&talk, start, select("water"));
    reject(&talk, &draft, Event::Play, InvalidTransition);
    let confirmed = silent(&talk, draft, Event::Confirm);
    for event in [Event::Confirm, Event::Resume] {
        reject(&talk, &confirmed, event, InvalidTransition);
    }
    reject(&talk, &confirmed, select("unknown"), UnknownMessage);
    let played = talk.transition(confirmed.clone(), Event::Play);
    assert_eq!(played.state, confirmed);
    assert_eq!(played.outcome, Outcome::RequestLocalSpeech(id("water")));
    assert_eq!(silent(&talk, played.state, Event::Reset), State::default());
}

#[test]
fn diagnostics_do_not_echo_choices() {
    let talk = MyTurn::load().unwrap();
    let event = select("private-example");
    let rejected = talk.transition(State::default(), event.clone());
    assert!(!format!("{event:?} {rejected:?}").contains("private-example"));
    let draft = silent(&talk, State::default(), select("photos"));
    let confirmed = silent(&talk, draft, Event::Confirm);
    let played = talk.transition(confirmed, Event::Play);
    assert!(!format!("{played:?}").contains("photos"));
    assert_eq!(InvalidTransition.to_string(), "invalid_transition");
    assert_eq!(UnknownMessage.to_string(), "unknown_message");
}

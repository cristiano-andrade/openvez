"""Exercise the installed Talk package against the shared conversation traces."""

import json
import sys
from pathlib import Path

from openvez_talk import Action, Talk, TalkError

ACTIONS = {
    "confirm": Action.CONFIRM,
    "correct": Action.CORRECT,
    "resume": Action.RESUME,
    "play": Action.PLAY,
    "reset": Action.RESET,
}
ERRORS = {
    TalkError.UnknownMessage: "unknown_message",
    TalkError.InvalidTransition: "invalid_transition",
}


def describe(state):
    prefix = "paused:" if state.paused else ""
    phase = state.phase
    if phase.is_choosing():
        return prefix + "choosing"
    if phase.is_reviewing():
        return prefix + "reviewing:" + phase.id
    if phase.is_showing():
        return prefix + "showing:" + phase.id
    raise ValueError("Unknown phase")


def replay(session, step):
    event = step["event"]
    if event == "select":
        action = Action.SELECT(id=step["id"])
    else:
        assert "id" not in step
        action = ACTIONS[event]()

    previous = session.state()
    try:
        update = session.dispatch(action)
    except (TalkError.UnknownMessage, TalkError.InvalidTransition) as error:
        assert step.get("error") == ERRORS[type(error)]
        assert session.state() == previous and "effect" not in step
    else:
        assert "error" not in step and session.state() == update.state
        speech = update.local_speech_id
        effect = None if speech is None else "request_local_speech:" + speech
        assert effect == step.get("effect")
    assert describe(session.state()) == step["state"], "Unexpected state"


def check_isolation(talk):
    first = talk.start_session()
    first.dispatch(Action.SELECT(id="no"))
    paused = first.dispatch(Action.SELECT(id="more_time")).state
    other = talk.start_session()
    assert other.state().phase.is_choosing()
    other.dispatch(Action.SELECT(id="water"))
    other.dispatch(Action.RESET())
    for key in ("", " água", "water\u2003"):
        try:
            first.dispatch(Action.SELECT(id=key))
        except TalkError.InvalidId:
            assert first.state() == paused
        else:
            raise AssertionError("Invalid ID accepted")
    assert describe(first.dispatch(Action.RESUME()).state) == "reviewing:no"


def main(path):
    traces = json.loads(Path(path).read_text(encoding="utf-8"))
    talk = Talk()
    pt, en = talk.board(None), talk.board("en")
    assert pt.id == en.id == traces["board"]
    assert pt.locale == "pt-BR" and en.locale == "en"
    assert [c.id for c in pt.cards] == [c.id for c in en.cards]
    assert next(c for c in pt.cards if c.id == "water").text == "Quero beber água."
    assert next(c for c in en.cards if c.id == "water").text == "I want to drink water."
    assert next(c for c in pt.quick_replies if c.id == "no").label == "Não"

    count = 0
    for case in traces["cases"]:
        session = talk.start_session()
        assert describe(session.state()) == traces["initial"]
        assert case["steps"]
        for step in case["steps"]:
            replay(session, step)
            count += 1
    assert count > 0
    check_isolation(talk)
    print(f"Python passed {len(traces['cases'])} conversations, {count} steps and session checks.")


if __name__ == "__main__":
    main(sys.argv[1])

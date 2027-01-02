"""Offline consistency checks for these example files only (standard library)."""

import json
from pathlib import Path

HERE = Path(__file__).resolve().parent


def check(valid, reason):
    if not valid:
        raise ValueError(reason)


def unique_fields(pairs):
    fields = dict(pairs)
    check(len(fields) == len(pairs), "duplicate JSON field")
    return fields


def read(name):
    return json.loads((HERE / name).read_text(encoding="utf-8"), object_pairs_hook=unique_fields)


board = read("board.json")
vectors = read("transitions.json")
check(board["schema_version"] == vectors["schema_version"] == 1, "version mismatch")
check(board["id"] == vectors["board"] == "my_turn", "board mismatch")
check(board["locales"] == ["pt-BR", "en"], "expected both example locales")
check(board["default_locale"] in board["locales"], "missing default locale")
cards = {item["id"] for item in board["cards"]}
check(len(cards) == len(board["cards"]) == 6, "expected six distinct cards")
check(board["quick_replies"] == ["yes", "no", "something_else", "more_time"], "quick replies")
messages = cards | set(board["quick_replies"])
ui_keys = None
for locale in board["locales"]:
    catalog = read(locale + ".json")
    check(catalog["locale"] == locale, f"{locale}: locale mismatch")
    check(catalog["messages"].keys() == messages, f"{locale}: message keys")
    if ui_keys is None:
        ui_keys = catalog["ui"].keys()
    check(catalog["ui"].keys() == ui_keys, f"{locale}: UI keys")
    for key, value in catalog["messages"].items():
        check(set(value) == {"label", "text"}, f"{locale}: {key} fields")
        check(all(x.strip() for x in value.values()), f"{locale}: empty message")
    check(all(x.strip() for x in catalog["ui"].values()), f"{locale}: empty UI text")

states = {"choosing"} | {
    f"{phase}:{key}" for phase in ("reviewing", "showing") for key in messages - {"more_time"}
}
states |= {"paused:" + state for state in states}
for case in vectors["cases"]:
    check(case["steps"], case["name"])
    for step in case["steps"]:
        check(step["state"] in states, case["name"])
        if step["event"] == "select":
            known = step["id"] in messages
            check(known != (step.get("error") == "unknown_message"), case["name"])
        if "effect" in step:
            check(
                step["effect"] in {"request_local_speech:" + key for key in messages}, case["name"]
            )

print(
    f"OK: {len(cards)} cards, {len(messages)} messages, 2 locales, {len(vectors['cases'])} traces"
)

# ADR 0003 permits only a permutation of the bundled card/icon pairs.
shared = read("shared-board.json")
fixed = {"schema_version", "id", "default_locale", "locales", "quick_replies"}
check(
    isinstance(shared, dict) and set(shared) == fixed | {"cards"}, "unexpected shared board fields"
)
check(type(shared["schema_version"]) is int, "shared board version must be an integer")
check(all(shared[key] == board[key] for key in fixed), "only card order can change")
check(isinstance(shared["cards"], list), "expected a list of shared cards")
check(
    all(isinstance(card, dict) and set(card) == {"id", "icon"} for card in shared["cards"]),
    "unexpected shared card fields",
)
check(
    len(shared["cards"]) == len(cards) and all(card in shared["cards"] for card in board["cards"]),
    "shared cards must match the bundled pairs exactly",
)

logs = read("sharing-logs.json")
expected = [
    {"operation": op, "result": result} for op in ("read", "replace") for result in ("ok", "denied")
]
expected.extend({"operation": "replace", "result": result} for result in ("conflict", "invalid"))
check(
    isinstance(logs, list)
    and len(logs) == len(expected)
    and all(entry in logs for entry in expected),
    "log examples must cover only the allowed operation and result pairs",
)
print(f"OK: shared layout and {len(logs)} operational log examples")

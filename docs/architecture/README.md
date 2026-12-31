# OpenVez Talk architecture

The [Rust workspace](../../Cargo.toml) shares board data across clients. The [portal demo](../portal.md) runs separately in JavaScript.

## Components

| Component | Responsibility |
| --- | --- |
| [`openvez-core`](../../crates/openvez-core/src/lib.rs) | Validate IDs and board definitions. Return typed errors without the input. |
| [`openvez-talk`](../../products/talk/src/lib.rs) | Load My Turn, map icon keys and look up messages and controls by language. |
| `apps/web` (planned) | Render with Leptos and WebAssembly. Handle focus, language, storage and local speech. Build with Trunk. |

Keep core and Talk independent of the browser, clocks, network and storage. See [why we share Rust code](decisions/0001-rust-workspace.md) and [what stays on the device](decisions/0002-local-first.md).

## Board format

[`Board::from_json`](../../crates/openvez-core/src/board.rs) reads [schema version 1](examples/board.json). Serialize a validated board with `serde_json::to_string(&board)`. List order is preserved.

- Use the fields in the example exactly once. Board and message IDs cannot be blank or have surrounding whitespace.
- Use distinct BCP 47 language tags. Case alone does not distinguish tags. The default must match one entry exactly for catalog lookup.
- Use ASCII letters, digits, underscores or hyphens for icon keys. Talk maps each key to an `Icon` for the host to draw.
- Keep message IDs unique within each list. A card and a quick reply may share an ID.

A `BoardError` gives the reason and a zero-based location such as `cards[1].icon`. It never includes the input. See the [round-trip and error tests](../../crates/openvez-core/tests/board.rs).

## My Turn

[`MyTurn::load()`](../../products/talk/src/lib.rs) checks the bundled [board](examples/board.json), [Brazilian Portuguese](examples/pt-BR.json) and [English](examples/en.json) catalogs together. Edit those files to change the content. Run [the content tests](../../products/talk/src/tests.rs) with `cargo test -p openvez-talk --locked`.

The six cards and four quick replies share eight messages. `something_else` and `more_time` appear in both lists. Use `catalog.message(id)` for the short `label` and full `text`, and `catalog.ui(key)` for controls.

## Session contract

Give each choice one focus stop. Keep the bundled board available if a replacement fails validation. Prefer the person's explicit language, then a supported browser language. `talk.catalog(None)` uses the board default (`pt-BR`). A language change keeps the selected ID, updates the document language and stops audio.

| Action | Result |
| --- | --- |
| Choose a message | Preview its sentence in `reviewing`. A new choice replaces the previous one. |
| Confirm | Display the message in `showing`. Keep correction available. |
| Correct or reset | Clear the selection, return to `choosing` and restore focus to the original card when possible. **No** is a message. **That’s not it** corrects a choice. |
| Ask for more time | Enter `paused` without a timer. Preserve the previous state and focus. Repeating the request never nests pauses. Resume restores that state. A different choice starts a new preview. |
| Play | Request speech once for a confirmed message. Use a matching voice only when the browser identifies it as local. Keep text visible on failure. |
| Unknown ID or invalid event | Return a stable error. Keep the state and request no speech. |

Stop playback on **Stop**, any state change or a hidden page. Keep choices in memory only. Clear the session on exit and when restoring a page from browser history. Exclude choices from URLs, logs, analytics, crash reports and sync.

## Offline use

- Cache one complete release at a time. Announce offline readiness once the service worker controls the page and has cached every required asset.
- Keep the previous release available to active sessions and on failed updates. An interrupted first visit or storage eviction may require another connected visit.
- Store only language, text size, contrast and motion preferences in IndexedDB. Allow reset and fall back to memory when storage fails.
- Show readable HTML if WebAssembly fails to load. The board needs no account or [optional server](sdks.md).

## Evidence for the first release

Run `python3 docs/architecture/examples/validate.py` to check the example data. The four [conversation traces](examples/transitions.json) specify expected states, errors and effects for future native and WebAssembly tests. Each case starts fresh. An omitted effect means silence.

Test both languages with keyboard and screen reader navigation, enlarged text, high contrast, reduced motion and audio off. Reload offline after a successful visit. Repeat with a failed cache update, blocked storage and no local voice. Inspect storage and network traffic for message data.

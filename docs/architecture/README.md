# OpenVez Talk architecture

The [Rust workspace](../../Cargo.toml) shares board data across clients. The [portal demo](../portal.md) runs separately in JavaScript.

## Components

| Component | Responsibility |
| --- | --- |
| [`openvez-core`](../../crates/openvez-core/src/lib.rs) | Validate IDs and board definitions. Enforce roles and track consent and receipts in a paired session. |
| [`openvez-talk`](../../products/talk/src/lib.rs) | Load My Turn, resolve icons and translations, and apply conversation events. |
| [`openvez-web`](../../apps/web/README.md) | Render the Talk state with Leptos and WebAssembly. Handle language and focus in the browser. Build with Trunk. |
| [`openvez-session-host`](../../apps/session-host/README.md) | Serve two clients and relay authorized events in memory. [Add a product](../../apps/session-host/README.md#add-a-product) with its own permissions. |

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

Start with `State::default()`. Pass the current state and one event to [`talk.transition(state, event)`](../../products/talk/src/transition.rs). Keep the returned state and handle the outcome once. While `state.is_paused()` is true, `state.phase()` holds the phase to resume.

Give each choice one focus stop. Keep the bundled board available if a replacement fails validation. Prefer the person's explicit language, then a supported browser language. `talk.catalog(None)` uses the board default (`pt-BR`). A language change keeps the selected ID, updates the document language and stops audio.

| Action | Result |
| --- | --- |
| Choose a message | Preview its sentence in `reviewing`. A new choice replaces the previous one. |
| Confirm | Move a preview to `showing`. Keep correction available. |
| Correct | Clear a preview or confirmed message and return to `choosing`. Restore focus to the original card when possible. **No** is a message. **That’s not it** corrects a choice. |
| Reset | Clear the turn from any state, including a pause. Restore focus to the original card when possible. |
| Ask for more time | Pause without a timer. Preserve the previous phase and focus. Repeated requests keep the same pause. Confirm, Correct and Play are unavailable until the person resumes or starts a new choice. |
| Resume | Restore the saved phase and focus. A different choice during a pause starts a new preview instead. |
| Play | Request speech once for a confirmed message outside a pause. Use a matching voice only when the browser identifies it as local. Keep text visible on failure. |
| Unknown ID or invalid event | Return `unknown_message` or `invalid_transition`. Keep the state and request no speech. |

Stop playback on **Stop**, any state change or a hidden page. Keep choices in memory only. Clear the session on exit and when restoring a page from browser history. Exclude choices from URLs, logs, analytics, crash reports and sync.

The [optional two-device exchange](decisions/0002-local-first.md#optional-exchange-with-one-partner) has its own state. Only the speaker can share a confirmed choice or withdraw a sent turn. A partner can reply to that turn. Neither side can change the other’s board.

## Offline use

- The [production build](../../apps/web/build-offline.mjs) lists each static asset and its digest. Announce offline readiness once the [worker](../../apps/web/worker.js) controls the page and verifies the complete release.
- Keep the previous release available to active sessions and on failed updates. An interrupted first visit or storage eviction may require another connected visit.
- On explicit save, the [web adapter](../../apps/web/src/preferences.js) writes one IndexedDB record for language, text size, contrast and reduced motion. Ignore malformed records. Reset removes the record. Storage failures leave the board usable in memory.
- Show readable HTML if WebAssembly fails to load. The board needs no account or [optional server](sdks.md).

## Evidence for the first release

Run `python3 docs/architecture/examples/validate.py` to check the example data. The [transition tests](../../products/talk/tests/transitions.rs) replay the [conversation traces](examples/transitions.json) in [native Rust and WebAssembly](../../CONTRIBUTING.md#test-talk-in-webassembly). Each case starts fresh. An omitted effect means silence.

Test both languages with keyboard and screen reader navigation, enlarged text, high contrast, reduced motion and audio off. Reload offline after a successful visit. Repeat with a failed cache update, blocked storage and no local voice. Inspect storage and network traffic for message data.

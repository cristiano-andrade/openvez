# OpenVez Talk architecture

The [Rust workspace](../../Cargo.toml) shares board data across clients. The [portal demo](../portal.md) runs separately in JavaScript.

## OpenVez Community and Cloud

This decision applies across OpenVez products. Talk and its [local clients](sdks.md) work offline. The self-hosted board API is optional. Managed Cloud services are planned. Contributors can build, test and run the public project without private repository access, Cloud credentials or a subscription.

| Repository                | Scope                                                                                                                                                                               |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `openvez` (public)        | Rust core, product logic, accessible clients, offline operation, local integrations, SDKs, versioned contracts, examples and the optional self-hosted board service.                |
| `openvez-cloud` (private) | Managed hosting, account and organization management, tenant isolation, subscriptions, billing, opt-in board synchronization and backup, AWS deployment and operational monitoring. |

The public code and documentation remain under [Apache 2.0](../../LICENSE). Others may offer commercial services using that code under the license terms. The [brand exclusions](../../README.md#license) still apply. The private implementation and commercial service terms are maintained separately.

### How the repositories work together

Cloud consumes versioned public packages and contracts. Keep private dependencies out of public builds and CI. When a change affects both repositories, document the contract, compatibility rules and synthetic examples here first. Test the private implementation against the same examples. Keep deployment details and production data out of public issues and fixtures.

For example, changing how a board is validated belongs in Core. Enforcing an organization's subscription limit belongs in Cloud. A client adapter handles remote access so neither rule introduces network calls into the Talk session.

### What can leave a device

- **Local use.** Opening a board, choosing a card and requesting speech work offline after setup. An expired subscription or service outage must leave the local board usable.
- **Optional sharing.** A person chooses the destination and reviews each layout change. The [board sharing decision](decisions/0003-board-sharing.md) defines permissions and what can leave the device. Never fall back to Cloud automatically. On a revision conflict, preserve the local copy for comparison.
- **Conversation privacy.** Selecting or confirming a card keeps the choice on the device. In a [paired session](decisions/0002-local-first.md#optional-exchange-with-one-partner), only an explicit send shares the confirmed phrase ID with the partner. Exclude drafts, choices, confirmed messages and audio from synchronization, backups and telemetry.

## Components

| Component                                                   | Responsibility                                                                                                                                      |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`openvez-core`](../../crates/openvez-core/src/lib.rs)      | Validate IDs and board definitions. Enforce roles and track consent and receipts in a paired session.                                               |
| [`openvez-talk`](../../products/talk/src/lib.rs)            | Load My Turn, resolve icons and translations, and apply conversation events.                                                                        |
| [`openvez-web`](../../apps/web/README.md)                   | Render the Talk state with Leptos and WebAssembly. Handle language and focus in the browser. Build with Trunk.                                      |
| [`openvez-session-host`](../../apps/session-host/README.md) | Serve two clients and relay authorized events in memory. [Add a product](../../apps/session-host/README.md#add-a-product) with its own permissions. |
| [`openvez-board-api`](../../apps/board-api/README.md)       | Authorize reads and conditional changes to card order in PostgreSQL.                                                                                |

OpenVez Core is the shared Rust library. Its [illustration](../brand/assets/core.webp) and design tokens are retained for developers. A broader accessible control library is a proposal. For example, keyboard support could let a student turn the pages of a story while reading it aloud to the class.

Keep core and Talk independent of the browser, clocks, network and storage. See [why we share Rust code](decisions/0001-rust-workspace.md) and [what stays on the device](decisions/0002-local-first.md).

## Board format

[`Board::from_json`](../../crates/openvez-core/src/board.rs) reads [schema version 1](examples/board.json). Serialize a validated board with `serde_json::to_string(&board)`. List order is preserved.

- Use the fields in the example exactly once. Board and message IDs cannot be blank or have surrounding whitespace.
- Use distinct BCP 47 language tags. Case alone does not distinguish tags. The default must match one entry exactly for catalog lookup.
- Use ASCII letters, digits, underscores or hyphens for icon keys. Talk maps each key to an `Icon` for the host to draw.
- Keep message IDs unique within each list. A card and a quick reply may share an ID.

A `BoardError` gives the reason and a zero-based location such as `cards[1].icon`. It never includes the input. See the [round-trip and error tests](../../crates/openvez-core/tests/board.rs).

### Personal cards on one device

Read the [local v1 example](examples/editable-board.json) with [`EditableBoard::from_json(json, talk.board())`](../../crates/openvez-core/src/editable.rs). It uses the bundled icons and languages. Quick replies and conversation controls always come from Talk. Keep personal cards out of paired events and the board API.

- Assign each category and card a unique positive 32-bit integer. Keep it when renaming or moving the item. Each card points to a category by ID. Array order determines display order.
- Include the default language on every item. Use `pt-BR` and `en` at most once each. Lookup ignores case and falls back to the document default. Use the returned phrase's language for speech. For example, the second card stays in Portuguese even when English is requested.
- Allow up to 32 categories and 256 cards in 1 MiB of UTF-8 JSON. Labels allow 64 Unicode scalar values and spoken text allows 280. Use nonempty, single-line text without control characters or surrounding whitespace.

Serialize a validated document with `serde_json::to_string(&board)`. On error, keep the previous board. [Validation tests](../../crates/openvez-core/tests/editable.rs) cover the limits and check that errors omit personal content.

## My Turn

[`MyTurn::load()`](../../products/talk/src/lib.rs) checks the bundled [board](examples/board.json), [Brazilian Portuguese](examples/pt-BR.json) and [English](examples/en.json) catalogs together. Edit those files to change the content. Run [the content tests](../../products/talk/src/tests.rs) with `cargo test -p openvez-talk --locked`.

The six cards and four quick replies share eight messages. `something_else` and `more_time` appear in both lists. Use `catalog.message(id)` for the short `label` and full `text`, and `catalog.ui(key)` for controls.

## Session contract

Start with `State::default()`. Pass the current state and one event to [`talk.transition(state, event)`](../../products/talk/src/transition.rs). Keep the returned state and handle the outcome once. While `state.is_paused()` is true, `state.phase()` holds the phase to resume.

Give each choice one focus stop. Keep the bundled board available if a replacement fails validation. Prefer the person's explicit language, then a supported browser language. `talk.catalog(None)` uses the board default (`pt-BR`). A language change keeps the selected ID, updates the document language and stops audio.

| Action                      | Result                                                                                                                                                                                          |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Choose a message            | Preview its sentence in `reviewing`. A new choice replaces the previous one.                                                                                                                    |
| Confirm                     | Move a preview to `showing`. Keep correction available.                                                                                                                                         |
| Correct                     | Clear a preview or confirmed message and return to `choosing`. Restore focus to the original card when possible. **No** is a message. **That’s not it** corrects a choice.                      |
| Reset                       | Clear the turn from any state, including a pause. Restore focus to the original card when possible.                                                                                             |
| Ask for more time           | Pause without a timer. Preserve the previous phase and focus. Repeated requests keep the same pause. Confirm, Correct and Play are unavailable until the person resumes or starts a new choice. |
| Resume                      | Restore the saved phase and focus. A different choice during a pause starts a new preview instead.                                                                                              |
| Play                        | Request speech once for a confirmed message outside a pause. Use a matching voice only when the browser identifies it as local. Keep text visible on failure.                                   |
| Unknown ID or invalid event | Return `unknown_message` or `invalid_transition`. Keep the state and request no speech.                                                                                                         |

Stop playback on **Stop**, any state change or a hidden page. Keep choices in memory only. Clear the session on exit and when restoring a page from browser history. Exclude choices from URLs, logs, analytics, crash reports and sync.

The [optional two-device exchange](decisions/0002-local-first.md#optional-exchange-with-one-partner) has its own state. Only the speaker can share a confirmed choice or withdraw a sent turn. A partner can reply to that turn. Neither side can change the other’s board.

## Offline use

- The [production build](../../apps/web/build-offline.mjs) lists each static asset and its digest. Announce offline readiness once the [worker](../../apps/web/worker.js) controls the page and verifies the complete release.
- Keep the previous release available to active sessions and on failed updates. An interrupted first visit or storage eviction may require another connected visit.
- On explicit save, the [web adapter](../../apps/web/src/storage.js) writes one IndexedDB record for language, text size, contrast and reduced motion. Ignore malformed records. Reset removes the record. Storage failures leave the board usable in memory.
- [Personal boards](../../apps/web/src/revisions.rs) use their own IndexedDB database. A single write transaction checks the latest key, retains the previous valid document and adds the reviewed one. Report success only after commit. A confirmed reset replaces both with a new key and a null marker so a stale tab cannot undo it. [Recovery and reset](../../apps/web/README.md#save-and-recover-a-personal-board) apply between turns.
- [Pictures](../../apps/web/src/pictures.js) stay in the browser. Talk applies orientation and draws the pixels on a white canvas. It saves a JPEG up to 512 pixels per side and 192 KiB, without the source file name or metadata. A [local revision](../../apps/web/src/revisions/content.rs) wraps the v1 board only when it has pictures, keyed by card ID. Each revision allows 32 pictures and 4 MiB of base64 data. Discarding a revision also discards its pictures.
- Show readable HTML if WebAssembly fails to load. The board needs no account or [optional server](sdks.md).

## Evidence for the first release

Run `python3 docs/architecture/examples/validate.py` to check the example data. The [transition tests](../../products/talk/tests/transitions.rs) replay the [conversation traces](examples/transitions.json) in [native Rust and WebAssembly](../../CONTRIBUTING.md#test-talk-in-webassembly). Each case starts fresh. An omitted effect means silence.

Test both languages with keyboard and screen reader navigation, enlarged text, high contrast, reduced motion and audio off. Reload offline after a successful visit. Repeat with a failed cache update, blocked storage and no local voice. Inspect storage and network traffic for message data.

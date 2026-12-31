# OpenVez Talk architecture

The [Rust workspace](../../Cargo.toml) currently contains [`openvez-core`](../../crates/openvez-core/src/lib.rs). It checks the spelling of a `MessageId`, including whitespace at either end. A valid ID may still be unknown to a board. The [portal demo](../portal.md) runs separately in JavaScript.

## Planned components

| Component | Responsibility |
| --- | --- |
| `crates/openvez-core` | Validate IDs and board definitions. Return typed errors without the input. |
| `products/talk` | Take a state and an event. Return the next state and any requested effect. |
| `apps/web` | Render with Leptos and WebAssembly. Handle focus, language, storage and local speech. Build with Trunk. |

Keep core and Talk independent of the browser, clocks, network and storage. See [why we share Rust code](decisions/0001-rust-workspace.md) and [what stays on the device](decisions/0002-local-first.md).

## Board and session contract

The [board](examples/board.json) has six ordered cards and four quick replies. Two IDs, `something_else` and `more_time`, appear in both lists. Give each choice one focus stop. Reject duplicates within a list, unsupported versions, missing translations and unknown icons. Keep the bundled board available if a replacement fails validation.

Use the same keys in the [English](examples/en.json) and [Brazilian Portuguese](examples/pt-BR.json) catalogs. Prefer the person's explicit choice, then a supported browser language, then the board default. A language change keeps the selected ID, updates the document language and stops audio.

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

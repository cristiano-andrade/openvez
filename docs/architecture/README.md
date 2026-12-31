# OpenVez architecture

[Project](../../README.md) · [Português](README.pt-BR.md) · [SDK generation](sdks.md) · [Rust decision](decisions/0001-rust-workspace.md) · [Offline decision](decisions/0002-local-first.md)

**Rust** is the implementation language. The first delivery is OpenVez Talk, a bilingual communication board called **Minha Vez** in Brazilian Portuguese and **My Turn** in English. The paths below describe the proposed workspace. This document and its example data can be used before any application code exists.

## One conversation, entirely on the device

A person chooses **Listen to music**, checks the sentence, then selects **That’s not it**. They choose **Drink water** instead. After confirmation, the board displays **I want to drink water.** The user can play the sentence if a compatible local voice is available. Every step works without an account or an API request.

```mermaid
flowchart TD
    User["Touch, keyboard or assistive technology"] --> Web["Leptos web app"]
    Web -->|event| Talk["Talk state machine"]
    Talk -->|validate IDs| Core["Rust core"]
    Talk -->|next state and requested effect| Web
    Web -->|render| Text["Semantic HTML and localized text"]
    Web -->|explicit Play| Voice["Local speech adapter"]
    Web -->|preferences only| Prefs["IndexedDB"]
    Worker["Service worker"] -->|serve app assets| Web
    Worker --> Cache["Versioned Cache Storage"]
```

The web app loads the bundled board, validates it and maps a button press to a stable ID. Talk returns a state and, only when requested, an effect. The app owns focus, translation, rendering and audio. The core has no knowledge of a browser, a database or a speaker.

## Workspace boundaries

Use a virtual [Cargo workspace](https://doc.rust-lang.org/cargo/reference/workspaces.html) with `resolver = "3"`, Rust edition 2024, a pinned stable toolchain and one committed `Cargo.lock`. Keep identifiers, code comments, tests, issues and engineering docs in English. Keep UI text in locale catalogs.

| Proposed path | Responsibility | When to create it |
| --- | --- | --- |
| `crates/openvez-core` | Validate board definitions and typed IDs. Return stable, structured errors. | First domain tests |
| `products/talk` | Own the communication session, legal transitions and effect requests. Depend on core. | First conversation |
| `apps/web` | Render the PWA with Leptos client-side rendering and WebAssembly. Use Trunk for static builds. | First interactive board |
| `crates/accessibility`, `crates/i18n`, `crates/storage` | Extract reusable preferences, locale resolution and storage interfaces from working adapters. | When a second consumer needs them |
| `apps/portal` | Present the project and products separately from a person's session. | When the existing portal is brought into this workspace |
| `apps/cli` | Validate a board and its catalogs locally from the command line. | When people can provide boards |
| `apps/server`, `crates/sync` | Offer optional self-hosted board configuration sharing. | After a separately reviewed sharing use case |
| `apps/desktop` | Host the web UI in Tauri. Use the native core when native integration is necessary. | After the browser flow is usable |
| `bindings/`, `sdks/`, `xtask/` | Expose local bindings and generate HTTP clients with reproducible tooling. | When the relevant contracts stabilize |

Keep dependencies pointing inward. UI frameworks, asynchronous runtimes, database drivers and foreign-function bindings stay outside core and Talk. The browser uses Rust directly through the compiled app. Generated browser glue, the service worker, HTML and CSS belong at the boundary. Avoid empty crates for future products.

OpenVez Core as a **product** is the planned set of reusable accessibility components and tools. The `openvez-core` crate is just its domain foundation. Sight, Voice, Memory, Care and Listen remain planned initiatives. Playing a local device voice in Talk does not implement personalized Voice. Embedded support needs a concrete device, memory budget and portability tests before making any `no_std` commitment.

## Board and session contract

The [example board](examples/board.json) declares six ordered cards, four quick replies and a default locale. **Something else** and **More time** appear in both sets. Reuse their IDs and avoid duplicate focus stops when both sets are visible. **No** says “No.” to another person. **That’s not it** corrects the current selection. **Confirm message** accepts the preview. Keep all three distinct in visible labels and accessible names.

Resolve stable IDs in [pt-BR](examples/pt-BR.json) and [en](examples/en.json). Match an explicit choice first, then a supported browser language, then the board default. A locale change preserves the current message ID and stops any active audio. Set the document language and label every control. Icons refer to bundled assets. Reject unknown schema versions, duplicate card IDs, missing translations and unrecognized icons before activating a replacement board. Keep the bundled valid board available.

| Event | Expected result |
| --- | --- |
| Choose a message from the board or quick replies | Preview its localized sentence in `reviewing`. A new choice replaces the previous one. |
| Confirm a preview | Show the message in large text in `showing`. Keep a correction control available. |
| Correct or reset | Stop speech, clear the selection and return to `choosing`. Restore focus to the originating card when possible. |
| Choose **More time** | Temporarily show the request in `paused`, preserving the previous state and focus. Repeating it never nests pauses. Resume restores that state without a timer. A different choice starts a new preview. |
| Play a confirmed message | Request the local voice once. Keep the sentence visible. Stop cancels playback. Never speak automatically. |
| Receive an unknown ID or invalid transition | Preserve state and return a stable error without starting speech. |

Conversation state belongs in memory. Stop playback on a state change, when the document is hidden or when the person presses Stop. Discard the session on page exit and clear any restored page state on return from the browser's back-forward cache. Never put a selected ID or sentence in a URL, telemetry event, log, crash report, persistent store or sync queue.

## What survives a restart

| Data | Location | Failure behavior |
| --- | --- | --- |
| HTML, WASM, glue, CSS, local fonts, icons, catalogs and board | Release-specific Cache Storage managed by a service worker | Keep the last complete release active if an update fails. Signal offline readiness only after the required assets are cached and the worker controls the page. |
| Language, text size, contrast and motion preferences | Local IndexedDB, with a reset action | If unavailable, use defaults and allow changes for the current session. |
| Selected message, pause state, focus and audio | Memory only | A new session starts on the board. No history is recovered. |

Serve the PWA over HTTPS or localhost. Scope the [service worker](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers) to the app. Cache a fixed manifest of static files. Keep the old cache while old clients use it. Never update a live session in place. An interrupted first visit or storage eviction can require another online load. Show a readable fallback in the initial HTML if [WASM cannot start](https://book.leptos.dev/getting_started/).

For speech, choose a matching voice explicitly reported as [local](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService). If the browser offers only remote voices, cannot identify the service or fails mid-playback, keep the text and provide a localized status. A remote service must never become the implicit fallback.

## Optional server after the first release

A self-hosted deployment can add one **Axum** application on **Tokio** and **PostgreSQL** with versioned migrations. Its first proposed resource is a board definition. The configuration only references known IDs and layout settings. Keep the displayed choices and conversation events on the device.

1. A user explicitly connects to a server and selects the board to share. Authorize every operation for the requested board and workspace. Leave the device usable when access is revoked or connectivity drops.
2. An authorized `GET /v1/boards/{board_id}` returns a validated definition and a strong `ETag`. A subsequent `PUT` to that path supplies [`If-Match`](https://www.rfc-editor.org/rfc/rfc9110#section-13.1.1). Check the revision and update inside one transaction.
3. On `412 Precondition Failed`, retain the local configuration and offer a comparison with the new revision. Require a deliberate choice before replacing either version. A server error leaves the local board unchanged.

Before enabling this path, define identity, permissions, disconnect and deletion behavior, backup and restore procedures, and the [versioned API contract](sdks.md). A private network alone does not establish permission.

## Evidence for the first release

Run this check from the repository root, using only Python's standard library. It checks the example files for consistent IDs, locales and trace references. It does not run a Rust application.

```sh
python3 docs/architecture/examples/validate.py
```

For the implementation, load [the same traces](examples/transitions.json) in Rust tests. Each case starts fresh. Each step supplies an event and optional ID, then expects a state and optional error or effect. An absent effect means no speech request. The compact strings describe expected states in tests, never a persisted session format.

- Verify invalid input, selection, correction, pause, resume, reset and explicit playback on native Rust and WASM.
- Exercise both locales with a keyboard, a screen reader, large text, reduced motion, high contrast and audio disabled. Check focus restoration and the full path without sound or color cues.
- Load once, wait for offline readiness, disable networking, hard reload and finish a conversation. Repeat with a failed cache update, blocked preference storage and no local voice.
- Inspect storage and network traffic for unexpected message data. Use only synthetic examples. Record browser, operating system, assistive technology and any untested combinations.

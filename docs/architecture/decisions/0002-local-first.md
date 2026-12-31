# ADR 0002 · Keep the conversation on the device

**Proposed default** for the first Talk release.

## Context

A person may use a shared device, lose connectivity or choose a message by mistake. A saved draft can expose a private choice to the next person who opens the board.

## Decision

Bundle the board and translations with the application. Store only accessibility and language preferences in IndexedDB. Keep selections, corrections and pauses in session memory. Play a confirmed sentence only on explicit request using a compatible local voice. Keep text visible when audio is unavailable.

Any future synchronization requires a separate, explicit action for a specific board definition. The [optional HTTP API](../sdks.md) excludes conversation events.

## Consequences

Reloading discards a draft. A user who wants extra time can pause in the open app without a countdown. A device without a local voice has visual output only. Offline availability requires a successful cache installation and sufficient browser storage.

Before adding history, speech services over the network or shared profiles, record a new decision addressing consent, shared-device access, retention, export and deletion. Verify the current boundaries with the [first-release checks](../README.md#evidence-for-the-first-release).

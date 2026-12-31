# ADR 0001 · Rust in one Cargo workspace

**Decision accepted** for OpenVez. The implementation is planned.

## Context

A wrong selection must be just as easy to correct in the browser as it is in a future native app. Rewriting that behavior for each platform would require keeping several implementations in sync.

## Decision

Own the domain model in `crates/openvez-core` and conversation behavior in `products/talk`. Compile the same Rust for host tests and browser WASM. Keep Leptos and device integration in the web app. Add a native adapter or a generated HTTP client only for a concrete consumer. Keep the portal and optional server independently deployable.

## Consequences

A single set of [conversation examples](../examples/transitions.json) can exercise every local binding. Rust is the main implementation language. Host integration still requires generated JavaScript, a service worker and platform packaging. Measure bundle size and startup on the target devices before expanding the PWA.

Revisit the web delivery choice if measured startup or assistive technology failures prevent a person from completing the board flow. Preserve the [domain contract](../README.md) when changing the renderer.

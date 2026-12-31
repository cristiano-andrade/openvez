# ADR 0001 · One Rust workspace

**Accepted.** A correction should behave the same way in a browser and a native app.

Keep shared types in `openvez-core` and conversation rules in Talk. Compile the same Rust for native and WebAssembly targets. The [conversation traces](../examples/transitions.json) define the behavior each client must reproduce.

Keep rendering and device APIs in the host. Add a [binding](../sdks.md) when a client needs one. Revisit the web renderer if startup time or assistive technology prevents someone from completing a turn.

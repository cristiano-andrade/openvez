# Working on OpenVez

- Start with README.md, CONTRIBUTING.md and docs/architecture/README.md. Read the relevant decisions, SDK guide and fixtures before changing a contract. Treat the portal as a separate prototype.
- Write code, documentation, issues, commits and PRs in English. Localize only portal content and user-facing messages in Brazilian Portuguese and English. Use stable IDs in code and language catalogs for text.
- Keep Rust domain logic deterministic and independent of UI, platform, storage and HTTP. Avoid empty crates, unused dependencies and speculative abstractions. Add bindings and generated clients only for a named consumer. Never edit generated output by hand.
- Preserve the ability to say no, correct a selection and ask for more time. Avoid automatic speech, expiry timers and cloud fallback. Keep choices out of URLs, logs, analytics, storage and sync. Use synthetic data only.
- Pairing is optional. Only explicit sends, replies and corrections may share product events after mutual consent. Keep credentials in memory, expire unused invites and never replay events on reconnect. See ADR 0002.
- Check docs/brand/README.md for visible changes. Use semantic HTML, visible focus, text alternatives and accessible names. Check offline, keyboard and no-audio paths in both locales. Report which assistive technologies were actually tested.
- Keep planning in GitHub Issues and OpenVez Roadmap. Read live state before making changes. Use docs/github/seed.json only for an explicitly requested setup or recovery. Do not import it during routine development.
- Preserve existing work. Make small, focused Conventional Commits. Include relevant tests and docs. Use CONTRIBUTING.md for checks and delivery. Only push, open PRs, change Projects or publish when the task authorizes it. Never report pending validation as passed.

# ADR 0002 · Keep the conversation on the device

**Proposed.** On a shared device, restoring a draft could expose a private choice to the next person.

Bundle the board and translations. Save language and accessibility preferences separately from [personal cards](../README.md#personal-cards-on-one-device). Each requires an explicit save. Other users of the same browser profile can read saved cards. Keep one recovery copy and clear both on confirmed reset.

Keep choices, drafts and confirmed turns in memory until the person leaves. A pause has no deadline. Play audio only on request, using a local voice.

Sharing a board requires explicit consent and excludes conversations. Before introducing history, network speech or shared profiles, document consent, device access, retention, export and deletion. See the [release checks](../README.md#evidence-for-the-first-release).

## Optional exchange with one partner

Only a person who chooses to pair contacts the session host. Each person sees the other’s chosen name and the scope before accepting. A display name cannot prove identity. Check it with the person beside you. The invitation expires independently of the local turn.

After both accept, an explicit send shares a confirmed phrase ID. The partner can send a fixed reply. An explicit correction withdraws that turn. Each device renders and speaks from its own catalog. Drafts, selections, settings, pauses, audio and screen contents stay on the device.

Use a trusted host and HTTPS. The host can see the events it forwards. It keeps routing and delivery state in memory with no history or offline queue. Exclude payloads and credentials from logs, URLs, analytics and storage. Disconnect clears the shared display. Leaving revokes the session. This channel is separate from the optional board configuration API.

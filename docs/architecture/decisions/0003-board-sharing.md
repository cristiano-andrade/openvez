# ADR 0003 · Sharing a board layout

**Accepted in [#21](https://github.com/cristiano-andrade/openvez/issues/21).** The maintainer approved an optional self-hosted service for repeated layout updates and a 30-day maximum for encrypted backups. Talk always starts locally.

## Why share a layout?

At fictional Harbor School, Mira moves the water card to the first position on one tablet. The other tablet is offline. When it reconnects, its user can compare layouts and decide whether to switch.

A file would suffice for a one-time handoff. The case for a service is that two editors make recurring changes. A shared revision lets each detect an intervening edit before overwriting it.

## Who has access?

Mira owns workspace Harbor and board B17. Only she can grant or revoke access to B17 or delete it. The operator issues each person or device its own revocable credential. Send it in the authorization header over HTTPS. [Pairing](0002-local-first.md#optional-exchange-with-one-partner) grants no board access.

Resolve the board and workspace from trusted records. For every request, require an active identity, workspace membership and permission for this board and operation. Deny on uncertainty. Recheck access and revision in the write transaction.

| Walkthrough for B17            | Read                     | Replace                        |
| ------------------------------ | ------------------------ | ------------------------------ |
| Mira, owner                    | Layout and strong `ETag` | Allow with current `If-Match`  |
| Jo, editor                     | Layout and tag           | Same condition as Mira         |
| Lee, reader                    | Layout and tag           | Deny even with current tag     |
| Harbor member granted only B18 | Hide B17                 | Hide B17                       |
| Owner in another workspace     | Hide B17                 | Hide B17                       |
| Lee after revocation           | Deny next request        | Deny even with old credentials |

Denials reveal no layout or tag and change nothing.

## What can leave the device?

Compare the [original](../examples/board.json) and [replacement](../examples/shared-board.json). B17 identifies the remote record in the route. The body ID `my_turn` identifies the template.

- Validate with [Core](../../../crates/openvez-core/src/board.rs) on send and receipt. Only the order of the six bundled card and icon pairs may change. Require each pair exactly once. Reject unknown or duplicate fields.
- Keep schema version 1, template ID, locale metadata and quick replies fixed. Never derive order from usage. Exclude choices, drafts, session state, paired events, personal content, audio, language selection and accessibility preferences.
- Disable request logging by default. During troubleshooting allow only [these operation and result pairs](../examples/sharing-logs.json), then discard them. Exclude paths, identifiers, addresses, credentials, headers, bodies and rejected values from logs, proxy traces and error reports.

## How does a device stay in control?

- **Connect.** Sharing starts off. Show the chosen destination, workspace, board, requested rights and fields before contact. Require opt-in. Keep credentials in memory. Review each upload before sending and each download before applying it between turns.
- **Conflict.** Jo saves first. Mira's stale write returns `412`. Keep both versions. On request, fetch the latest layout for comparison. Retry only after confirmation with the fresh tag. Never merge automatically.
- **Disconnect or lose access.** Stop requests, clear credentials and pending transfers, and ignore late responses. Disconnect leaves the grant intact. Revocation blocks future access. Keep the local board and edits in both cases. Reconnecting requires fresh consent and authorization.
- **Outage or invalid response.** Keep the last accepted board and unsent edits usable offline. Offer manual retry. Never queue uploads or switch to Cloud.

## Deletion and recovery

Retain only the current layout, revision and active access records. Board deletion immediately removes live data and grants. Workspace deletion covers all its boards. Each device controls its local copy.

For the pilot, cap encrypted backup retention at 30 days, including copies. Exclude credentials and diagnostics. Keep deletion and revocation records separately until the last affected backup expires, then purge them. Restore in isolation. Reapply removals, verify ownership, grants and layouts, then invalidate old credentials and revision tags. Keep the restore offline if records are incomplete.

## Review evidence

Run `python3 docs/architecture/examples/validate.py` to check the layout and log examples. The [service tests](../../../apps/board-api/README.md#test-locally) exercise the access table and conflicting writes. The [restore rehearsal](../../../apps/board-api/RECOVERY.md) checks revocation, deletion and local use after disconnection. Each operator must identify the credential issuer and enforce backup expiry.

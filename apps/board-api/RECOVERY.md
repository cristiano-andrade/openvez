# Recover a board layout

Practice restoring a saved order without bringing back revoked access. The [rehearsal](tests/recovery.py) uses synthetic identities, local sockets and two temporary PostgreSQL clusters. It accepts no database address or external backup.

## Run the rehearsal

As a regular user on Linux, follow the [SDK setup](../../bindings/http/README.md#test-the-package) through `cargo xtask sdk package http-typescript`. Keep that shell open. On Ubuntu, install `python3-cryptography` for the system Python (Fernet 3.0+).

Run from the repository root. The pipe supplies a disposable backup key on standard input. Never supply production secrets.

```sh
cargo fetch --manifest-path examples/rust/Cargo.toml --locked
/usr/bin/python3 -c 'from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())' |
  /usr/bin/python3 -uB apps/board-api/tests/recovery.py
```

| Check      | Expected result                                                                                                                                                        |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Install    | Apply the [migration](migrations/0001_board_layouts.sql) to an empty cluster. The installed SDK connects to the loopback API.                                          |
| Save twice | Encrypt a snapshot after the first write. The second write gets a different revision.                                                                                  |
| Disconnect | The client stops sending and keeps its local copy and draft. A new connection with the same grant can read.                                                            |
| Revoke     | Removing the editor's grant blocks reads and writes. Revoking another credential blocks authentication.                                                                |
| Restore    | An expired copy or wrong key leaves the new database empty. The valid copy restores the first order and its exact revision.                                            |
| Reopen     | Missing removal records block activation. After replay and rotation, old tokens fail with `401`, old tags with `412` and reader writes with `403`. The owner can save. |

Expect `Local Talk checks passed (pt-BR, en).` after disconnect, revocation and teardown. The harness removes both clusters, the SDK installation and the snapshots. After a hard kill, verify process and directory ownership before cleaning up the rehearsal directories.

With the API stopped, run the [offline browser check](../web/README.md#run-the-browser-checks). After a successful first visit, reload offline, select a card and confirm it.

## Operator checklist

1. Follow the [service setup](README.md#run-the-service). Verify one owner per board, memberships and grants. Supply `OPENVEZ_BOARD_DATABASE_URL` from the service manager's secret store. Designate an issuer for individual, revocable credentials. Require HTTPS beyond loopback and consent before connecting.
2. Back up only the [listed columns](tests/recovery.py) in one consistent snapshot. Exclude credentials, token digests, logs and conversations. Store the encryption key separately. Delete every copy within 30 days. An age check alone cannot erase a backup.
3. Keep authorized deletion and revocation records separately until the last affected backup expires, then purge them. Deleting a board removes its grants. Deleting a workspace also removes its boards and memberships. Clearing a token digest revokes that credential.
4. Restore offline into an empty database with the matching schema. Verify the saved revision and order. Replay removals and compare all remaining owners, memberships and grants with current approvals. Stay offline if evidence is missing. Rotate revisions, issue fresh credentials only to approved identities and retest permissions on loopback.
5. On disconnect or loss of access, clear credentials and pending transfers. Keep the last accepted local board and unsent edits. Remote deletion leaves local copies under device control. Ask again before connecting and compare layouts before replacing either copy.

## Check the service role

Select the API login through a protected PostgreSQL service profile. This query checks privileges without reading board or identity rows.

```sh
psql -XqAtw -v ON_ERROR_STOP=1 "service=${PGSERVICE:?Select the API service profile}" -f apps/board-api/check-role.sql
```

Expect `t`. For `f` or a connection error, check the login, migration and grants before accepting traffic. This check cannot verify a person's access. Keep temporary diagnostics to the [allowed operation and result pairs](../../docs/architecture/examples/sharing-logs.json) and discard them afterwards.

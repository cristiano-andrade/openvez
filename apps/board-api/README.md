# Board API

Two editors can change the order of the six My Turn cards without overwriting each other's work. This optional Axum service stores only the order, a revision and access records in PostgreSQL. Talk starts offline and never contacts it automatically. [Pairing](../session-host/README.md) has separate permissions.

## Test locally

Use the pinned Rust toolchain, Python 3.9+ and the PostgreSQL server and client tools. Run as a regular user from the repository root.

```sh
export PATH="$(pg_config --bindir):$PATH"
python3 apps/board-api/tests/postgres.py
```

The [test](tests/postgres.py) creates a private temporary cluster over a Unix socket and starts the API on loopback. It checks two workspaces, revocation, invalid requests and two overlapping writes. Expect one `204` and one `412`. It removes the cluster on exit. No existing database or credentials are required.

Before sharing a layout, [rehearse backup and recovery](RECOVERY.md) with the installed SDK. The guide includes a [service role check](RECOVERY.md#check-the-service-role) and steps for revocation and teardown.

## Run the service

1. In a dedicated database, apply [0001_board_layouts.sql](migrations/0001_board_layouts.sql) once with `psql -X -v ON_ERROR_STOP=1 -f apps/board-api/migrations/0001_board_layouts.sql`. Use a non-superuser migration role with permission to create the schema.
2. Give the application a separate login. For a login named `board_service`, grant only the following schema access.

```sql
GRANT USAGE ON SCHEMA board_api TO board_service;
GRANT EXECUTE ON FUNCTION board_api.lock_access(bytea, text) TO board_service;
GRANT SELECT, UPDATE (card_ids, revision) ON board_api.boards TO board_service;
```

3. Provision opaque principal IDs, workspaces, memberships, boards and grants as the operator. See the synthetic rows in the [test](tests/postgres.py). Issue a separate random 32-byte token per principal. Deliver its 64 hexadecimal characters through a secure channel. Store only the SHA-256 digest of those exact ASCII characters in `principals.token_digest`. Set it to `NULL` to revoke the credential. Deleting a membership also removes its grants.
4. Supply `OPENVEZ_BOARD_DATABASE_URL` through the service environment. Use a local Unix socket or loopback IP, for example `host=/var/run/postgresql dbname=openvez user=board_service`. The database connection uses local transport without TLS. Run `cargo run --locked -p openvez-board-api`. It listens on `127.0.0.1:3002` by default. Override the port with `OPENVEZ_BOARD_PORT`.

For remote clients, terminate HTTPS at a trusted proxy. Disable request logging, parameter logging, caching and response transformations. Keep credentials out of URLs, logs and backups. Follow [ADR 0003](../../docs/architecture/decisions/0003-board-sharing.md) for consent, deletion and the 30-day encrypted backup limit. Backup rotation is an operator responsibility.

## Read and replace a layout

See the [OpenAPI contract](../../contracts/http/v1/openapi.json) and the [TypeScript client](../../bindings/http/README.md) for a worked example.

Send `Authorization: Bearer <token>` on each request. The route ID identifies the remote board. The JSON ID `my_turn` identifies the bundled template.

1. `GET /v1/boards/B17` returns the [board definition](../../docs/architecture/examples/board.json) and a quoted strong `ETag`. Keep the tag with the layout you reviewed.
2. After explicit confirmation, `PUT /v1/boards/B17` with that tag in `If-Match` and the complete [replacement](../../docs/architecture/examples/shared-board.json) as `application/json` (8 KiB maximum). Only card order may change. Owners and editors can replace. Readers can only fetch.
3. Success returns `204`. Fetch the canonical layout and its new tag before another edit. On `412`, keep your local version and compare it with a fresh read. Never overwrite or retry automatically.

Errors contain one stable code, for example `{"code":"revision_conflict"}`. A denial never includes a layout or revision.

| HTTP            | Code                                                                                        |
| --------------- | ------------------------------------------------------------------------------------------- |
| 400 / 428       | `invalid_if_match` for a wildcard, list or malformed tag / `if_match_required` when missing |
| 401 / 403 / 404 | `unauthorized` / `read_only` / `board_not_found` for missing or inaccessible boards         |
| 405 / 412       | `method_not_allowed` / `revision_conflict` for a stale or weak tag                          |
| 413 / 415 / 422 | `payload_too_large` / `unsupported_media_type` / `invalid_board`                            |
| 503             | `unavailable` when the board or permissions cannot be verified                              |

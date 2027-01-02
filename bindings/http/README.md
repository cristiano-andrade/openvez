# Board client for Node.js

Use this experimental TypeScript client to review and replace a shared board on a [self-hosted installation](../../apps/board-api/README.md). It uses Node's Fetch API and has no npm runtime dependencies. The package contains no Talk sessions or pairing code.

## Test the package

On x86-64 Linux, use the repository's Rust toolchain, Java 21, Node.js 22+, npm, jq, curl, GNU diff, Python 3.9+ and PostgreSQL server and client tools. Run from the repository root as a regular user.

```sh
cargo fetch --locked
bindings/http/generator.sh fetch
npm install --prefix target/http --ignore-scripts --no-save --no-package-lock typescript@5.9.3
export PATH="$PWD/target/http/node_modules/.bin:$(pg_config --bindir):$PATH"
cargo xtask sdk test http-typescript
cargo xtask sdk package http-typescript
```

The [test](../../apps/board-api/tests/http_client.py) installs the tarball offline in a temporary project, compiles the [consumer](../../examples/http-typescript/main.ts) and starts a private PostgreSQL cluster. It checks conflicting edits and permissions, then stops the API to exercise a network failure. It needs no existing database or credentials.

Install the local archive in a Node project with `npm install /path/to/openvez/target/sdk/http-typescript/package/openvez-board-client-0.1.0.tgz`.

## Review an edit

Ask before connecting. Show the destination, workspace, board, fields and requested access. Pass the approved HTTPS base URL and operator-issued token from memory. Plain HTTP works only on numeric loopback addresses for tests.

```ts
import { BoardClient } from "@openvez/board-client";

const client = new BoardClient(baseUrl, token);
const { board, etag } = await client.getBoard("B17");
const draft = structuredClone(board);
```

Keep the current local board until the person accepts a download between turns. Edit only the order of `draft.cards`. After confirmation, call `await client.replaceBoard("B17", draft, etag)`. Pass the quoted tag unchanged. A successful write returns no body. Read again before editing the saved version.

| Result                                    | Next step                                                                                                                                 |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `412 revision_conflict`                   | Keep the draft. Offer to fetch the latest version. Show both orders. Only on confirmation, send the reviewed draft once with the new tag. |
| `401`, `403` or `404`                     | Stop sharing. Keep the local board and check access with the operator.                                                                    |
| `network_error` or an unexpected response | Keep the draft. A write may have reached the server. Offer a fresh read before another attempt.                                           |

The [save example](../../examples/http-typescript/main.ts) separates permission to compare from permission to replace. Call `client.disconnect()` to cancel requests and release the credential. Create a new client only after fresh consent. See [ADR 0003](../../docs/architecture/decisions/0003-board-sharing.md).

## Change the contract

Edit the [utoipa description](../../apps/board-api/examples/openapi.rs) alongside the service. Run `cargo xtask sdk generate http-typescript` and review the [OpenAPI diff](../../contracts/http/v1/openapi.json). Each SDK command generates twice in empty directories and compares every byte. Tests and packaging reject a stale contract or modified saved sources.

The [generator script](generator.sh) checks the [pinned version](../targets.json) and SHA-256 before use. Keep generated files under `target/sdk/http-typescript/generated/` untouched. The [public interface](index.ts) supplies the destination and credentials and exposes the revision.

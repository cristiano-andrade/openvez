"""Rehearse recovery with disposable clusters, a stdin key and synthetic identities."""

import base64
import hashlib
import json
import os
import secrets
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from cryptography.fernet import Fernet, InvalidToken

from http_client import install
from postgres import APP, FIRST, ROOT, SECOND, TOKENS, database, service

RETENTION = 30 * 24 * 60 * 60
# Dependency order also determines the restore order. Never export token_digest.
COLUMNS = {
    "principals": "id",
    "workspaces": "id",
    "memberships": "workspace_id, principal_id",
    "boards": "id, workspace_id, revision, card_ids",
    "grants": "workspace_id, board_id, principal_id, role",
}

# Owner-approved removals kept separately from the snapshot in this exercise.
REMOVALS = """
    DELETE FROM board_api.grants WHERE board_id='B17' AND principal_id='editor';
    UPDATE board_api.principals SET token_digest=NULL WHERE id='other';
    DELETE FROM board_api.boards WHERE id='B18';
    DELETE FROM board_api.workspaces WHERE id='island';
"""


def snapshot(sql):
    # One statement gives every projection the same PostgreSQL snapshot.
    parts = [
        f"'{table}', (SELECT json_agg(rows) FROM "
        f"(SELECT {columns} FROM board_api.{table} ORDER BY {columns}) rows)"
        for table, columns in COLUMNS.items()
    ]
    return json.loads(sql("SELECT json_build_object(" + ", ".join(parts) + ")"))


def restore(sql, cipher, archive):
    data = json.loads(cipher.decrypt(archive.read_bytes(), ttl=RETENTION))
    assert set(data) == set(COLUMNS)
    commands = ["BEGIN", "SET LOCAL ROLE board_admin"]
    for table, columns in COLUMNS.items():
        # Only fixed identifiers go into SQL. Transport rows as data, never as commands.
        encoded = base64.b64encode(json.dumps(data[table]).encode()).decode()
        commands.append(f"""
            INSERT INTO board_api.{table} ({columns})
            SELECT {columns} FROM json_populate_recordset(NULL::board_api.{table},
                convert_from(decode('{encoded}', 'base64'), 'UTF8')::json)
        """)
    sql(";\n".join([*commands, "COMMIT;"]))
    assert sql("SELECT count(token_digest) FROM board_api.principals") == "0"


def access(data):
    # Compare the active inventory independently of recovered content and revisions.
    return {**data, "boards": [(row["workspace_id"], row["id"]) for row in data["boards"]]}


def authorize(sql, expected):
    current = snapshot(sql)
    if access(current) != expected:
        raise ValueError("Incomplete removal records")
    assert current["grants"] == [
        dict(workspace_id="harbor", board_id="B17", principal_id=name, role=name)
        for name in ("owner", "reader")
    ]
    assert current["boards"][0]["card_ids"] == [card["id"] for card in FIRST["cards"]]
    # The editor still has an identity, but no longer has a grant for B17.
    fresh = {name: secrets.token_hex(32) for name in ("owner", "reader", "editor")}
    commands = ["BEGIN", "UPDATE board_api.boards SET revision=gen_random_uuid()"]
    for name, token in fresh.items():
        digest = hashlib.sha256(token.encode()).hexdigest()
        commands.append(
            f"UPDATE board_api.principals SET token_digest=decode('{digest}','hex') "
            f"WHERE id='{name}'"
        )
    sql(";\n".join([*commands, "COMMIT;"]))
    return fresh


def local_turn():
    subprocess.run(
        ["cargo", "run", "--quiet", "--frozen", "--manifest-path", "examples/rust/Cargo.toml"],
        cwd=ROOT,
        check=True,
    )


def rehearse(folder, cipher):
    target = Path(os.environ.get("CARGO_TARGET_DIR", "target"))
    project, env = install((ROOT / target / "sdk/http-typescript/package").resolve(), folder)
    shutil.copy(APP / "tests/recovery.cjs", project)
    archive = folder / "layout.fernet"
    tags = []

    def client(phase, port, fresh=None):
        data = dict(
            phase=phase,
            url=f"http://127.0.0.1:{port}",
            tokens=TOKENS,
            first=FIRST,
            second=SECOND,
            tags=tags,
            fresh=fresh,
        )
        result = subprocess.run(
            ["node", "recovery.cjs"],
            cwd=project,
            env=env,
            input=json.dumps(data),
            text=True,
            stdout=subprocess.PIPE,
            check=True,
            timeout=30,
        )
        if result.stdout:
            tags.append(result.stdout)

    with tempfile.TemporaryDirectory(prefix="ov-source-") as tmp:
        source = Path(tmp)
        with database(source) as (sql, _, _), service(source) as port:
            client("snapshot", port)
            saved = snapshot(sql)
            payload = json.dumps(saved).encode()
            for token in TOKENS.values():
                assert token.encode() not in payload
                assert hashlib.sha256(token.encode()).hexdigest().encode() not in payload
            archive.write_bytes(cipher.encrypt(payload))
            client("disconnect", port)
            assert len(tags) == 2
            print("Two revisions saved. Disconnect preserved the grant and local edits.")
            local_turn()
            sql("BEGIN;\n" + REMOVALS + "COMMIT;")
            client("revoked", port)
            approved = access(snapshot(sql))
            print("Grant and credential revocations took effect independently.")
            local_turn()

    with tempfile.TemporaryDirectory(prefix="ov-restore-") as tmp:
        destination = Path(tmp)
        with database(destination, empty=True) as (sql, _, _):
            # Exercise the actual restore path with an expired copy and the wrong key.
            expired = folder / "expired.fernet"
            expired.write_bytes(cipher.encrypt_at_time(payload, int(time.time()) - RETENTION - 1))
            for key, copy in [(cipher, expired), (Fernet(Fernet.generate_key()), archive)]:
                try:
                    restore(sql, key, copy)
                except InvalidToken:
                    continue
                raise AssertionError("Unusable backup accepted")
            assert sql("SELECT count(*) FROM board_api.boards") == "0"
            restore(sql, cipher, archive)
            assert snapshot(sql) == saved, "Snapshot revision or access records changed"
            try:
                authorize(sql, approved)
            except ValueError:
                assert sql("SELECT count(token_digest) FROM board_api.principals") == "0"
            else:
                raise AssertionError("Restore accepted without replaying removals")
            sql("BEGIN;\n" + REMOVALS + "COMMIT;")
            fresh = authorize(sql, approved)
            print("Snapshot matched. Expired backup, wrong key and incomplete recovery rejected.")
            with service(destination) as port:
                client("restored", port, fresh)
            print("Verified restored layout, permissions, fresh credentials and revision tags.")


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Run with Python assertions enabled")
    if sys.stdin.isatty():
        sys.exit("Supply a disposable Fernet key on stdin")
    try:
        cipher = Fernet(sys.stdin.buffer.readline(128).strip())
    except ValueError:
        sys.exit("Missing or invalid rehearsal key")
    subprocess.run(["cargo", "build", "--frozen", "-p", "openvez-board-api"], cwd=ROOT, check=True)
    with tempfile.TemporaryDirectory(prefix="ov-rehearsal-") as tmp:
        rehearse(Path(tmp), cipher)
    print("Both clusters, the SDK installation and the snapshot have been removed.")
    local_turn()

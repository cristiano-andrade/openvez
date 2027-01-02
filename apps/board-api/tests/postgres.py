"""Exercise the real HTTP service against a private, disposable PostgreSQL cluster."""

import hashlib
import json
import os
import re
import secrets
import socket
import subprocess
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from http.client import HTTPConnection
from pathlib import Path

APP = Path(__file__).resolve().parents[1]
ROOT = APP.parents[1]
EXAMPLES = ROOT / "docs/architecture/examples"
BOARD = json.loads((EXAMPLES / "board.json").read_text())
FIRST = json.loads((EXAMPLES / "shared-board.json").read_text())
SECOND = dict(BOARD, cards=list(reversed(BOARD["cards"])))
TOKENS = {name: secrets.token_hex(32) for name in ("owner", "editor", "reader", "other", "unknown")}


def seed(sql):
    for name in ("owner", "reader", "editor", "other"):
        digest = hashlib.sha256(TOKENS[name].encode()).hexdigest()
        sql(f"INSERT INTO board_api.principals VALUES ('{name}', decode('{digest}', 'hex'))")
    sql("""
        INSERT INTO board_api.workspaces VALUES ('harbor'), ('island');
        INSERT INTO board_api.memberships VALUES ('harbor','owner'), ('harbor','reader'),
            ('harbor','editor'), ('island','other');
        INSERT INTO board_api.boards (id, workspace_id, card_ids)
            SELECT id, workspace, ARRAY['music','photos','water','rest','something_else','more_time']
            FROM (VALUES ('B17','harbor'), ('B18','harbor'), ('B19','island')) AS b(id,workspace);
        INSERT INTO board_api.grants VALUES
            ('harbor','B17','owner','owner'), ('harbor','B17','editor','editor'),
            ('harbor','B17','reader','reader'), ('harbor','B18','owner','owner'),
            ('island','B19','other','owner');
    """)


@contextmanager
def database(folder, *, empty=False):
    # Ignore any existing PGHOST, PGDATABASE, credentials and service files.
    env = {"PATH": os.environ["PATH"], "LC_ALL": "C", "HOME": str(folder)}
    data = folder / "data"
    ctl = ["pg_ctl", "-D", data, "-w", "-s"]
    subprocess.run(
        [
            "initdb",
            "-D",
            data,
            "-U",
            "bootstrap",
            "-A",
            "trust",
            "--no-sync",
            "--no-locale",
            "-E",
            "UTF8",
        ],
        env=env,
        stdout=subprocess.DEVNULL,
        check=True,
    )
    subprocess.run(
        [*ctl, "-l", folder / "postgres.log", "-o", f"-F -h '' -k {folder}", "start"],
        env=env,
        check=True,
    )
    try:
        psql = [
            "psql",
            "-XqAtw",
            "-v",
            "ON_ERROR_STOP=1",
            "-h",
            folder,
            "-U",
            "bootstrap",
            "postgres",
        ]

        def sql(statement):
            return subprocess.run(
                psql, env=env, text=True, input=statement, check=True, stdout=subprocess.PIPE
            ).stdout.strip()

        sql("CREATE ROLE board_admin NOLOGIN; GRANT CREATE ON DATABASE postgres TO board_admin")
        sql("SET ROLE board_admin;\n" + (APP / "migrations/0001_board_layouts.sql").read_text())
        sql("""
            CREATE ROLE board_service LOGIN;
            GRANT USAGE ON SCHEMA board_api TO board_service;
            GRANT EXECUTE ON FUNCTION board_api.lock_access(bytea, text) TO board_service;
            GRANT SELECT, UPDATE (card_ids, revision) ON board_api.boards TO board_service;
        """)
        assert check_role(sql) == "t"
        if not empty:
            seed(sql)
        yield sql, psql, env
    finally:
        subprocess.run([*ctl, "-m", "immediate", "stop"], env=env, check=True)


def check_role(sql):
    return sql("SET ROLE board_service;\n" + (APP / "check-role.sql").read_text())


@contextmanager
def service(folder):
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    binary = Path(os.environ.get("CARGO_TARGET_DIR", "target")) / "debug/openvez-board-api"
    env = dict(
        os.environ,
        OPENVEZ_BOARD_PORT=str(port),
        OPENVEZ_BOARD_DATABASE_URL=f"host={folder} dbname=postgres user=board_service",
    )
    with (
        (folder / "service.log").open("wb") as log,
        subprocess.Popen([binary], cwd=ROOT, env=env, stdout=log, stderr=log) as process,
    ):
        try:
            for _ in range(100):
                if process.poll() is not None:
                    raise RuntimeError("Board API failed to start")
                try:
                    socket.create_connection(("127.0.0.1", port), timeout=1).close()
                    break
                except ConnectionRefusedError:
                    time.sleep(0.05)
            else:
                raise TimeoutError("Board API not ready")
            yield port
        finally:
            process.terminate()
            process.wait(timeout=5)
    assert not (folder / "service.log").read_bytes(), "Unexpected request logging"


def check(port, sql, psql, env):
    def request(user, method="GET", board="B17", tag=None, body=None, media="application/json"):
        headers = {"Content-Type": media}
        if user:
            headers["Authorization"] = "Bearer " + TOKENS[user]
        if tag is not None:
            headers["If-Match"] = tag
        if isinstance(body, dict):
            body = json.dumps(body)
        conn = HTTPConnection("127.0.0.1", port, timeout=10)
        try:
            conn.request(method, "/v1/boards/" + board, body, headers)
            response = conn.getresponse()
            assert response.getheader("Cache-Control") == "no-store"
            payload = response.read()
            return (
                response.status,
                response.getheader("ETag"),
                json.loads(payload) if payload else None,
            )
        finally:
            conn.close()

    def denied(response, status, code):
        assert response == (status, None, {"code": code}), f"Expected {status} {code}"

    original = request("owner")
    status, tag, layout = original
    assert status == 200 and layout == BOARD and re.fullmatch(r'"[0-9a-f]{64}"', tag)
    assert request("reader") == request("editor") == original
    assert request("other", board="B19")[0] == 200
    for user in (None, "unknown"):
        denied(request(user), 401, "unauthorized")
        denied(request(user, "PUT", tag=tag, body=FIRST), 401, "unauthorized")
    for user, board in [
        ("other", "B17"),
        ("owner", "B19"),
        ("reader", "B18"),
        ("editor", "missing"),
    ]:
        denied(request(user, board=board), 404, "board_not_found")
        denied(request(user, "PUT", board, tag, FIRST), 404, "board_not_found")
    denied(request("reader", "PUT", tag=tag, body=FIRST), 403, "read_only")
    denied(request("owner", "POST"), 405, "method_not_allowed")

    def put(body, revision=tag, media="application/json"):
        return request("owner", "PUT", tag=revision, body=body, media=media)

    denied(put(FIRST, None), 428, "if_match_required")
    for invalid in ["*", "bad", tag + ", " + tag]:
        denied(put(FIRST, invalid), 400, "invalid_if_match")
    denied(put(FIRST, "W/" + tag), 412, "revision_conflict")
    denied(put(FIRST, media="text/plain"), 415, "unsupported_media_type")
    denied(put("x" * 8193), 413, "payload_too_large")
    cards = BOARD["cards"]
    invalid = [
        "{",
        '{"id":"my_turn",' + json.dumps(BOARD)[1:],
        dict(BOARD, id="another"),
        dict(BOARD, default_locale="en"),
        dict(BOARD, locales=["pt-BR"]),
        dict(BOARD, quick_replies=["yes"]),
        dict(BOARD, cards=cards[:-1]),
        dict(BOARD, cards=cards[:-1] + cards[:1]),
        dict(BOARD, cards=[dict(cards[0], id="unknown"), *cards[1:]]),
        dict(BOARD, cards=[dict(cards[0], icon="moon"), *cards[1:]]),
        dict(BOARD, cards=[dict(cards[0], label="synthetic_private"), *cards[1:]]),
    ]
    for key in ["state", "choice", "audio", "preferences", "workspace_id", "role", "revision"]:
        invalid.append(dict(BOARD, **{key: "synthetic_private"}))
    for body in invalid:
        denied(put(body), 422, "invalid_board")
    assert request("owner") == original
    print("Two workspaces, board grants, read-only access and input checks passed.")

    def contend(lock, commands, query):
        # Wait for actual PostgreSQL lock contention before releasing the blocker.
        with (
            ThreadPoolExecutor(max_workers=len(commands)) as pool,
            subprocess.Popen(
                psql, env=env, stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True
            ) as locker,
        ):
            locker.stdin.write(f"BEGIN; {lock};\n")
            locker.stdin.flush()
            assert locker.stdout.readline().strip() == "1"
            writes = [pool.submit(request, *command) for command in commands]
            try:
                for _ in range(80):
                    waiting = sql(f"""SELECT count(*) FROM pg_stat_activity WHERE usename='board_service'
                                      AND wait_event_type='Lock' AND query LIKE '{query}%'""")
                    if int(waiting) == len(commands):
                        break
                    time.sleep(0.025)
                else:
                    raise AssertionError("Expected all writers to reach the lock")
            finally:
                locker.communicate("COMMIT;\n", timeout=5)
        return [write.result() for write in writes]

    # Both writers can read the original revision while their updates wait.
    results = contend(
        "SELECT 1 FROM board_api.boards WHERE id='B17' FOR NO KEY UPDATE",
        [("owner", "PUT", "B17", tag, FIRST), ("editor", "PUT", "B17", tag, SECOND)],
        "UPDATE board_api.boards",
    )
    winner = results.index((204, None, None))
    denied(results[1 - winner], 412, "revision_conflict")
    latest = request("reader")
    assert latest[0] == 200 and latest[1] != tag and latest[2] == [FIRST, SECOND][winner]
    denied(put(BOARD), 412, "revision_conflict")
    assert request("owner") == latest
    assert put(BOARD, latest[1])[0] == 204
    restored = request("owner")
    assert restored[2] == BOARD and restored[1] not in (tag, latest[1])
    print("Two concurrent writes yielded one 204 and one 412. GET returned the winner.")

    sql("DELETE FROM board_api.grants WHERE board_id='B17' AND principal_id='reader'")
    denied(request("reader"), 404, "board_not_found")
    # A role change that commits before a pending permission check must win.
    (result,) = contend(
        "UPDATE board_api.grants SET role='reader' WHERE principal_id='editor' RETURNING 1",
        [("editor", "PUT", "B17", restored[1], FIRST)],
        "SELECT board_api.lock_access",
    )
    denied(result, 403, "read_only")
    assert request("editor") == restored
    sql("DELETE FROM board_api.memberships WHERE principal_id='editor'")
    denied(request("editor", "PUT", tag=restored[1], body=FIRST), 404, "board_not_found")
    assert request("owner") == restored
    sql("UPDATE board_api.principals SET token_digest=NULL WHERE id='owner'")
    denied(request("owner"), 401, "unauthorized")
    denied(put(FIRST, restored[1]), 401, "unauthorized")
    assert request("other", board="B19")[2] == BOARD
    print("Concurrent role change, board, membership and credential revocation passed.")
    sql("REVOKE SELECT ON board_api.boards FROM board_service")
    assert check_role(sql) == "f"
    denied(request("other", board="B19"), 503, "unavailable")
    print("Database access failure returned the stable unavailable error.")


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Run with Python assertions enabled")
    subprocess.run(["cargo", "build", "--locked", "-p", "openvez-board-api"], cwd=ROOT, check=True)
    with tempfile.TemporaryDirectory(prefix="openvez-") as tmp:
        folder = Path(tmp)
        with database(folder) as db, service(folder) as port:
            check(port, *db)
        diagnostics = (folder / "postgres.log").read_text()
        assert not any(
            value in diagnostics for value in [*TOKENS.values(), "synthetic_private", "music_note"]
        )
    print("Log checks passed and disposable cluster removed.")

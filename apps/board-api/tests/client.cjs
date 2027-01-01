const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { BoardClient, BoardClientError } = require("@openvez/board-client");
const { save } = require("./main");

const { url, tokens, original, remote, local, offline } = JSON.parse(readFileSync(0, "utf8"));
const owner = new BoardClient(url, tokens.owner);
const requests = [];
const send = globalThis.fetch;
globalThis.fetch = (address, init) => {
    requests.push(init.method);
    assert.equal(init.redirect, "error");
    assert.equal(init.credentials, "omit");
    assert.equal(init.cache, "no-store");
    return send(address, init);
};

function rejects(request, code, status) {
    return assert.rejects(request, error => error instanceof BoardClientError &&
        error.code === code && error.status === status && !("response" in error));
}

async function check() {
    if (offline) {
        await rejects(owner.getBoard("B17"), "network_error");
        await rejects(owner.replaceBoard("B17", local, '"' + "0".repeat(64) + '"'), "network_error");
        assert.deepEqual(requests, ["GET", "PUT"]);
        console.log("Stopped service reported a network error without fallback.");
        return;
    }

    for (const address of [undefined, "", "http://remote.invalid", "https://user@host", url + "?q=1"]) {
        assert.throws(() => new BoardClient(address, tokens.owner), /invalid_base_url/);
    }
    for (const credential of [undefined, "", "bad"]) {
        assert.throws(() => new BoardClient(url, credential), /invalid_credential/);
    }
    await assert.rejects(owner.getBoard(".."), /invalid_board_id/);
    assert.deepEqual(requests, []);

    const editor = new BoardClient(url, tokens.editor);
    const reader = new BoardClient(url, tokens.reader);
    const initial = await owner.getBoard("B17");
    assert.deepEqual(initial.board, original);
    assert.match(initial.etag, /^"[0-9a-f]{64}"$/);
    assert.deepEqual(await reader.getBoard("B17"), initial);
    await rejects(reader.replaceBoard("B17", local, initial.etag), "read_only", 403);
    await rejects(new BoardClient(url, tokens.other).getBoard("B17"), "board_not_found", 404);
    await rejects(new BoardClient(url, tokens.unknown).getBoard("B17"), "unauthorized", 401);
    assert.deepEqual(await editor.getBoard("B17"), initial);
    console.log("Verified explicit configuration and board permissions.");

    requests.length = 0;
    for (const tag of [undefined, "*", "W/" + initial.etag]) {
        await assert.rejects(owner.replaceBoard("B17", local, tag), /invalid_revision/);
    }
    await assert.rejects(owner.replaceBoard("B17", { ...local, extra: true }, initial.etag), /invalid_board/);
    assert.deepEqual(requests, []);

    const draft = structuredClone(local);
    await editor.replaceBoard("B17", remote, initial.etag);
    requests.length = 0;
    await rejects(owner.replaceBoard("B17", draft, initial.etag), "revision_conflict", 412);
    assert.deepEqual(requests, ["PUT"]);
    assert.deepEqual(draft, local);

    const ask = async () => true;
    requests.length = 0;
    assert.equal(await save(owner, "B17", draft, initial.etag, async () => false, assert.fail), "kept_local");
    assert.deepEqual(requests, ["PUT"]);
    requests.length = 0;
    assert.equal(await save(owner, "B17", draft, initial.etag, ask, async () => false), "kept_local");
    assert.deepEqual(requests, ["PUT", "GET"]);
    assert.deepEqual(draft, local);
    const winning = await owner.getBoard("B17");
    assert.deepEqual(winning.board, remote);
    assert.notEqual(winning.etag, initial.etag);

    requests.length = 0;
    const result = await save(owner, "B17", draft, initial.etag, ask, async (ours, theirs) => {
        assert.deepEqual(requests, ["PUT", "GET"]);
        assert.deepEqual(ours, local);
        assert.deepEqual(theirs, remote);
        return true;
    });
    assert.equal(result, "saved");
    assert.deepEqual(requests, ["PUT", "GET", "PUT"]);
    const saved = await reader.getBoard("B17");
    assert.deepEqual(saved.board, local);
    assert.notEqual(saved.etag, winning.etag);

    // Another editor can still save while the comparison is on screen.
    requests.length = 0;
    await rejects(save(owner, "B17", remote, winning.etag, ask, async () => {
        await editor.replaceBoard("B17", original, saved.etag);
        return true;
    }), "revision_conflict", 412);
    assert.deepEqual(requests, ["PUT", "GET", "PUT", "PUT"]);
    assert.deepEqual((await reader.getBoard("B17")).board, original);
    console.log("Verified 412, cancel, comparison and one confirmed retry.");

    // Simulate a broken proxy and a late response after disconnect.
    globalThis.fetch = async () => Response.json(original);
    await rejects(owner.getBoard("B17"), "invalid_response");
    const headers = { ETag: saved.etag };
    globalThis.fetch = async () => Response.json({ ...original, extra: true }, { headers });
    await rejects(owner.getBoard("B17"), "invalid_response");
    globalThis.fetch = async () => Response.json({ code: "unexpected" }, { status: 412 });
    await rejects(owner.replaceBoard("B17", draft, saved.etag), "invalid_response", 412);
    globalThis.fetch = async () => Response.json(original, { headers });
    const pending = owner.getBoard("B17");
    owner.disconnect();
    await rejects(pending, "disconnected");
    await rejects(owner.getBoard("B17"), "disconnected");
    console.log("Rejected malformed responses and ignored a late download.");
}

check().catch(error => {
    console.error(error);
    process.exitCode = 1;
});

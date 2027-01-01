// Use only the installed SDK. The harness passes synthetic secrets over stdin.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { BoardClient, BoardClientError } = require("@openvez/board-client");

const { phase, url, tokens, first, second, tags, fresh } = JSON.parse(readFileSync(0, "utf8"));
const connect = token => new BoardClient(url, token);
const denied = (pending, code) => assert.rejects(pending,
    error => error instanceof BoardClientError && error.code === code);

async function exercise() {
    if (phase === "snapshot") {
        const owner = connect(tokens.owner);
        const initial = await owner.getBoard("B17");
        await owner.replaceBoard("B17", first, initial.etag);
        const saved = await owner.getBoard("B17");
        assert.deepEqual(saved.board, first);
        assert.notEqual(saved.etag, initial.etag);
        return saved.etag;
    }
    if (phase === "disconnect") {
        const editor = connect(tokens.editor);
        await editor.replaceBoard("B17", second, tags[0]);
        const local = await editor.getBoard("B17");
        assert.deepEqual(local.board, second);
        assert.notEqual(local.etag, tags[0]);
        const draft = structuredClone(first);
        editor.disconnect();
        await denied(editor.getBoard("B17"), "disconnected");
        await denied(editor.replaceBoard("B17", draft, local.etag), "disconnected");
        assert.deepEqual(local.board, second);
        assert.deepEqual(draft, first);
        // Fresh opt-in with the same credential still works before revocation.
        assert.deepEqual(await connect(tokens.editor).getBoard("B17"), local);
        return local.etag;
    }
    if (phase === "revoked") {
        const editor = connect(tokens.editor);
        await denied(editor.getBoard("B17"), "board_not_found");
        await denied(editor.replaceBoard("B17", first, tags[1]), "board_not_found");
        await denied(connect(tokens.other).getBoard("B19"), "unauthorized");
        const current = await connect(tokens.owner).getBoard("B17");
        assert.deepEqual(current, { board: second, etag: tags[1] });
        return;
    }

    assert.equal(phase, "restored");
    for (const token of Object.values(tokens)) {
        await denied(connect(token).getBoard("B17"), "unauthorized");
    }
    const owner = connect(fresh.owner);
    const reader = connect(fresh.reader);
    const restored = await owner.getBoard("B17");
    assert.deepEqual(restored.board, first);
    assert.deepEqual(await reader.getBoard("B17"), restored);
    await denied(reader.replaceBoard("B17", second, restored.etag), "read_only");
    await denied(connect(fresh.editor).getBoard("B17"), "board_not_found");
    await denied(owner.getBoard("B18"), "board_not_found");
    for (const tag of tags) {
        assert.notEqual(tag, restored.etag);
        await denied(owner.replaceBoard("B17", second, tag), "revision_conflict");
    }
    assert.deepEqual(await owner.getBoard("B17"), restored);
    await owner.replaceBoard("B17", second, restored.etag);
    const saved = await reader.getBoard("B17");
    assert.deepEqual(saved.board, second);
    assert.notEqual(saved.etag, restored.etag);
}

// Only the harness reads the returned tag. Keep bodies and errors out of logs.
exercise().then(tag => process.stdout.write(tag ?? "")).catch(() => {
    console.error("Board recovery client check failed");
    process.exitCode = 1;
});

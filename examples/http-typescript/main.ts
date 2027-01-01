import { BoardClient, BoardClientError, type Board } from "@openvez/board-client";

// Call only when the person chooses to save. Keep their draft outside the client.
export async function save(
    client: BoardClient,
    boardId: string,
    draft: Board,
    reviewedTag: string,
    askToCompare: () => Promise<boolean>,
    confirmReplacement: (local: Board, remote: Board) => Promise<boolean>,
): Promise<"saved" | "kept_local"> {
    const proposal = structuredClone(draft);
    try {
        await client.replaceBoard(boardId, proposal, reviewedTag);
        return "saved";
    } catch (error) {
        if (!(error instanceof BoardClientError) || error.code !== "revision_conflict") throw error;
    }

    if (!await askToCompare()) return "kept_local";
    const latest = await client.getBoard(boardId);
    if (!await confirmReplacement(structuredClone(proposal), latest.board)) return "kept_local";

    // A second conflict goes back to the caller. Each retry needs a new decision.
    await client.replaceBoard(boardId, proposal, latest.etag);
    return "saved";
}

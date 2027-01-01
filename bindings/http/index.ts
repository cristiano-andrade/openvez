import { BoardsApi, Configuration, FetchError, ResponseError } from "./client";
import type { Board } from "./client";
import contract from "./openapi.json";

export type { Board };

const { Board: { example: template }, Revision } = contract.components.schemas;
const revision = new RegExp(Revision.pattern);
const route = contract.paths["/v1/boards/{board_id}"];
const boardIdPattern = new RegExp(route.get.parameters[0].schema.pattern);
const errors = new Map<number, string>();
for (const operation of [route.get, route.put]) {
    for (const [status, response] of Object.entries(operation.responses)) {
        if (Number(status) >= 400 && "content" in response) {
            errors.set(Number(status), response.content["application/json"].example.code);
        }
    }
}

// Compare the wire data with the bundled layout before sending or offering it
// for review. Use the pairs from Rust, never content supplied by another device.
function matchesTemplate(board: Board): boolean {
    return board != null && Object.keys(board).length === Object.keys(template).length
        && board.schema_version === template.schema_version && board.id === template.id
        && board.default_locale === template.default_locale
        && JSON.stringify(board.locales) === JSON.stringify(template.locales)
        && JSON.stringify(board.quick_replies) === JSON.stringify(template.quick_replies)
        && Array.isArray(board.cards) && board.cards.length === template.cards.length
        && template.cards.every(pair => board.cards.some(card =>
            card?.id === pair.id && card.icon === pair.icon && Object.keys(card).length === 2));
}

export class BoardClientError extends Error {
    constructor(readonly code: string, readonly status?: number) {
        super(code);
    }
}

// Never propagate raw headers, transport exceptions or arbitrary server text.
async function failure(error: unknown): Promise<BoardClientError> {
    if (error instanceof ResponseError) {
        const { status } = error.response;
        const body = await error.response.json().catch(() => null);
        if (errors.has(status) && body?.code === errors.get(status)) {
            return new BoardClientError(body.code, status);
        }
        return new BoardClientError("invalid_response", status);
    }
    return new BoardClientError(error instanceof FetchError ? "network_error" : "invalid_response");
}

export class BoardClient {
    #api?: BoardsApi;
    readonly #stop = new AbortController();

    constructor(baseUrl: string, token: string) {
        if (typeof token !== "string" || !/^[a-f0-9]{64}$/i.test(token)) {
            throw new TypeError("invalid_credential");
        }
        let url: URL;
        try {
            url = new URL(baseUrl);
        } catch {
            throw new TypeError("invalid_base_url");
        }
        const local = url.protocol === "http:" && ["127.0.0.1", "[::1]"].includes(url.hostname);
        if ((!local && url.protocol !== "https:") || url.username || url.password || /[?#]/.test(url.href)) {
            throw new TypeError("invalid_base_url");
        }
        this.#api = new BoardsApi(new Configuration({
            basePath: url.href.replace(/\/+$/, ""), accessToken: token, credentials: "omit",
        }));
    }

    disconnect(): void {
        this.#api = undefined;
        this.#stop.abort();
    }

    async #request<T>(boardId: string, send: (api: BoardsApi, options: RequestInit) => Promise<T>): Promise<T> {
        if (!this.#api) throw new BoardClientError("disconnected");
        if (typeof boardId !== "string" || !boardIdPattern.test(boardId)) {
            throw new TypeError("invalid_board_id");
        }
        let result: T;
        try {
            result = await send(this.#api, { redirect: "error", cache: "no-store", signal: this.#stop.signal });
        } catch (error) {
            const reason = await failure(error);
            if (!this.#api) throw new BoardClientError("disconnected");
            throw reason;
        }
        if (!this.#api) throw new BoardClientError("disconnected");
        return result;
    }

    getBoard(boardId: string): Promise<{ board: Board, etag: string }> {
        return this.#request(boardId, async (api, options) => {
            const { raw } = await api.getBoardRaw({ boardId }, options);
            const etag = raw.headers.get("ETag");
            const board: Board = await raw.json();
            if (raw.status !== 200 || !etag || !revision.test(etag) || !matchesTemplate(board)) {
                throw new Error("invalid_response");
            }
            return { board, etag };
        });
    }

    async replaceBoard(boardId: string, board: Board, ifMatch: string): Promise<void> {
        if (typeof ifMatch !== "string" || !revision.test(ifMatch)) throw new TypeError("invalid_revision");
        const snapshot = structuredClone(board);
        if (!matchesTemplate(snapshot)) throw new TypeError("invalid_board");
        return this.#request(boardId, async (api, options) => {
            const { raw } = await api.replaceBoardRaw({ boardId, board: snapshot, ifMatch }, options);
            if (raw.status !== 204) throw new Error("invalid_response");
        });
    }
}

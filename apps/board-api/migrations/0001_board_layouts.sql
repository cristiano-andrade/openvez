BEGIN;

CREATE SCHEMA board_api;

CREATE TABLE board_api.principals (
    id text PRIMARY KEY,
    -- SHA-256 of an operator-issued random token. NULL revokes the credential.
    token_digest bytea UNIQUE CHECK (octet_length(token_digest) = 32)
);

CREATE TABLE board_api.workspaces (
    id text PRIMARY KEY
);

CREATE TABLE board_api.memberships (
    workspace_id text REFERENCES board_api.workspaces ON DELETE CASCADE,
    principal_id text REFERENCES board_api.principals ON DELETE CASCADE,
    PRIMARY KEY (workspace_id, principal_id)
);

CREATE TABLE board_api.boards (
    id text PRIMARY KEY CHECK (id ~ '^[A-Za-z0-9_-]{1,64}$'),
    workspace_id text NOT NULL REFERENCES board_api.workspaces ON DELETE CASCADE,
    revision uuid NOT NULL DEFAULT gen_random_uuid(),
    card_ids text[] NOT NULL,
    UNIQUE (workspace_id, id),
    CHECK (array_ndims(card_ids) = 1 AND cardinality(card_ids) = 6 AND
           card_ids @> ARRAY['music', 'photos', 'water', 'rest', 'something_else', 'more_time'])
);

CREATE TABLE board_api.grants (
    workspace_id text NOT NULL,
    board_id text NOT NULL,
    principal_id text NOT NULL,
    role text NOT NULL CHECK (role IN ('owner', 'editor', 'reader')),
    PRIMARY KEY (board_id, principal_id),
    FOREIGN KEY (workspace_id, board_id)
        REFERENCES board_api.boards (workspace_id, id) ON DELETE CASCADE,
    FOREIGN KEY (workspace_id, principal_id)
        REFERENCES board_api.memberships ON DELETE CASCADE
);

CREATE UNIQUE INDEX one_board_owner ON board_api.grants (board_id) WHERE role = 'owner';

-- PostgreSQL requires UPDATE privileges for row locks. Keep these privileges
-- on the migration role, so the HTTP process cannot change or list grants.
CREATE FUNCTION board_api.lock_access(digest bytea, requested_board text)
RETURNS text
LANGUAGE sql SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
    SELECT COALESCE((
        SELECT g.role
        FROM board_api.grants g
        JOIN board_api.memberships m USING (workspace_id, principal_id)
        WHERE g.principal_id = p.id AND g.board_id = requested_board
        FOR SHARE OF g, m
    ), 'none')
    FROM board_api.principals p
    WHERE p.token_digest = digest
    FOR SHARE OF p
$$;

REVOKE ALL ON FUNCTION board_api.lock_access(bytea, text) FROM PUBLIC;

COMMIT;

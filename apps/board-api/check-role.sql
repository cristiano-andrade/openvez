-- Run as the API login. Check privileges without reading any table rows.
SELECT has_schema_privilege('board_api', 'USAGE')
   AND has_function_privilege('board_api.lock_access(bytea,text)', 'EXECUTE')
   AND has_table_privilege('board_api.boards', 'SELECT')
   AND has_column_privilege('board_api.boards', 'card_ids', 'UPDATE')
   AND has_column_privilege('board_api.boards', 'revision', 'UPDATE')
   AND NOT has_column_privilege('board_api.boards', 'id', 'UPDATE')
   AND NOT has_column_privilege('board_api.boards', 'workspace_id', 'UPDATE')
   AND NOT has_any_column_privilege('board_api.boards', 'INSERT')
   AND NOT has_table_privilege('board_api.boards', 'DELETE, TRUNCATE')
   AND NOT EXISTS (
       SELECT FROM (VALUES ('board_api.principals'), ('board_api.grants'),
                           ('board_api.memberships'), ('board_api.workspaces')) AS protected(name)
       WHERE has_any_column_privilege(name, 'SELECT, INSERT, UPDATE')
          OR has_table_privilege(name, 'DELETE, TRUNCATE')
   )
   AS expected_access;

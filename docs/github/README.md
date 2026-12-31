# Roadmap

Use [issues](https://github.com/cristiano-andrade/openvez/issues) for scope and dependencies. Each [milestone](https://github.com/cristiano-andrade/openvez/milestones) has one parent issue for integration checks. Close it when all children have merged and those checks pass on `main`.

Use two fields when setting up **OpenVez Roadmap**.

- **Priority** — P0 for the core conversation and prerequisites, P1 for the next capabilities, P2 for optional integrations.
- **Status** — Backlog → Ready → In Progress → In Review → Done. Keep a PR in review until it merges. Verify the target branch and record the PR, revision and CI run before marking it done.

## Recovering the original roadmap

[The initial import](CODEX-KICKOFF.md) used [seed.json](seed.json). GitHub holds current progress. Run `python3 docs/github/validate.py` to check the file or append `workspace` to preview one issue. Both commands run offline.

Only import during an explicit recovery. Read every page, including closed issues and milestones, before writing. Match the hidden marker, such as `<!-- openvez:seed:v1:workspace -->`, then check the title and scope. Skip ambiguous matches. Preserve edits, assignments and workflow state.

Use numeric database IDs for native sub-issues and blocked-by links. Only `blockedBy` defines prerequisites. Add each issue to the project by node ID and use the returned item ID to set fields on new items. Inspect existing links before adding any. After a timeout, read back before retrying.

Compare the result with the original counts and repeat the check in read-only mode. A complete import proposes no new resources.

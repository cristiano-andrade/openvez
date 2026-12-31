# OpenVez Roadmap

[Run the Codex kickoff](CODEX-KICKOFF.md) · [Import specification](seed.json) · [Contributor guide](../../CONTRIBUTING.md)

Use one GitHub Project v2 under the personal owner of this repository. Link it to this repository. GitHub Issues owns scope, relationships and milestones. OpenVez Roadmap owns Status and Priority. The JSON is a one-time input for setup and recovery. It never tracks ongoing work or overrides a contributor's later changes.

| Milestone | Verification goal | Parent + children |
| --- | --- | --- |
| v0.1.0 — Foundation | A pure Rust conversation with a bilingual board | 1 + 4 |
| v0.2.0 — Talk offline | One complete conversation after an offline reload | 1 + 7 |
| v0.3.0 — Native SDKs | Installed consumers agree on the same examples | 1 + 5 |
| v0.4.0 — Self-hosted API | Optional board sharing with safe conflicts | 1 + 4 |

These are proposed scope boundaries, without deadlines. The final milestone includes a decision on whether to enable sharing. It does not enable sharing by default.

## Import contract

Run `python3 docs/github/validate.py` locally to check the plan. Run `python3 docs/github/validate.py workspace` to preview an issue. Neither command changes GitHub. Use authenticated GitHub tooling for the actual import.

- Search all pages and states for an existing marker, then compare title and scope. For a new issue insert `<!-- openvez:seed:v1:workspace -->`, replacing `workspace` with its exact seed ID. Never put the ID, priority or milestone into the title. Preserve matching human edits. Do not guess on ambiguous matches.
- Map `summary` to **Summary**, `behavior` to **Expected behavior**, `acceptance` to checkboxes under **Acceptance criteria**, `tests` to **Tests**, and `outOfScope` to **Scope boundaries**. Under **Dependencies**, link the real parent and direct blockers where present. Under **Delivery**, record the PR, tested revision and CI evidence as they become available. Never invent URLs or pre-check boxes.
- Use the actual milestone number when creating each issue. Apply the named labels. Store a transient map from key to issue number, numeric database ID, GraphQL node ID and URL. On retry, reconstruct it from GitHub. Re-read any ambiguous write before retrying.
- For each `parent`, add a [native sub-issue](https://docs.github.com/en/rest/issues/sub-issues) on the parent using the child's numeric database ID. For each `blockedBy` dependency, add a [blocked-by relationship](https://docs.github.com/en/rest/issues/issue-dependencies) on the dependent issue using the prerequisite's database ID. Query existing edges before adding. A parent is a delivery check, never an implicit blocker.
- Add the issue node to the Project once and use the returned Project item ID to update its single-select fields. Look up the actual field and option IDs. Preserve existing progress. If a field or link operation is unavailable, report the exact unapplied change and any direct links without duplicating cards.
- Verify 4 milestones, 10 seed labels, 4 parents, 20 children, 26 dependencies and 24 Project items for this seed. Confirm each link by ID. Additional unrelated work is outside the count. A second inspection must propose no duplicate creates.

## Workflow

P0 covers the essential conversation or a prerequisite. P1 covers the next capability. P2 covers explorations and optional integrations. Move work through **Backlog → Ready → In Progress → In Review → Done**. Only `workspace` starts Ready. At kickoff, limit active implementation to that one child. Close parents only after their children and integrated acceptance checks pass on the target branch.

See [GitHub Projects](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/using-the-api-to-manage-projects) and the [milestone API](https://docs.github.com/en/rest/issues/milestones). Check project-level access separately from repository write access.

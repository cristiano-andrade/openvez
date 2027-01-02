"""Check the one-time planning input offline and optionally preview an issue."""

import json
import re
import sys
from collections import Counter
from graphlib import TopologicalSorter
from pathlib import Path


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def index(rows, key):
    result = {row[key]: row for row in rows}
    require(len(result) == len(rows) and all(result), f"duplicate or empty {key}")
    return result


def validate(seed):
    project = seed["project"]
    milestones = index(seed["milestones"], "id")
    labels = index(seed["labels"], "name")
    issues = index(seed["issues"], "id")
    index(seed["issues"], "title")
    require(project["title"] == "OpenVez Roadmap", "unexpected project")
    require(
        project["statuses"] == ["Backlog", "Ready", "In Progress", "In Review", "Done"], "statuses"
    )
    require(project["priorities"] == ["P0", "P1", "P2"], "priorities")
    require(len(milestones) == 4 and len(labels) == 10 and len(issues) == 24, "seed counts")
    for label in labels.values():
        require(re.fullmatch(r"[0-9A-F]{6}", label["color"]), label["name"])
    parents = Counter()
    graph = {}
    for key, issue in issues.items():
        require(re.fullmatch("[a-z][a-z0-9-]*", key), key)
        for field in ("title", "summary", "behavior", "outOfScope"):
            require(issue[field].strip(), f"{key} missing {field}")
        for field in ("tests", "acceptance", "labels"):
            values = issue[field]
            require(isinstance(values, list) and values and all(v.strip() for v in values), key)
        require(set(issue["labels"]) <= labels.keys(), key)
        require(issue["priority"] in project["priorities"], key)
        require(issue["status"] == ("Ready" if key == "workspace" else "Backlog"), key)
        milestone = issue["milestone"]
        require(milestone in milestones, key)
        parent = issue["parent"]
        if parent is None:
            parents[milestone] += 1
        else:
            require(
                issues[parent]["parent"] is None and issues[parent]["milestone"] == milestone, key
            )
        needs = issue["blockedBy"]
        require(len(needs) == len(set(needs)), key)
        require(all(dep in issues and issues[dep]["parent"] for dep in needs), key)
        graph[key] = needs
    require(parents == Counter({key: 1 for key in milestones}), "parent count")
    require(issues["workspace"]["priority"] == "P0" and not graph["workspace"], "first issue")
    require(sum(map(len, graph.values())) == 26, "dependency count")
    tuple(TopologicalSorter(graph).static_order())
    return issues


def preview(issue, issues):
    key = issue["id"]
    print(f"# {issue['title']}\n\n<!-- openvez:seed:v1:{key} -->")
    for title, field in (
        ("Summary", "summary"),
        ("Expected behavior", "behavior"),
        ("Acceptance criteria", "acceptance"),
        ("Tests", "tests"),
        ("Scope boundaries", "outOfScope"),
    ):
        print(f"\n## {title}\n")
        if isinstance(issue[field], list):
            for line in issue[field]:
                print(("- [ ] " if field == "acceptance" else "- ") + line)
        else:
            print(issue[field])
    print("\n## Dependencies\n")
    if issue["parent"]:
        print("- Parent — " + issues[issue["parent"]]["title"])
    for blocker in issue["blockedBy"]:
        print("- Blocked by — " + issues[blocker]["title"])
    if not issue["parent"] and not issue["blockedBy"]:
        print("Verify all linked sub-issues together.")
    print("\n## Delivery\n\nRecord the pull request, revision and CI results after validation.")


if __name__ == "__main__":
    data = json.loads(Path(__file__).with_name("seed.json").read_text(encoding="utf-8"))
    items = validate(data)
    if len(sys.argv) == 1:
        print("OK: 4 milestones, 10 labels, 4 parents, 20 children, 26 acyclic dependencies")
    elif len(sys.argv) == 2 and sys.argv[1] in items:
        preview(items[sys.argv[1]], items)
    else:
        sys.exit("Usage: python3 docs/github/validate.py [issue-id]")

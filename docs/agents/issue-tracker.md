# Issue tracker: GitHub

Issues and specs for this repo live as GitHub issues. Use the `gh` CLI for all operations.

## Conventions

- **Create an issue**: `gh issue create --title "..." --body-file <file>`. Use a body file, not inline bodies.
- **Read an issue**: `gh issue view <number> --json number,title,body,labels,comments`.
- **List issues**: `gh issue list --state open --json number,title,labels`.
- **Make an issue a sub-issue of a parent**: `gh issue create --parent <parent> ...` or `gh issue edit <parent> --add-sub-issue <child>` (gh 2.94+).
- **Blocking**: GitHub's native issue dependencies: `gh issue create --blocked-by <n>,<n> ...` or `gh issue edit <child> --add-blocked-by <blocker>` (gh 2.94+). Where unavailable, a `Blocked by: #<n>` line at the top of the body. A ticket is unblocked when every blocker is closed.
- **Count open blockers**: `gh api repos/fulopjoz/dejvice-valley/issues/<n> --jq .issue_dependencies_summary.blocked_by` (0 = startable).
- **Comment / label / close**: `gh issue comment`, `gh issue edit --add-label`, then `gh issue close` after the closing explanation comment.
- **When a skill says "publish to the issue tracker"**: create a GitHub issue, labeled `ready-for-agent`.

Infer the repo from `git remote -v`; `gh` does this automatically inside the clone.
File issues only into this repo (`fulopjoz/dejvice-valley`). Never file into upstream repos (e.g. `tigerjpeg/berkeley-valley` or `mattpocock/skills`).

## Pull requests as a triage surface

PRs as a request surface: **no**.

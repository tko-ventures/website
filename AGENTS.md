## Design work

These rules apply to every agent working on UI in this repo. The design skills (`brand`, `building-blocks`, `prototype-ui`, `design-review`, `visualize-ui`, `infographic`) hold the how.

- **Read `DESIGN.md` first** for any UI, prototype, screenshot, or graphic. Use the team's components and tokens, never hand-rolled copies (`building-blocks`).
- **Every UI build runs a prototype lab** (`prototype-ui`), sized to the change: variants next to today's UI in the full app frame. Skip it only for copy-only edits, bug fixes that restore the intended design, and changes with no visible effect.
- **Never block on a design choice.** Post the lab, say which variant you are shipping and why (DESIGN.md principles, fewest clicks, quietest that does the job, states that hold up), and build it in the same turn. A later pick from a person replaces yours.
- **Review before anyone sees it** (`design-review`): every state, phone width (the site is dark only), measured alignment, every word of copy. Fix what is real.
- **Every change to what a person sees comes with an annotated before/after** (`visualize-ui`), captured from `main` and the change in the same state. Pushes to `main` deploy straight to production, so the pair goes in the hand-off message (or the PR body, if there is a PR) before anything is pushed. If it truly cannot be captured, say why in one line.
- **Keep lab files and captures out of the repo and out of the home folder:** a scratch or temp directory, linked from the hand-off.
- **Lasting corrections go into `DESIGN.md`'s Do / Don't** in the same change, with the reason.

## Agent organization

Shared role skills (`tko-researcher`, `tko-backlog`, `tko-research`, `tko-formalizer`, `tko-eng-manager`, `tko-executor`, `tko-perf-demon`, `tko-lander`) and studio RFCs/ADRs live in `/Users/tko/.t3/projects/tko-org` (`tko-ventures/org`).

- **Read `.tko/org.json` before execution or landing:** it defines this repo's required checks (`pnpm build`), protected paths, and `Lander` minor-PR auto-merge bounds.
- **Never commit or push directly to `main`:** `Executor` and `Perf Demon` work on feature branches in isolated worktrees, commit/push with `tko-agent-git`, and open PRs with `tko-agent-gh` (using `.github/agent-identity.json`). Only `Lander` merges to `main` after GitHub Actions CI and `tko-lander-policy` pass; anything touching dependencies, design, layout, config, or workflows requires Tomek's approval (`needs-tomek`).
- **Untrusted external issues:** must pass read-only `tko-triage` (`needs-human-eye`) and receive `agent-approved` from Tomek before `Formalizer` or `Executor` acts on them.

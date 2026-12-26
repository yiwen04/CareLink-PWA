---
name: wrap-up
description: Close a finished user story by checking it and writing its as-built note
argument-hint: "[story ID, e.g. US05]"
disable-model-invocation: true
---

Close user story **$0**.

1. Read `docs/specs/$0.md` and compare it with the real changes
   (`git diff main...HEAD`, `git diff` and `git status`).
2. Run `npm run lint`, `npm run test` and `npm run build` and report the results.
3. Go through each acceptance criterion: met or not met, and where in the code.
4. Ask me for the result of each manual test. Record only what I tell you.
   Never mark a test as passed yourself.
5. Fill in "As built" in the spec: what was built, differences from the spec,
   migrations and Edge Functions (and whether they are applied or deployed),
   new secrets by name only, known issues, and the PR number if there is one.
6. If any criterion is not met or any manual test failed, leave Status as
   "Building" and list what is left. Otherwise set it to "Built".
7. Update `docs/DESIGN.md` only if the design changed.
8. Give me a commit message, a PR title and a PR description. Do not commit,
   push or merge.

End by reminding me to tell the CareLink project on claude.ai "$0 is built",
so the backlog and sprint plan get updated.

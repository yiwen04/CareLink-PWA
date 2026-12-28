---
name: build-story
description: Build one user story from its spec in docs/specs, one step at a time
argument-hint: "[story ID, e.g. US05]"
disable-model-invocation: true
---

Build user story **$0** from its spec.

## 1. Check first (change nothing yet)

1. Read `docs/specs/$0.md`. If it does not exist, stop and tell me to plan the
   story in the CareLink project on claude.ai first.
2. If its Status is not "Ready to build" or "Building", or "Open questions" is
   not empty, stop and list what is missing.
3. Run `git status` and `git branch --show-current`. If I am on `main` or have
   unrelated uncommitted changes, stop and give me the PowerShell commands to
   fix it. Use the branch name from the spec.
4. Read the existing code the spec touches. If the spec does not match the
   code, tell me before going on.

## 2. Show the plan and wait

List the build steps, the files each one adds or changes, and any difference
from the spec. Wait for my OK. If some build steps are already ticked in the
spec, continue from the first one that is not.

## 3. Build one step at a time

For each build step in the spec:

1. Say in one or two beginner-friendly sentences what you will do.
2. Do only that step. Add Vitest tests for non-trivial logic.
3. Run `npm run lint`, `npm run test` and `npm run build`. Fix failures that
   this step caused; report any that were there before.
4. Tick the step in the spec and tell me what to check by hand.
5. Wait for my OK before the next step.

## Rules

- Stop and ask before any critical choice: a scope change, a new package, a
  change to RLS or access rules, deleting data, or anything the spec leaves open.
- Never commit, push or merge. Suggest a commit message; I run the commands.
- Write migrations as files. Do not apply them to Supabase or deploy an Edge
  Function until I say yes to that specific action.
- Use fake data only: no real slips, receipts, donor details or children.

When every step is ticked, show me the manual tests from the spec and tell me
to run `/wrap-up $0` once they pass.

---
name: build-story
description: Build one user story from its spec in docs/specs in one go, stopping only for risky things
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
4. Read the existing code the spec touches. List small mismatches in the plan
   and fix them as you go. Stop only for the risky things listed below.

## 2. Show a short plan, then start

List the build steps, the files they change, and any difference from the spec.
Do not wait for my OK unless something in "Stop and ask" applies. If some build
steps are already ticked in the spec, continue from the first one that is not.

## 3. Build everything in one go

1. If the story needs a migration, write that file **first**, then stop once. I
   have it tested on a throwaway database and apply it to the live project
   myself. Continue when I say it is applied.
2. Then do all the other steps in order, without waiting between them.
3. After each step run `npm run lint`, `npm run test` and `npm run build`. Fix
   what the step broke before going on, and tick the step in the spec.
4. Add Vitest tests for non-trivial logic.
5. At the end, check the screens at 375, 768, 1024 and 1440px with made-up data.
   Leave no test files or screenshots behind.

## Stop and ask (the risky things)

- Anything on the live Supabase project: migrations, SQL, secrets, or deploying
  an Edge Function. This includes a transaction that is rolled back.
- A change to RLS, access rules, login or who can see personal data.
- Deleting or overwriting data or stored files.
- Money: how amounts, totals or payments are worked out, if the spec does not say.
- Sending real emails or messages.
- A new package, or a new outside service.
- The spec is wrong, or leaves open a choice that changes what users see or do.
- A test fails and you cannot find the cause.

For anything else, choose the simplest option that fits the spec and
`docs/DESIGN.md`, carry on, and list it at the end.

## Rules

- Never commit, push or merge. I run those commands.
- Use fake data only: no real slips, receipts, donor details or children.

## When it is finished

Tell me: what you built, the choices you made, anything different from the spec,
files changed, test results, what you could not check, the commit message and
the PowerShell commands.

When every step is ticked, show me the manual tests from the spec and tell me
to run `/wrap-up $0` once they pass.

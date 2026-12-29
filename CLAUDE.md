# CareLink PWA

## Stack

React + Vite + Tailwind + vite-plugin-pwa · Supabase (DB, Auth, Storage,
Realtime, Edge Functions) · Vercel · Vitest (unit) · Cypress (E2E)
Node: team-agreed LTS (pin in `.nvmrc` and `"engines"` in package.json;
must match the Node version set in Vercel project settings)
Shell: Windows PowerShell — give PowerShell commands, not bash.

## Commands

- `npm run dev` / `npm run build` / `npm run preview`
- `npm run test` (Vitest, add `"test": "vitest run"` to package.json) · `npx cypress run` (E2E)
- `npm run lint` and `npm run build` must pass before any commit.
- Test PWA behavior with `build` + `preview`, never `dev`
  (the service worker is not reliable in dev mode).

## Security (non-negotiable)

- Never commit `.env`. Only `VITE_`-prefixed vars reach the browser, and the
  only Supabase key allowed in frontend code is the anon/publishable key.
- Never put `service_role` or the Gemini API key in the frontend.
  Gemini is called only from a Supabase Edge Function, with the key stored
  as a Supabase secret.
- Edge Functions must verify the caller's JWT and role (admin/staff only)
  before calling Gemini, so the free quota cannot be abused.
  Agreed exception (US03): `read-slip` may also be called by anonymous
  donors, but only for a row whose `slip_read_status` is 'pending'. Each
  read moves it to 'done' or 'failed', so a donor can trigger at most one
  Gemini call per pledge/subscription. Donors get only `{ ok: true }` back,
  never the extracted data. Don't widen this to other functions or states.
- Every table gets Row Level Security enabled, with policies written in the
  same migration that creates the table.
- Never disable RLS to "make it work". Fix the policy.
- Roles (admin, staff, donor) live in a `profiles` table (or app_metadata),
  never in user-editable metadata. RLS policies check this role.
- Only the wishlist is readable by anonymous visitors. Everything else
  requires login.
- Payment slips and receipts go in a private Storage bucket, accessed via
  signed URLs, with bucket policies written in a migration.
- Payments are bank transfer / DuitNow QR only. Never collect or store card
  numbers. Store only what a donation record needs (PDPA).
- No real children's names or identifiable photos in the app, the repo or
  test data. Use placeholders.

## Supabase

- All schema changes go in `supabase/migrations/` as SQL files, never
  by clicking in the dashboard only.
- Keep one shared client in `src/lib/supabase.js`. Do not create new clients.
- Free tier: projects pause after about 1 week of inactivity, so keep it
  warm before demos. Keep Storage uploads small.
- Always unsubscribe Realtime channels in the `useEffect` cleanup.

## PWA

- Use `registerType: 'autoUpdate'` (or prompt) deliberately and document the choice.
- Manifest needs 192/512 icons plus a maskable icon.
- Never cache Supabase auth or private API responses in the service worker.
  Default: cache static assets only.
- Sprint 3 offline exception: the public wishlist GET may use a
  NetworkFirst strategy. Nothing authenticated is ever cached.
- Check installability with Lighthouse before each sprint demo.

## Design

- Follow `docs/DESIGN.md` for colours, fonts, logo, header, page titles,
  buttons and cards on the public side. Update it when the design changes.
- Admin pages keep their own style unless the task says otherwise.

## Code conventions

- Functional components and hooks only. One component per file.
- Tailwind utilities only, no custom CSS unless unavoidable. Mobile-first.
- Data fetching in hooks (`src/hooks/`), not inline in components.
- Always handle loading, error, and empty states.

## Testing

- Vitest for logic, hooks, utils. Cypress for key user flows only
  (wishlist CRUD, subscription selection, slip upload, admin approval).
- Add a test for every bug fix and for any non-trivial logic.
- Use `data-cy` attributes for selectors, never CSS classes.
- Cypress tests use a separate test user (ideally a separate Supabase
  project) and never touch real data.

## Deployment

- Vercel env vars are set in the Vercel dashboard, not in the repo.
- Add a `vercel.json` SPA rewrite so deep links don't 404.
- Never push directly to `main`: use a branch and a PR.
- Vercel Hobby deploys from Yi Wen's account: confirm teammates' PRs get
  preview builds, otherwise Yi Wen deploys after merge.

## Working style

- Explain new concepts in beginner-friendly terms.
- Ask before adding a new dependency (Vitest, Cypress, Tailwind and
  vite-plugin-pwa are already approved).
- Make small, focused commits with clear messages.

## Workflow: plan in claude.ai, build here

- Stories are planned in the CareLink project on claude.ai. Each one has a spec
  in `docs/specs/USxx.md`. The spec is the source of truth for scope.
- `/build-story USxx` builds a spec in one go. `/wrap-up USxx` closes it.
- **Check with me only on risky things; do the rest in one go** (Yi Wen, 29 Dec
  2026). Risky: the live Supabase project, access rules, login, personal data,
  deleting data, how money is worked out, sending real emails, new packages or
  services, and choices the spec leaves open. For anything else, decide, carry
  on, and list it at the end.
- Do not change the scope here. If the spec is wrong or unclear, stop and ask.
- Do not commit, push or merge. Suggest the message and commands instead.
- **When a user story is done, the product backlog and sprint plan must be
  updated.** Done means: PR merged, manual tests recorded and passed, and live
  on Vercel. Both files live in the CareLink project on claude.ai, not in this
  repo, so do not make copies here. Give me a short message to paste there:
  story ID, done date, PR number, what changed from the spec, known issues.
  Do not start the next story until I say they are updated.
- Manual test scripts replace Cypress (team decision, 17 Nov 2026). Where this
  file mentions Cypress, use the "Manual tests" table in the spec instead.

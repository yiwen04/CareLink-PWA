# CareLink PWA

A web app for a special children's care home in Johor Bahru, Malaysia. Donors see what the home needs, give without messaging the staff, and can see how the money is used. Admins check every donation.

**Live app:** https://carelink-pwa.vercel.app

University project by team G8 BuggOFF, Universiti Teknologi Malaysia (UTM), for Pertubuhan Kebajikan dan Penjagaan Kanak-Kanak Kurang Upaya Negeri Johor.

## What it does

**Donors**
- See the live wishlist, and pledge money or offer to send an item
- Give monthly as a Kids Hero and earn badges
- Log in with an email code to see past donations and download e-receipts

**Admins**
- Check and confirm donations, with AI reading the transfer slips
- Track monthly Kids Heroes payments
- Upload expense receipts, with AI filling in the details
- See an overview, and download a monthly report as a PDF

The app can be installed on a phone or computer from the browser.

## Built with

React, Vite and Tailwind CSS, Supabase (database, login, file storage, Edge Functions), Gemini (reading slips and receipts), Brevo (emails) and Vercel (hosting).

## Run it on your computer

You need Git and Node.js (LTS version). The commands are for Windows PowerShell.

```powershell
git clone https://github.com/yiwen04/CareLink-PWA.git
cd CareLink-PWA
npm install
Copy-Item .env.example .env
```

Open `.env` and add the Supabase URL and publishable key. Ask Yi Wen for them privately. Then:

```powershell
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Runs the app while you work on it |
| `npm run lint` | Checks the code style |
| `npm run test` | Runs the automated tests |
| `npm run build` | Makes the version that goes live |
| `npm run preview` | Runs the built version. Use this to test installing the app |

`npm run dev` uses the live Supabase project, so use fake data only.

## Rules

- Never push to `main`. Use a branch and a pull request.
- Lint, tests and build must pass before a commit.
- Never commit `.env` or any secret key.
- Database changes go in `supabase/migrations/`, with access rules in the same file.
- No real children's names or photos, and no real donor details, in the code or tests.

The full rules are in [CLAUDE.md](CLAUDE.md).

## Where things are

| Folder or file | What is in it |
|---|---|
| `src/` | The app |
| `supabase/` | Database migrations and Edge Functions |
| `docs/specs/` | One spec for each story since Sprint 3, with its test results |
| `docs/tests/` | AI accuracy results |
| `docs/DESIGN.md` | Colours, fonts and layout rules |

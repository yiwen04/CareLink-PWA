# CareLink design guide

The style for the **public (donor) side** of CareLink: a clean, quiet, "luxury
brand" look (think Saint Laurent / Gucci headers). Follow this for every new
page or fix so the app stays consistent.

Surfaces use an iOS-style **"Liquid Glass"** look: frosted glass cards over one
fixed lavender-to-cream gradient. The **admin side** (`AdminLayout` and admin
pages) shares the gradient and glass surfaces, but keeps its own navy top bar.

---

## 1. Colours

All colours are tokens in [`src/index.css`](../src/index.css) (`@theme`). Use the
token classes (`text-brand`, `bg-page`…). **Don't add new colours and don't use
hex values in components.**

| Token | Hex | Use for |
|---|---|---|
| `brand` | `#2A2A6E` | Navy. Headings, wordmark "Care", header icons, active dot |
| `primary` | `#36368C` | Filled buttons, progress bar fill, links, selected states |
| `ink` | `#1B1B33` | Body text, card titles |
| `muted` | `#54546E` | Descriptions, helper text, secondary labels (grey-navy, not full navy) |
| `page` | `#F3F0FB` | Old page background. Now only used for small fills (category chip); pages show the gradient instead |
| `accent` | `#E8E4F6` | Soft lavender fills (active drawer link, info boxes) |
| `line` | `#DDD8EE` | Card borders, dividers, empty progress bar |
| `highlight` | `#FACC15` | Yellow accent: Kids Heroes box border, selected tier. **Never as text on white** (only 1.53:1 contrast) |
| `highlight-dark` | `#AA8B0E` | Darker version of the same yellow (3.28:1). **Only** for "Link" in the wordmark |
| `urgent-bg` / `urgent-text` | | URGENT pill, error boxes |
| `needed-bg` / `needed-text` | | NEEDED pill |

Contrast rule: text must be at least 3:1 on its background (4.5:1 for small
body text). Check before using a colour for text.

## 2. Fonts

Loaded from Google Fonts in [`index.html`](../index.html).

| Tailwind class | Font | Weights | Use for |
|---|---|---|---|
| `font-display` | Plus Jakarta Sans | 600, 700, 800 | Wordmark, page titles, section titles, buttons |
| `font-sans` (default) | Inter | 400, 500, 600 | Everything else: body, descriptions, cards, forms |

If you need a new weight, add it to the Google Fonts link first.

## 3. Logo and wordmark

- Logo image: `/logo-mark.png`, **40px** (`h-10 w-10 object-contain`), `alt=""`
  because the wordmark next to it already says the name.
- Wordmark: always use the [`<Wordmark />`](../src/components/Wordmark.jsx)
  component, never type "CareLink" by hand in a heading.
  - "Care" is `text-brand`, "Link" is `text-highlight-dark`
  - `font-display text-2xl font-extrabold tracking-tight`
- Logo and wordmark sit side by side with `gap-2`, and tapping them goes to `/`.

## 4. Layout

- Mobile-first. Page content sits in `mx-auto max-w-md px-4 py-6`, set once in
  [`Layout.jsx`](../src/components/Layout.jsx), so pages don't add their own side padding.
- Background: one fixed gradient behind every page, donor and admin
  (`linear-gradient(160deg, #D6D0F7 0%, #ECE8FA 45%, #FFF3CF 100%)`). It is the
  `app-background` div in [`App.jsx`](../src/App.jsx), not a page class: it's a
  `position: fixed` layer because `background-attachment: fixed` is buggy on iOS Safari.
  **Don't put `bg-page`, `bg-white` or any solid background on page wrappers**, or
  the gradient gets covered.

### Glass surfaces

Defined once in [`src/index.css`](../src/index.css) as Tailwind `@utility` classes.

| Class | Use for |
|---|---|
| `glass` | Cards, wishlist items, tier options, admin rows, admin bottom nav |
| `glass-strong` | Bottom sheets, side drawer, forms (whiter, so text stays readable) |
| `glass-input` | Text inputs inside sheets and forms (16px corners). Add `border border-line` |

- Corners: cards `rounded-[22px]`, sheets/drawer/form panels `rounded-[32px]`.
- Fallbacks are built in: without `backdrop-filter` support, or with
  "Reduce transparency" turned on, glass becomes solid white (92%).
- Selected or warning states use an **outline**, not a border or ring (glass
  already sets the border and shadow):
  `outline-2 -outline-offset-1 outline-primary` (or `outline-highlight`, `outline-urgent-text`).
- **Buttons are never glass.** Status pills keep their own colours.
- The header is never glass (see below).
- Must fit at **375px** wide with nothing wrapping or scrolling sideways.
- Tap targets are at least **44×44px** (`h-11 w-11`).

### Header (public)

One row: `[logo + wordmark] ........ [Crown] [Cart] [Menu]`

- `flex justify-between px-4 py-2`, sitting straight on the gradient:
  **no background, no border, no blur, no shadow.**
- **Not sticky.** It scrolls away with the page.
- Icons from `lucide-react`: `size={22} strokeWidth={1.75}`, `text-brand`.
  **No border, no box, no background.** Each is in a 44×44 tap area, `gap-1` between them.
- The current page's icon gets a small navy dot underneath
  (`absolute bottom-1.5 h-1 w-1 rounded-full bg-brand`).
- Every icon-only button needs an `aria-label`.

### Drawer menu

- Slides in **from the right** (`right-0 animate-slide-in-right`),
  `glass-strong w-64 rounded-l-[32px] p-4`, with a `bg-black/30` backdrop.
  Tapping the backdrop closes it.
- Heading is `<Wordmark />`, not "Menu".
- Order: Wishlist · Kids Heroes · (My latest pledge / My Kids Hero badge, if
  saved on this device) · My donations · divider (`border-t border-line`) · Admin.
- Active link: `bg-accent font-semibold text-primary`; others `text-muted`.

### Bottom sheets

Use [`<BottomSheet />`](../src/components/BottomSheet.jsx) for pop-up steps
(confirm, checkout, custom amount). Don't build new modals. It is
`glass-strong` with `rounded-t-[32px]` and a small grab handle at the top.

### Admin bottom nav

A floating `glass` pill (`rounded-full`), inset `inset-x-4` from the sides and
lifted above `env(safe-area-inset-bottom)`. The active tab gets `bg-white/70`.
Donor pages have **no** bottom nav.

## 5. Page titles

Every public page starts with
[`<PageTitle title="…" description="…" />`](../src/components/PageTitle.jsx).
No coloured banners.

- Title: `font-display text-2xl font-semibold uppercase tracking-[0.3em] text-brand`, centred.
  Write the title in normal case in code ("Kids Heroes"); the class makes it uppercase.
- Description: `text-sm text-muted`, centred, `max-w-xs mx-auto mt-2`. One short sentence.
- Spacing: `pt-1 pb-6`. Keep the top small, because the page already has `py-6`
  (we tried `pt-8` and the gap under the header was too big).

## 6. Components

| Thing | Classes |
|---|---|
| **Card** | `glass rounded-[22px] p-4` |
| **Section title in a card** | `font-display text-sm font-semibold uppercase tracking-widest text-brand` |
| **Primary button** | `w-full rounded-full bg-primary py-3 font-display text-sm font-semibold uppercase tracking-widest text-white disabled:opacity-50` (solid, never glass) |
| **Secondary button** | same, but `border-2 border-primary text-primary` (no fill) |
| **Status pill** (URGENT / NEEDED) | `rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide` + the pill colours |
| **Category chip on a card** | `<ItemTypeChip />` |
| **Progress bar** | track `h-2.5 rounded-full bg-line`, fill `bg-primary`, text below `text-sm text-muted` |
| **Form field** | `<FormField />`; label `font-semibold text-ink`, errors `text-urgent-text`; input `glass-input border border-line px-4 py-3` |

Button text: write it in normal case in code ("Become a Kids Hero"); the
classes make it uppercase.

## 7. Wording

- Short and warm. One sentence for page descriptions.
- Progress: `3 / 5 pledged · 2 left`; leave out "· N left" when fully pledged
  (`progressLabel()` in `src/utils/pledgeLimits.js`).
- Page titles: one or two words (WISHLIST, KIDS HEROES).
- No real children's names or photos (see CLAUDE.md).

## 8. Rules of thumb

- Tailwind classes only. New animations go in `@theme` in `src/index.css`.
- Reuse the existing components (`PageTitle`, `Wordmark`, `BottomSheet`,
  `FormField`, `ItemTypeChip`) before making new ones.
- Always design the loading, error and empty states too.
- Check at 375px in DevTools before every PR.

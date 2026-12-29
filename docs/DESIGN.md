# CareLink design guide

The style for the whole app since US15 (Sprint 3): large left-aligned titles,
solid navy and white panels, and one soft lavender-to-cream gradient behind
everything. Follow this for every new page or fix so the app stays consistent.

**Same style, different layout.** Phone and computer share colours, type and
parts, but the computer version is not a stretched phone page.

| Size | From | Header and menus |
|---|---|---|
| Phone | 0 | Phone |
| Tablet | `md` (768px) | Phone, with wider content |
| Computer | `lg` (1024px) | Computer. `xl` (1280px) only adds room |

---

## 1. Colours

All colours are tokens in [`src/index.css`](../src/index.css) (`@theme`). Use the
token classes (`text-brand`, `bg-accent`…). **Don't add new colours and don't use
hex values in components.**

| Token | Hex | Use for |
|---|---|---|
| `brand` | `#2A2A6E` | Navy. Titles, navy panels, admin menus, button hover |
| `primary` | `#36368C` | Filled buttons, progress bars on white, links, selected states |
| `ink` | `#1B1B33` | Body text |
| `muted` | `#54546E` | Helper text, labels |
| `accent` | `#E8E4F6` | Soft lavender boxes, quiet pills, light text on navy |
| `line` | `#DDD8EE` | Dividers, empty progress bar, light text on navy |
| `page` | `#F3F0FB` | Old page background. Avoid in new work |
| `highlight` | `#FACC15` | Yellow on navy: progress bars, the banner button, key numbers. Also the outline of the Kids Heroes amount box. **Never as text on white** |
| `highlight-dark` | `#AA8B0E` | **Only** for "Link" in the wordmark |
| `urgent-bg` / `urgent-text` | | Urgent, mismatch, failed, errors, "can't be undone" buttons |
| `needed-bg` / `needed-text` | | Needed, pending, not read, waiting count |

Good news (confirmed, match, sent) uses `bg-green-100 text-green-800`.
Text must be at least 4.5:1 on its background (3:1 for large text).

## 2. Type

| Tailwind class | Font | Use for |
|---|---|---|
| `font-display` | Plus Jakarta Sans (600, 700, 800) | Titles, section titles, buttons, large amounts |
| `font-sans` (default) | Inter (400, 500, 600) | Everything else |

- **Nothing smaller than 14px** (`text-sm`). No `text-xs`, except the labels and
  counts in the admin phone menu (12px).
- **Normal case.** No spaced capitals in titles or buttons.

| Text | Phone | Computer | How |
|---|---|---|---|
| Page title | 52px | 64px | `<PageTitle title description />`. Kids Heroes keeps its own two-line 88px title |
| Title that is a sentence ("Thank you, …!") | 38px | 64px | `<PageTitle sentence title description />` |
| Admin page title | 34px | 40px | `font-display text-[34px] font-extrabold leading-[1.1] tracking-[-0.03em] text-brand lg:text-[40px]` |
| Section title | 20px | 20–36px | `font-display text-xl font-bold tracking-[-0.02em] text-brand` |

Titles are left-aligned. On a computer, the `PageTitle` description sits to the
right of the title. With `sentence` it stays below.

## 3. Logo and wordmark

- Image: `/logo-mark.png`, 40px, `alt=""` (the name is next to it).
- Always use [`<Wordmark />`](../src/components/Wordmark.jsx) on light backgrounds.
- On navy (admin): the logo on a white rounded tile, "CareLink" in white.

## 4. Donor frame

Set once in [`Layout.jsx`](../src/components/Layout.jsx), so pages don't add
their own side padding.

- **Width:** 448px on a phone, 768px on a tablet, 1280px on a computer. Side
  padding 20px, or 40px at `lg`.
- **Background:** the `app-background` layer in [`App.jsx`](../src/App.jsx).
  Don't put a solid background on a page wrapper, or the gradient gets covered.
- **Header, phone and tablet:** logo, then crown, cart and menu icons in 44px
  tap areas. A small navy dot marks the current page.
- **Header, computer:** logo, text links (underline on the current page), and
  the filled "Become a Kids Hero" button. The links are the same for everyone:
  Wishlist, Kids Heroes and My donations.
- The header has no box, blur or shadow, and scrolls away with the page.
- **Drawer** (phone and tablet): slides in from the right, `glass-strong`.
  Admin is at the bottom, after a divider.
- **Footer** (computer only): one small row with the Admin link.

## 5. Admin frame

Set once in [`AdminLayout.jsx`](../src/components/AdminLayout.jsx).

- **Computer:** a navy sidebar with the menu, the waiting count and Log out.
- **Phone and tablet:** a navy top bar with Log out, and a floating navy bar at
  the bottom. The current tab is white. Each tab is an icon above a 12px label,
  with its count on the corner of the icon, so five tabs fit at 375px.
- **Overview** (`/admin/overview`) is the first page after login: one navy box for
  the main number, small white cards, then the graphs.
- Both menus read the same `tabs` array. **A new admin page needs one new entry
  there**, with an `Icon`, and a `shortLabel` if the name is long. Five is the most
  that fits on a phone.

## 6. Surfaces

| Surface | Classes | Use for |
|---|---|---|
| **White card** | `rounded-[28px] bg-white p-5 shadow-[0_16px_40px_rgba(27,35,80,0.12)] md:p-8` | One main box per page: forms, thank you, status |
| **Small white card** | `rounded-[22px] bg-white px-5 py-4 shadow-[0_8px_24px_rgba(27,35,80,0.07)]` | Rows in a list, admin details |
| **Navy panel** | `bg-brand text-white` | The item on the pledge page, the badge on Hero status, the banner |
| **Two panels** | One rounded box, `lg:grid lg:grid-cols-[45fr_55fr]`, navy then white | Pledge, Hero status. Stacked below `lg` |
| **Glass** | `glass`, `glass-strong`, `glass-input` in `src/index.css` | **Only** the wishlist tiles, the Kids Heroes boxes, the drawer and pop-ups |

- **Widest sizes:** status pages and messages 640px, login 480px, item form 720px.
- Selected or warning cards use an outline:
  `outline-2 -outline-offset-1 outline-primary` (or `outline-urgent-text`).
- Glass becomes solid white by itself when the browser can't blur, or with
  "Reduce transparency" on.

## 7. Parts

| Part | How |
|---|---|
| **Main button** | `min-h-12` (or `min-h-14` when it is the page's one main action) `rounded-full bg-primary px-4 font-display font-semibold text-white transition-colors hover:bg-brand disabled:opacity-60` |
| **Second button** | Same shape, `border-2 border-primary text-primary hover:bg-accent` |
| **Danger button** | Same shape, `bg-urgent-text text-white`. To open the question first: `border-2 border-urgent-text text-urgent-text` |
| **Button on navy** | `bg-highlight text-ink`. Add `focus-visible:outline-white` |
| **Pill** | `rounded-full px-3 py-1 text-sm font-semibold` plus the pill colours. Use words, with ✓ or ! in front, never colour alone |
| **Progress bar** | Track `h-2 rounded-full bg-line`, fill `bg-primary`. On navy: `bg-white/15` and `bg-highlight`. Admin: `<ProgressBar />` with `progressTo()` |
| **Input** | At least 52px high, `rounded-2xl border border-muted/70 bg-white px-4 focus:border-primary focus:ring-1 focus:ring-primary`. Red border on error. Wrap it in `<FormField />` |
| **Date** | `<DateField />`, never `<input type="date">` on its own. Always shows DD/MM/YYYY, gives YYYY-MM-DD. The form's check must refuse text that is not a date |
| **Item offer** | A donor sends the item (US13). "Item" pill on `bg-accent`, "! Past expected date" in `needed` colours. Say Received, never Confirmed, and show no amount |
| **Item drawing** | `<ItemArt type />`, or `variant="small"` in tiles. No emoji for item types on donor pages |
| **Badge** | `<HeroBadge slug />`. Add `onDark` on navy |

### Tables (admin)

- From `lg`, lists are a real `<table>` made with
  [`<AdminTable />`](../src/components/AdminTable.jsx). Below `lg` they are cards.
- The first cell is `<th scope="row">`. Amounts are right-aligned with
  `tabular-nums`. The last cell is one text link ("Check", "Open", "Edit") with
  an `aria-label` that names the row.
- The table and the cards show the same data. One is hidden with `hidden lg:block`
  or `lg:hidden`, so nobody can focus both.

### Pop-ups

Use [`<BottomSheet />`](../src/components/BottomSheet.jsx). Phone: slides up from
the bottom. From `md`: a centred window up to 512px. It closes with Close, Escape
or a tap outside, keeps Tab inside, and returns the focus. Don't build new modals.

### Wishlist banner

[`<NeedBanner />`](../src/components/NeedBanner.jsx), with its timing in
[`useAutoSwap.js`](../src/hooks/useAutoSwap.js).

- Up to 3 items that can still be pledged, swapping every 6 seconds.
- Holds while the mouse or keyboard focus is on it, or the tab is hidden. Starts
  paused with "Reduce motion".
- About 226px tall on a phone and 346px on a computer, where the whole banner must
  fit the first screen of a 1366 x 768 laptop. Names are cut after 2 lines.
- Every slide has the same height, so the page below never moves.

### Kids Hero state

[`heroState.js`](../src/utils/heroState.js) decides if a donor is `none`,
`pending`, `active` or `inactive`. Use it wherever a page changes with that state.

- **None:** "Badges you can earn", all in colour, and the amounts.
- **Pending:** the same badges, and "We're checking your transfer." No amounts.
- **Active:** "Your badges", **every** badge earned so far in colour, the rest
  grey. A thank-you with the monthly amount. No amounts to choose.
- **Inactive** (missed the last 2 finished months): "Your badges are waiting", all
  four grey, and "Give again", which opens their own Kids Hero page. No amounts.
- While loading, keep the space and show neither version.

### My donations

- **Phone and tablet:** a profile. Navy Kids Hero box, latest pledge, then one row
  that opens the history page.
- **Computer:** badge box with one button to the Kids Hero page, then two columns with the latest 3 each and "See all".
- **History page:** two underlined tabs. The tab is in the address (`?tab=`).

### Detail pages (admin)

[`<ReceiptColumns />`](../src/components/ReceiptColumns.jsx): the receipt large on
the left, details and buttons on the right. On a phone: details, receipt, rest.

## 8. Loading, error and empty

Always design all three. Use a small white card, or `bg-urgent-bg` with a
"Try again" button for errors, up to 640px wide. Never stretch them across a
computer screen.

## 9. Wording

- Short and warm. One sentence for a page description.
- Donor progress: `3 / 5 pledged` and `2 left`. Leave out "left" when it is 0.
- Buttons say what happens: "Continue to payment", not "Next".
- No real children's names or photos (see CLAUDE.md).

## 10. Before every PR

- Check 375, 768, 1024, 1440 and 1920px. Nothing scrolls sideways.
- Keep phone pages compact.
- Tap targets are at least 44px high.
- Press Tab through the page: the focus is always visible. The outline is set
  once in `src/index.css`; use `focus-visible:outline-white` on navy.
- Tailwind classes only. New animations go in `@theme`, with `motion-reduce:`.

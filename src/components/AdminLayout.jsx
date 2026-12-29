import { useCallback, useState } from 'react'
import { Crown, HandHeart, LayoutDashboard, ReceiptText, ShoppingCart } from 'lucide-react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { usePendingCount } from '../hooks/usePendingCount'

// The admin menu. Used by the sidebar (computer) and the bottom bar (phone), so a
// new page only needs one new line here.
// Icon and shortLabel: for the bottom bar. count: which number from usePendingCount it shows.
// end: only this exact address counts as open, not the pages under it.
// also: another address that belongs to this tab.
const tabs = [
  {
    to: '/admin/overview',
    label: 'Overview',
    Icon: LayoutDashboard,
    cy: 'admin-tab-overview',
    sideCy: 'admin-side-overview',
  },
  {
    to: '/admin/wishlist',
    label: 'Wishlist',
    Icon: ShoppingCart,
    cy: 'admin-tab-wishlist',
    sideCy: 'admin-side-wishlist',
  },
  {
    to: '/admin/donations',
    label: 'Donations waiting',
    shortLabel: 'Donations',
    Icon: HandHeart,
    cy: 'admin-tab-donations',
    sideCy: 'admin-side-donations',
    count: 'total',
  },
  {
    to: '/admin/heroes',
    label: 'Kids Heroes',
    shortLabel: 'Heroes',
    Icon: Crown,
    cy: 'admin-tab-heroes',
    sideCy: 'admin-side-heroes',
    count: 'monthly',
    end: true, // /admin/heroes/:id is a sign-up, opened from "Donations waiting"
  },
  // The monthly report opens from this page, so the phone bar stays at five tabs
  {
    to: '/admin/expenses',
    label: 'Expenses',
    Icon: ReceiptText,
    cy: 'admin-tab-expenses',
    sideCy: 'admin-side-expenses',
    also: '/admin/reports',
  },
]

// Logo and name, on navy. The white tile keeps the colourful logo readable.
const brand = (
  <>
    <img
      src="/logo-mark.png"
      alt=""
      width="40"
      height="40"
      className="h-10 w-10 rounded-xl bg-white object-contain"
      onError={(e) => (e.currentTarget.style.display = 'none')}
    />
    <span className="font-display text-xl font-extrabold tracking-[-0.03em]">
      CareLink <span className="text-base font-semibold text-accent">Admin</span>
    </span>
  </>
)

// Is this tab's page open, or a page under it?
const isOpen = (tab, pathname) =>
  pathname === tab.to || pathname === tab.also || (!tab.end && pathname.startsWith(`${tab.to}/`))

const countText = (n) => (n > 99 ? '99+' : n)

// Frame around every admin page. Phone and tablet: top bar and a bottom bar.
// Computer: a navy sidebar on the left. Only one menu ever shows.
export default function AdminLayout() {
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState(null)

  // Count what is waiting again every time the admin changes page, or when a page
  // calls refreshCounts() after handling something without leaving
  const { pathname } = useLocation()
  const [handled, setHandled] = useState(0)
  const refreshCounts = useCallback(() => setHandled((n) => n + 1), [])
  const counts = usePendingCount(`${pathname}#${handled}`)

  async function handleLogout() {
    setLoggingOut(true)
    setLogoutError(null)
    const { error } = await supabase.auth.signOut()
    // No navigate() needed: useAuth hears the logout and
    // RequireAdmin sends the user to /admin/login by itself.
    if (error) {
      setLoggingOut(false)
      setLogoutError('Could not log out. Please try again.')
    }
  }

  const logoutLabel = loggingOut ? 'Logging out…' : 'Log out'

  return (
    <div className="min-h-screen font-sans text-ink lg:flex">
      {/* Phone and tablet: top bar */}
      <header className="sticky top-0 z-20 flex items-center gap-2.5 bg-brand px-4 py-2.5 text-white lg:hidden">
        {brand}
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="ml-auto min-h-11 rounded-[14px] border border-white/40 px-4 text-[15px] font-semibold focus-visible:outline-white disabled:opacity-60"
          data-cy="admin-logout"
        >
          {logoutLabel}
        </button>
      </header>

      {/* Computer: left sidebar, always in view */}
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col gap-8 overflow-y-auto bg-brand px-4 py-7 text-white lg:flex xl:w-64 xl:px-5">
        <div className="flex items-center gap-2.5 px-2">{brand}</div>
        <nav aria-label="Admin" className="flex flex-col gap-1">
          {tabs.map((tab) => (
            <Link
              key={tab.to}
              to={tab.to}
              aria-current={isOpen(tab, pathname) ? 'page' : undefined}
              data-cy={tab.sideCy}
              className={`flex min-h-12 items-center justify-between gap-1 rounded-[14px] px-2.5 transition-colors focus-visible:outline-white xl:px-4 ${
                isOpen(tab, pathname) ? 'bg-white font-semibold text-brand' : 'text-accent hover:bg-white/10'
              }`}
            >
              {tab.label}
              {counts[tab.count] > 0 && (
                <span className="rounded-full bg-needed-bg px-2 text-sm font-semibold text-needed-text">
                  {countText(counts[tab.count])}
                  <span className="sr-only"> waiting</span>
                </span>
              )}
            </Link>
          ))}
        </nav>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="mt-auto min-h-12 shrink-0 rounded-[14px] border border-white/40 px-4 font-semibold transition-colors hover:bg-white/10 focus-visible:outline-white disabled:opacity-60"
          data-cy="admin-side-logout"
        >
          {logoutLabel}
        </button>
      </aside>

      {/* Page content. pb-28 leaves room so the bottom bar never covers it. */}
      <main className="mx-auto max-w-md px-5 pb-28 pt-6 md:max-w-3xl lg:mx-0 lg:min-w-0 lg:max-w-none lg:flex-1 lg:px-6 lg:pb-14 lg:pt-10 xl:px-12">
        <div className="max-w-7xl">
          {logoutError && (
            <p role="alert" className="mb-4 rounded-xl bg-urgent-bg px-4 py-3 text-sm text-urgent-text">
              {logoutError}
            </p>
          )}
          <Outlet context={{ counts, refreshCounts }} />
        </div>
      </main>

      {/* Phone and tablet: a floating navy pill, inset from the sides and
          lifted above the iPhone home indicator (safe-area-inset-bottom).
          Every tab gets the same width: an icon above a small label, so five fit at 375px. */}
      <nav
        aria-label="Admin"
        className="fixed inset-x-4 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-20 mx-auto max-w-md lg:hidden"
      >
        <div className="grid auto-cols-fr grid-flow-col gap-0.5 rounded-[24px] bg-brand p-1.5 shadow-[0_8px_24px_rgba(27,35,80,0.25)]">
          {tabs.map((tab) => (
            <Link
              key={tab.to}
              to={tab.to}
              aria-current={isOpen(tab, pathname) ? 'page' : undefined}
              data-cy={tab.cy}
              className={`relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-[18px] text-xs tracking-[-0.01em] focus-visible:outline-white ${
                isOpen(tab, pathname) ? 'bg-white font-semibold text-brand' : 'text-accent'
              }`}
            >
              <tab.Icon aria-hidden="true" className="size-[22px]" />
              {tab.shortLabel ?? tab.label}
              {/* On the corner of the icon. Hidden when 0. Screen readers hear "Donations 3 waiting" */}
              {counts[tab.count] > 0 && (
                <span
                  className="absolute left-[calc(50%+2px)] top-0.5 min-w-[18px] rounded-full bg-needed-bg px-0.5 text-center font-semibold leading-[18px] text-needed-text"
                  data-cy={tab.count === 'total' ? 'admin-pending-count' : 'admin-pending-count-heroes'}
                >
                  {countText(counts[tab.count])}
                  <span className="sr-only"> waiting</span>
                </span>
              )}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  )
}

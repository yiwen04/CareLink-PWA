import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { Crown, Menu, ShoppingCart } from 'lucide-react'
import Wordmark from './Wordmark'
import { getHeroId } from '../utils/heroStorage'
import { getPledgeId } from '../utils/pledgeStorage'

const baseLinks = [
  { to: '/', label: 'Wishlist' },
  { to: '/kids-heroes', label: 'Kids Heroes' },
]

// Always shown: the donor's full history, with an email-code login (US07)
const historyLink = { to: '/my-donations', label: 'My donations', cy: 'nav-my-donations' }

// Header icons that link to a page (the menu icon is a button, added separately)
const headerIcons = [
  { to: '/kids-heroes', label: 'Kids Heroes', Icon: Crown, cy: 'header-kids-heroes' },
  { to: '/', label: 'Wishlist', Icon: ShoppingCart, cy: 'header-wishlist' },
]

// Plain icon, no box: 44×44 tap area, navy, centred. "relative" lets the active dot sit underneath.
const iconButton =
  'relative flex h-11 w-11 items-center justify-center text-brand transition-opacity active:opacity-60'

export default function Layout() {
  const [open, setOpen] = useState(false)

  // Read on every render, so the link appears as soon as a donor subscribes
  // (opening the menu re-renders this component).
  const heroId = getHeroId()
  const pledgeId = getPledgeId()
  const links = [
    ...baseLinks,
    ...(pledgeId ? [{ to: `/pledge/status/${pledgeId}`, label: 'My latest pledge', cy: 'drawer-pledge-status' }] : []),
    ...(heroId ? [{ to: `/hero/${heroId}`, label: 'My Kids Hero badge', cy: 'drawer-hero-badge' }] : []),
    historyLink,
  ]

  return (
    <div className="min-h-screen font-sans text-ink">
      {/* Header */}
      {/* One row: logo + name on the left, three plain icons on the right.
          No box, no blur, not sticky: it sits on the gradient and scrolls away. */}
      <header className="flex items-center justify-between px-4 py-2">
        {/* Logo + name link home. The mark is the cropped icon so it stays readable at this size. */}
        <Link
          to="/"
          aria-label="CareLink home"
          data-cy="header-home"
          className="flex min-w-0 items-center gap-2 transition-opacity active:opacity-70"
        >
          <img
            src="/logo-mark.png"
            alt=""
            width="40"
            height="40"
            className="h-10 w-10 object-contain"
            onError={(e) => (e.currentTarget.style.display = 'none')}
          />
          <Wordmark />
        </Link>

        <div className="flex shrink-0 items-center gap-1">
          {headerIcons.map(({ to, label, Icon, cy }) => (
            <NavLink key={to} to={to} end aria-label={label} data-cy={cy} className={iconButton}>
              {({ isActive }) => (
                <>
                  <Icon size={22} strokeWidth={1.75} aria-hidden="true" />
                  {/* Small dot under the current page's icon */}
                  {isActive && <span className="absolute bottom-1.5 h-1 w-1 rounded-full bg-brand" />}
                </>
              )}
            </NavLink>
          ))}
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Menu"
            data-cy="header-menu"
            className={iconButton}
          >
            <Menu size={22} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Drawer menu */}
      {open && (
        <div className="fixed inset-0 z-30" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-black/30" />
          <nav
            className="glass-strong absolute right-0 top-0 h-full w-64 animate-slide-in-right rounded-l-[32px] p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="mb-4">
              <Wordmark />
            </p>
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end
                data-cy={link.cy}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `mb-1 block rounded-xl px-3 py-2 ${isActive ? 'bg-accent font-semibold text-primary' : 'text-muted'}`
                }
              >
                {link.label}
              </NavLink>
            ))}

            {/* Staff-only entry, kept small and separate from the donor links */}
            <div className="mt-6 border-t border-line pt-4">
              <Link
                to="/admin/login"
                onClick={() => setOpen(false)}
                className="block rounded-xl px-3 py-2 text-muted"
                data-cy="drawer-admin-login"
              >
                Admin
              </Link>
            </div>
          </nav>
        </div>
      )}

      {/* Page content goes here */}
      <main className="mx-auto max-w-md px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
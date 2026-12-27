import { useState } from 'react'
import { Link, NavLink, Outlet, matchPath, useLocation } from 'react-router-dom'
import { Crown, Menu, ShoppingCart } from 'lucide-react'
import Wordmark from './Wordmark'
import { getHeroId } from '../utils/heroStorage'
import { getPledgeId } from '../utils/pledgeStorage'

const baseLinks = [
  { to: '/', label: 'Wishlist', topCy: 'top-wishlist' },
  { to: '/kids-heroes', label: 'Kids Heroes', topCy: 'top-kids-heroes' },
]

// Always shown: the donor's full history, with an email-code login (US07)
const historyLink = { to: '/my-donations', label: 'My donations', cy: 'nav-my-donations', topCy: 'top-my-donations' }

// Header icons that link to a page (the menu icon is a button, added separately)
const headerIcons = [
  { to: '/kids-heroes', label: 'Kids Heroes', Icon: Crown, cy: 'header-kids-heroes' },
  { to: '/', label: 'Wishlist', Icon: ShoppingCart, cy: 'header-wishlist' },
]

// Plain icon, no box: 44×44 tap area, navy, centred. "relative" lets the active dot sit underneath.
const iconButton =
  'relative flex h-11 w-11 items-center justify-center text-brand transition-opacity hover:opacity-70 active:opacity-60'

// Text links in the computer header (lg and wider): an underline marks the current page
const topLink = 'border-b-2 py-3 text-base text-brand transition-colors'

export default function Layout() {
  const [open, setOpen] = useState(false)

  // Re-render on every page change, so the saved links below are up to date
  // in the computer header too (it has no menu to open).
  const { pathname } = useLocation()

  // Pledging starts from the wish list, so Wishlist stays marked on /pledge/:id
  // (this does not match /pledge/status/:id, which has one more part).
  const isCurrent = (to, isActive) => isActive || (to === '/' && !!matchPath('/pledge/:id', pathname))

  // Read on every render, so the link appears as soon as a donor pledges or subscribes.
  const heroId = getHeroId()
  const pledgeId = getPledgeId()
  const links = [
    ...baseLinks,
    ...(pledgeId ? [{ to: `/pledge/status/${pledgeId}`, label: 'My latest pledge', shortLabel: 'My pledge', cy: 'drawer-pledge-status', topCy: 'top-pledge-status' }] : []),
    ...(heroId ? [{ to: `/hero/${heroId}`, label: 'My Kids Hero badge', shortLabel: 'My badge', cy: 'drawer-hero-badge', topCy: 'top-hero-badge' }] : []),
    historyLink,
  ]

  return (
    <div className="flex min-h-screen flex-col font-sans text-ink">
      {/* Header */}
      {/* One row. Phone and tablet: logo, then three plain icons. Computer (lg):
          logo, text links in the middle, button on the right. Only one set ever shows.
          No box, no blur, not sticky: it sits on the gradient and scrolls away. */}
      <header className="mx-auto flex w-full max-w-md items-center justify-between gap-4 py-2 pl-5 pr-3 md:max-w-3xl lg:max-w-7xl lg:px-10 lg:py-5">
        {/* Logo + name link home. The mark is the cropped icon so it stays readable at this size. */}
        <Link
          to="/"
          aria-label="CareLink home"
          data-cy="header-home"
          className="flex min-w-0 items-center gap-2 transition-opacity hover:opacity-80 active:opacity-70 lg:gap-2.5"
        >
          <img
            src="/logo-mark.png"
            alt=""
            width="40"
            height="40"
            className="h-10 w-10 object-contain lg:h-11 lg:w-11"
            onError={(e) => (e.currentTarget.style.display = 'none')}
          />
          <Wordmark />
        </Link>

        <div className="flex shrink-0 items-center lg:hidden">
          {headerIcons.map(({ to, label, Icon, cy }) => (
            <NavLink key={to} to={to} end aria-label={label} data-cy={cy} className={iconButton}>
              {({ isActive }) => (
                <>
                  <Icon size={22} strokeWidth={1.75} aria-hidden="true" />
                  {/* Small dot under the current page's icon */}
                  {isCurrent(to, isActive) && <span className="absolute bottom-1.5 h-1 w-1 rounded-full bg-brand" />}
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

        {/* Computer: the same links as the drawer, always visible. The two saved
            links use a shorter name below 1280px, so the row always fits. */}
        <nav aria-label="Main" className="hidden items-center gap-6 whitespace-nowrap lg:flex xl:gap-9" data-cy="top-nav">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end
              data-cy={link.topCy}
              className={({ isActive }) =>
                `${topLink} ${isCurrent(link.to, isActive) ? 'border-brand font-semibold' : 'border-transparent hover:border-brand/40'}`
              }
            >
              {link.shortLabel ? (
                <>
                  <span className="xl:hidden">{link.shortLabel}</span>
                  <span className="hidden xl:inline">{link.label}</span>
                </>
              ) : (
                link.label
              )}
            </NavLink>
          ))}
        </nav>
        <Link
          to="/kids-heroes"
          data-cy="top-become-hero"
          className="hidden shrink-0 whitespace-nowrap rounded-full bg-primary px-6 py-3.5 font-display text-[15px] font-semibold text-white transition-colors hover:bg-brand lg:block"
        >
          Become a Kids Hero
        </Link>
      </header>

      {/* Drawer menu (phone and tablet). lg:hidden: gone if the window is widened while it is open */}
      {open && (
        <div className="fixed inset-0 z-30 lg:hidden" onClick={() => setOpen(false)}>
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
                  `mb-1 block rounded-xl px-3 py-2 hover:bg-accent ${isActive ? 'bg-accent font-semibold text-primary' : 'text-muted'}`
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
                className="block rounded-xl px-3 py-2 text-muted hover:bg-accent"
                data-cy="drawer-admin-login"
              >
                Admin
              </Link>
            </div>
          </nav>
        </div>
      )}

      {/* Page content goes here. Phone: one narrow column; tablet and computer: wider.
          flex-1 pushes the footer to the bottom of a short page. */}
      <main className="mx-auto w-full max-w-md flex-1 px-5 pb-10 pt-5 md:max-w-3xl lg:max-w-7xl lg:px-10 lg:pb-16 lg:pt-14">
        <Outlet />
      </main>

      {/* Computer only: on a phone or tablet, Admin is in the drawer */}
      <footer className="mx-auto hidden w-full max-w-7xl justify-end px-10 pb-6 lg:flex" data-cy="footer">
        <Link to="/admin/login" data-cy="footer-admin-login" className="py-2 text-sm text-muted hover:text-primary hover:underline">
          Admin
        </Link>
      </footer>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useHeroStatus } from '../hooks/useHeroStatus'
import PageTitle from '../components/PageTitle'
import HeroBadge from '../components/HeroBadge'
import BottomSheet from '../components/BottomSheet'
import PaymentDetails from '../components/PaymentDetails'
import { formatDate } from '../utils/format'
import { formatHeroAmount } from '../utils/heroAmount'
import { nextTransferDate } from '../utils/heroDates'
import { BADGES, getEarnedBadges, getHeroBadges } from '../utils/heroBadges'
import { forgetHeroId, getHeroId } from '../utils/heroStorage'

const MESSAGE_CARD = 'rounded-[28px] bg-white p-5 shadow-[0_16px_40px_rgba(27,35,80,0.12)] md:p-8'
const PRIMARY =
  'flex min-h-12 w-full items-center justify-center rounded-full px-4 text-center font-display font-semibold transition-colors bg-primary text-white hover:bg-brand disabled:opacity-60 disabled:hover:bg-primary'
const SECONDARY =
  'flex min-h-12 w-full items-center justify-center rounded-full px-4 text-center font-display font-semibold transition-colors border-2 border-primary text-primary hover:bg-accent disabled:opacity-60'

// The badges a Kids Hero can earn, in order
const EARNABLE = ['kids-hero', 'bronze', 'silver', 'gold']

// Text for each status (header, pill and explanation)
const statusText = {
  pending: {
    title: (name) => `Thanks, ${name}!`,
    intro: "We're checking your transfer. Your Kids Hero badge appears here once the home confirms it.",
    pill: 'Pending',
    pillClass: 'bg-needed-bg text-needed-text',
  },
  active: {
    title: (name) => `Thank you, ${name}!`,
    intro: 'Your monthly gift is now active. Here is your Kids Hero badge.',
    pill: 'Confirmed',
    pillClass: 'bg-green-100 text-green-800',
  },
  failed: {
    title: () => "We couldn't confirm your transfer",
    intro: 'The home could not match your transfer to this subscription. You can sign up again any time.',
    pill: 'Not confirmed',
    pillClass: 'bg-urgent-bg text-urgent-text',
  },
}

// Donor's Kids Hero page: /hero/:id (Figma "6 Kids Hero profile").
// No login: the id in the address works like a private link.
export default function HeroStatus() {
  const { id } = useParams()
  const { hero, loading, error, notFound, reload } = useHeroStatus(id)
  const [showTransfer, setShowTransfer] = useState(false)
  const [checking, setChecking] = useState(false)

  // If the saved id no longer exists, forget it, so Kids Heroes shows the amounts again
  useEffect(() => {
    if (notFound && getHeroId() === id) forgetHeroId()
  }, [notFound, id])

  async function checkAgain() {
    setChecking(true)
    await reload()
    setChecking(false)
  }

  const backToHeroes = (
    <Link to="/kids-heroes" className={SECONDARY}>
      Back to Kids Heroes
    </Link>
  )

  if (loading) {
    return (
      <div className="mx-auto max-w-[640px]">
        <p className={`${MESSAGE_CARD} text-muted`} data-cy="hero-status-loading">Loading your Kids Hero status…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-auto max-w-[640px]">
        <div className="rounded-[22px] bg-urgent-bg p-5" role="alert" data-cy="hero-status-error">
          <p className="text-urgent-text">{error}</p>
          <button
            onClick={checkAgain}
            disabled={checking}
            className="mt-3 min-h-11 rounded-full border border-urgent-text px-4 font-display text-sm font-semibold text-urgent-text disabled:opacity-60"
          >
            {checking ? 'Trying…' : 'Try again'}
          </button>
        </div>
      </div>
    )
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-[640px]" data-cy="hero-status-not-found">
        <PageTitle sentence title="Kids Hero not found" />
        <div className={MESSAGE_CARD}>
          <p className="mb-5">This link doesn't match a Kids Hero subscription. Please check the address.</p>
          {backToHeroes}
        </div>
      </div>
    )
  }

  const text = statusText[hero.status] ?? statusText.pending
  const monthly = formatHeroAmount(hero.amount)
  const isActive = hero.status === 'active'
  const next = isActive && hero.started_at ? nextTransferDate(hero.started_at) : null
  const badges = getHeroBadges(hero) // navy panel: Kids Hero + the highest one
  const earned = getEarnedBadges(hero) // the row of four: every one so far

  return (
    <div data-cy={`hero-status-${hero.status}`}>
      {/* One box, two panels. Phone and tablet: stacked. Computer: side by side. */}
      <div className="overflow-hidden rounded-[28px] bg-white shadow-[0_16px_40px_rgba(27,35,80,0.12)] lg:grid lg:grid-cols-[45fr_55fr] lg:rounded-[32px]">
        {/* Title and badge: pending → Status Pending; active → Kids Hero + season badge; failed → none */}
        <section className="bg-brand px-6 py-6 text-white md:px-8 lg:flex lg:flex-col lg:justify-center lg:p-12">
          <h1 className="font-display text-[38px] font-extrabold leading-[1.05] tracking-[-0.04em] break-words text-highlight lg:text-[44px] xl:text-[56px]">
            {text.title(hero.first_name)}
          </h1>
          <p className="mt-3 lg:text-[17px]">{text.intro}</p>
          {badges.length > 0 && (
            <div className="mt-5 flex flex-wrap items-start justify-center gap-4 lg:mt-10">
              {badges.map((slug) => (
                <div key={slug} className="w-32 lg:w-36 xl:w-44">
                  <HeroBadge slug={slug} size="lg" onDark />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Status and details */}
        <section aria-label="Your subscription" className="px-5 py-6 md:p-8 lg:p-12">
          <div className="flex items-start justify-between gap-3">
            <p className="min-w-0 font-display text-2xl font-bold tracking-[-0.02em] break-words text-brand lg:text-3xl">{hero.first_name}</p>
            <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold ${text.pillClass}`} data-cy="hero-status-pill">
              {text.pill}
            </span>
          </div>
          <p className="mt-1 text-muted">Monthly Kids Hero · {monthly} / month</p>
          {isActive && hero.started_at && (
            <p className="mt-1 text-sm text-muted">Kids Hero since {formatDate(hero.started_at)}</p>
          )}

          {/* Active: monthly gift + next transfer */}
          {isActive && (
            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-5">
              <div>
                <p className="text-sm text-muted">Monthly gift</p>
                <p className="mt-0.5 text-xl font-bold">{monthly}</p>
              </div>
              <div>
                <p className="text-sm text-muted">Next transfer</p>
                <p className="mt-0.5 text-xl font-bold" data-cy="hero-next-transfer">
                  {next ? formatDate(next.toISOString()) : '—'}
                </p>
              </div>
            </div>
          )}

          {/* Same rule as the Kids Heroes page. Confirmed: "Your badges", earned ones in
              colour, the rest grey. Pending: "Badges you can earn", all in colour. */}
          {hero.status !== 'failed' && (
            <div className="mt-5 border-t border-line pt-5" data-cy="hero-earnable">
              <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-brand">
                {isActive ? 'Your badges' : 'Badges you can earn'}
              </h2>
              <div className="mt-3 grid grid-cols-4 gap-2 md:gap-4">
                {EARNABLE.map((slug) => (
                  <div key={slug} className="flex flex-col items-center text-center">
                    <HeroBadge slug={slug} locked={isActive && !earned.includes(slug)} showLabel={false} />
                    <p className="mt-1 text-sm leading-tight text-muted">{BADGES[slug].caption}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {hero.status !== 'failed' && (
            <div className="mt-5 rounded-2xl bg-accent p-4 text-brand">
              <h2 className="font-semibold">Where your gift goes</h2>
              <p className="mt-1 text-sm">
                Your monthly gift helps cover rent, salaries and utility bills so the home can care for its residents
                full-time.
              </p>
            </div>
          )}

          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {/* Pending: let them look again without reloading the whole app */}
            {hero.status === 'pending' && (
              <button onClick={checkAgain} disabled={checking} className={`${PRIMARY} md:col-span-2`} data-cy="hero-check-again">
                {checking ? 'Checking…' : 'Check again'}
              </button>
            )}

            {/* Active: monthly transfer reminder (Figma 6b) */}
            {isActive && (
              <button onClick={() => setShowTransfer(true)} className={`${PRIMARY} md:col-span-2`} data-cy="hero-show-transfer">
                See transfer details
              </button>
            )}

            {/* This page never has the donor's email (get_hero_status hides it), so a plain link */}
            <Link to="/my-donations" className={SECONDARY} data-cy="hero-track-donations">
              Track your donations
            </Link>
            {backToHeroes}
          </div>
        </section>
      </div>

      {showTransfer && (
        <BottomSheet title="Transfer details" onClose={() => setShowTransfer(false)}>
          <PaymentDetails title={`Transfer ${monthly} every month to:`} reference={id.slice(0, 8).toUpperCase()} />
        </BottomSheet>
      )}
    </div>
  )
}

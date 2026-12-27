import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSubscriptionTiers } from '../hooks/useSubscriptionTiers'
import TierOption from '../components/TierOption'
import CustomAmountSheet from '../components/CustomAmountSheet'
import HeroCheckoutSheet from '../components/HeroCheckoutSheet'
import HeroBadge from '../components/HeroBadge'
import { useHeroStatus } from '../hooks/useHeroStatus'
import { getHeroId, saveHeroId } from '../utils/heroStorage'
import { BADGES, getHeroBadges } from '../utils/heroBadges'

// The badges a Kids Hero can earn, shown locked as a preview
const PREVIEW_BADGES = ['kids-hero', 'bronze', 'silver', 'gold']

// Kids Heroes: monthly giving (US02, Figma "4 Kids Heroes").
// 1. Pick a tier → 2. (Custom only) choose an amount → 3. checkout sheet.
export default function KidsHeroes() {
  const navigate = useNavigate()
  const { tiers, loading, error, reload } = useSubscriptionTiers()

  const [tierId, setTierId] = useState(null) // which radio is chosen
  const [customText, setCustomText] = useState('') // remembered if the custom sheet reopens
  const [amount, setAmount] = useState(null) // the final monthly amount
  const [sheet, setSheet] = useState(null) // null, 'custom' or 'checkout'

  const tier = tiers.find((t) => t.id === tierId)

  // This device's own subscription (if any). A confirmed Kids Hero sees "Your badges"
  // with the earned ones in colour. Everyone else (new, still pending, failed or a
  // lookup error) sees "Badges you can earn", all in colour.
  const { hero, loading: heroLoading } = useHeroStatus(getHeroId())
  const earned = hero ? getHeroBadges(hero) : []
  const isHero = earned.includes('kids-hero')
  const badgeNote = isHero
    ? "Badges in colour are the ones you've earned."
    : hero?.status === 'pending'
      ? 'Unlocked once your transfer is confirmed.'
      : 'The longer you give, the higher you go.'

  // "Become a Kids Hero": custom → ask for the amount first; fixed → straight to checkout
  function handleStart() {
    if (!tier) return
    if (tier.is_custom) {
      setSheet('custom')
    } else {
      setAmount(Number(tier.amount))
      setSheet('checkout')
    }
  }

  function handleCustomContinue(value, text) {
    setCustomText(text)
    setAmount(value)
    setSheet('checkout')
  }

  // Saved! Remember the id on this device (for the "My Kids Hero badge"
  // menu link), then show the status page. replace: Back won't reopen checkout.
  function handleSuccess(id) {
    saveHeroId(id)
    navigate(`/hero/${id}`, { replace: true })
  }

  return (
    <div>
      {/* Phone and tablet: title, badges, amounts, one under the other.
          Computer: title and amounts side by side, badges in a navy box below. */}
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_520px] lg:items-center lg:gap-x-[72px] lg:gap-y-20">
        <header className="lg:row-start-1">
          <h1 className="font-display text-[52px] font-extrabold leading-none tracking-[-0.04em] text-brand lg:text-[88px] lg:leading-[0.95]">
            {/* Two lines on a computer, one on a phone */}
            Kids <br className="hidden lg:block" />
            Heroes
          </h1>
          <p className="mt-3 text-[17px] leading-normal lg:mt-7 lg:max-w-[440px] lg:text-[21px]">
            Give monthly. Help the home plan ahead for its children.
          </p>
          <p className="mt-7 hidden max-w-[440px] leading-relaxed text-muted lg:block">
            Your monthly gift helps cover rent, salaries and utility bills, so the home can care for its residents full-time.
          </p>
        </header>

        {/* Badges */}
        <section
          aria-busy={heroLoading}
          className="rounded-[22px] p-4 max-lg:glass lg:col-span-2 lg:row-start-2 lg:rounded-[32px] lg:bg-brand lg:p-14 lg:text-white"
        >
          {/* Hidden (but keeping its space) until we know which title is right */}
          <div className={`lg:flex lg:items-baseline lg:justify-between lg:gap-4 ${heroLoading ? 'invisible' : ''}`}>
            <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-brand lg:text-4xl lg:tracking-[-0.03em] lg:text-white" data-cy="hero-badges-title">
              {isHero ? 'Your badges' : 'Badges you can earn'}
            </h2>
            <p className="mt-0.5 text-[15px] text-muted lg:mt-0 lg:text-[17px] lg:text-line">{badgeNote}</p>
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2 md:gap-6 lg:mt-10" data-cy="hero-preview-badges">
            {PREVIEW_BADGES.map((slug) => (
              <div key={slug} className="flex flex-col items-center text-center">
                <HeroBadge slug={slug} size="lg" locked={(heroLoading || isHero) && !earned.includes(slug)} showLabel={false} />
                <p className="mt-4 hidden text-[19px] font-semibold lg:block">{BADGES[slug].name}</p>
                <p className="mt-1 text-sm leading-tight text-muted lg:text-base lg:text-line">{BADGES[slug].caption}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Monthly amount */}
        <section className="glass rounded-[22px] p-4 outline-2 -outline-offset-1 outline-highlight md:p-6 lg:col-start-2 lg:row-start-1 lg:rounded-[32px] lg:p-10">
          <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-brand lg:text-[26px]" id="hero-amount-title">
            Choose a monthly amount
          </h2>

          {loading && <p className="mt-4 text-muted" data-cy="hero-tiers-loading">Loading options…</p>}

          {!loading && error && (
            <div className="mt-4 rounded-xl bg-urgent-bg p-4" role="alert" data-cy="hero-tiers-error">
              <p className="text-sm text-urgent-text">{error}</p>
              <button
                type="button"
                onClick={reload}
                className="mt-3 min-h-11 rounded-full border border-urgent-text px-4 font-display text-sm font-semibold text-urgent-text"
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !error && tiers.length === 0 && (
            <p className="mt-4 text-muted" data-cy="hero-tiers-empty">
              Kids Heroes isn't open yet. Please check back soon.
            </p>
          )}

          {!loading && !error && tiers.length > 0 && (
            <>
              <fieldset aria-labelledby="hero-amount-title" className="mt-3 lg:mt-6">
                <div className="grid grid-cols-3 gap-2 lg:gap-3">
                  {tiers.map((t) => (
                    <TierOption key={t.id} tier={t} checked={tierId === t.id} onChange={setTierId} />
                  ))}
                </div>
              </fieldset>

              <button
                type="button"
                onClick={handleStart}
                disabled={!tier}
                className="mt-4 min-h-12 w-full rounded-full bg-primary px-6 font-display font-semibold text-white transition-colors hover:bg-brand disabled:opacity-50 disabled:hover:bg-primary lg:mt-7 lg:min-h-14 lg:text-[17px]"
                data-cy="hero-start"
              >
                Become a Kids Hero
              </button>
            </>
          )}
        </section>
      </div>

      {sheet === 'custom' && (
        <CustomAmountSheet initial={customText} onClose={() => setSheet(null)} onContinue={handleCustomContinue} />
      )}

      {sheet === 'checkout' && tier && (
        <HeroCheckoutSheet
          tier={tier}
          amount={amount}
          onClose={() => setSheet(null)}
          onSuccess={handleSuccess}
        />
      )}
    </div>
  )
}

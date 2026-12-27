import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { Pause, Play } from 'lucide-react'
import ItemArt from './ItemArt'
import { useAutoSwap } from '../hooks/useAutoSwap'
import { swipeStep } from '../utils/autoSwap'
import { describeItem } from '../utils/wishlist'

// "Most needed items" at the top of the wish list: one item at a time, changing
// by itself (see useAutoSwap). items: the ones to show (see mostNeeded).
export default function NeedBanner({ items }) {
  const { currentId, paused, toggle, show, step, setHeld } = useAutoSwap(items.map((item) => item.id))
  const touch = useRef(null) // where the finger went down

  if (items.length === 0) return null

  function handleTouchEnd(e) {
    if (!touch.current || items.length < 2) return
    const { clientX, clientY } = e.changedTouches[0]
    const move = swipeStep(clientX - touch.current.x, clientY - touch.current.y)
    touch.current = null
    if (move) step(move)
  }

  return (
    <section
      aria-label="Most needed items"
      data-cy="need-banner"
      // Only a real mouse and keyboard focus hold the banner. A tap on a phone
      // also "enters" and focuses, but never leaves, so it would stay stuck.
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHeld(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setHeld(!!e.currentTarget.querySelector(':focus-visible'))}
      onFocus={(e) => e.target.matches(':focus-visible') && setHeld(true)}
      onBlur={(e) => !e.currentTarget.matches(':hover') && setHeld(false)}
      onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
      onTouchEnd={handleTouchEnd}
      className="relative touch-pan-y overflow-hidden rounded-3xl bg-brand text-white md:rounded-[32px]"
    >
      {/* Every slide sits in the same grid cell, so the tallest one sets the height
          and the page below never moves. "invisible" also hides the others from
          the keyboard and screen readers. */}
      <div className="grid">
        {items.map((item) => {
          const { badge, percent, pledgedText, leftText } = describeItem(item)
          return (
            <div
              key={item.id}
              data-cy={item.id === currentId ? 'need-slide-current' : 'need-slide'}
              className={`col-start-1 row-start-1 flex min-w-0 flex-col transition-[opacity,visibility] duration-500 motion-reduce:transition-none md:flex-row-reverse ${
                item.id === currentId ? '' : 'invisible opacity-0'
              }`}
            >
              <div className="absolute right-4 top-4 flex h-[76px] w-[76px] items-center justify-center rounded-2xl bg-primary md:static md:h-auto md:min-h-[320px] md:w-[40%] md:rounded-none lg:min-h-[400px] lg:w-[44.5%]">
                <ItemArt type={item.item_type} className="h-[68px] w-[68px] md:h-[200px] md:w-[200px] lg:h-[300px] lg:w-[300px]" />
              </div>

              <div className="flex min-w-0 flex-1 flex-col items-start p-4 md:p-8 lg:p-14">
                <p className={`rounded-full px-3 py-1 text-sm font-semibold leading-tight ${badge.style}`}>{badge.label}</p>
                <h2 className="mt-2.5 line-clamp-2 min-h-[2.3em] max-w-full pr-[92px] font-display text-2xl font-bold leading-[1.15] tracking-[-0.03em] break-words md:mt-4 md:leading-[1.05] md:line-clamp-none md:min-h-0 md:pr-0 md:text-4xl lg:mt-6 lg:text-[44px] xl:text-[56px]">
                  {item.name}
                </h2>
                <p className="sr-only md:not-sr-only md:mt-2 md:leading-normal md:text-line lg:mt-3 lg:text-lg">{item.item_type}</p>

                {/* mt-auto: the bar and button line up on every slide, however long the name is */}
                <div className="mt-auto w-full max-w-[440px] pt-3 md:pt-6 lg:pt-10">
                  <div className="h-2 rounded-full bg-white/15 md:h-3">
                    <div
                      className="h-full rounded-full bg-highlight transition-[width] duration-500 motion-reduce:transition-none"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <p className="mt-1.5 flex justify-between gap-3 text-[15px] md:mt-3 md:text-base lg:text-[17px]">
                    <span>{pledgedText}</span>
                    <span className="font-semibold text-highlight">{leftText}</span>
                  </p>
                </div>

                <Link
                  to={`/pledge/${item.id}`}
                  data-cy="need-pledge"
                  className="mt-3 rounded-full bg-highlight px-5 py-3 text-[15px] md:text-base text-center font-display font-bold leading-tight text-ink transition-opacity hover:opacity-90 focus-visible:outline-white md:mt-6 md:px-8 md:py-4 lg:mt-9"
                >
                  Pledge this item
                </Link>
              </div>
            </div>
          )
        })}
      </div>

      {/* One item: nothing to swap, so no controls */}
      {items.length > 1 && (
        <div className="absolute bottom-4 right-2 flex items-center md:bottom-5 md:right-6 md:gap-3">
          <div className="flex">
            {items.map((item) => {
              const isCurrent = item.id === currentId
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => show(item.id)}
                  aria-label={`Show ${item.name}`}
                  aria-current={isCurrent}
                  data-cy="need-dot"
                  className="flex h-11 w-6 items-center justify-center rounded-lg focus-visible:-outline-offset-2 focus-visible:outline-white"
                >
                  <span
                    className={`h-2 rounded-full transition-[width] motion-reduce:transition-none ${
                      isCurrent ? 'w-5 bg-highlight' : 'w-2 bg-line/80'
                    }`}
                  />
                </button>
              )
            })}
          </div>
          <button
            type="button"
            onClick={toggle}
            aria-label={paused ? 'Play the banner' : 'Pause the banner'}
            data-cy="need-toggle"
            className="flex h-11 w-11 items-center justify-center rounded-full md:bg-brand hover:bg-white/15 focus-visible:-outline-offset-2 focus-visible:outline-white"
          >
            {paused ? (
              <Play size={18} fill="currentColor" aria-hidden="true" />
            ) : (
              <Pause size={18} fill="currentColor" aria-hidden="true" />
            )}
          </button>
        </div>
      )}
    </section>
  )
}

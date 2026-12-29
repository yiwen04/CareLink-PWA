import { useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import { useHeroMonth } from '../hooks/useHeroMonth'
import { useHeroMonths } from '../hooks/useHeroMonths'
import HeroMarkPaidSheet from '../components/HeroMarkPaidSheet'
import HeroMonthBars from '../components/HeroMonthBars'
import HeroMonthRow from '../components/HeroMonthRow'
import HeroMonthTable from '../components/HeroMonthTable'
import HeroPaidSheet from '../components/HeroPaidSheet'
import HeroPendingSheet from '../components/HeroPendingSheet'
import PendingList from '../components/PendingList'
import { currentMonth, monthName, pickerMonths } from '../utils/heroMonths'
import { countByStatus, filterRows, MONTH_FILTERS, readFilter, readMonth } from '../utils/heroMonthList'

// Admin: who has given this month, and who has not (US10).
// The month and filter live in the address (?month=2027-01-01&show=pending),
// so Back and refresh keep them.
export default function AdminHeroes() {
  const [searchParams, setSearchParams] = useSearchParams()
  const period = readMonth(searchParams.get('month'))
  const filter = readFilter(searchParams.get('show'))
  const month = monthName(period)

  const { rows, loading, error, reload } = useHeroMonth(period)
  const graph = useHeroMonths() // the latest months, whatever month is picked
  const { refreshCounts } = useOutletContext() // the number in the admin menu
  const [flash, setFlash] = useState(null) // e.g. "Confirmed Aisha's January 2027 gift."
  const [open, setOpen] = useState(null) // the row whose pop-up is open

  const counts = countByStatus(rows)
  const shown = filterRows(rows, filter)

  function show(nextPeriod, nextFilter) {
    setFlash(null)
    const params = {}
    if (nextPeriod !== currentMonth()) params.month = nextPeriod
    if (nextFilter !== 'all') params.show = nextFilter
    setSearchParams(params, { replace: true }) // doesn't fill up the Back history
  }

  function openRow(row) {
    setFlash(null)
    setOpen(row)
  }

  // Load again even after a plain Close: the pop-up may have resent an e-receipt,
  // or found that someone else already handled this row
  function closeSheet(message = null) {
    setOpen(null)
    setFlash(message)
    reload()
    graph.reload()
    refreshCounts()
  }

  const sheetProps = open && { row: open, month, onDone: closeSheet, onClose: () => closeSheet() }
  const filterLabel = MONTH_FILTERS.find((f) => f.id === filter).label

  return (
    <div>
      <h1 className="font-display text-[34px] font-extrabold leading-[1.1] tracking-[-0.03em] text-brand lg:text-[40px]">
        Kids Heroes
      </h1>
      <p className="mt-2 text-muted lg:text-[17px]">See who has given each month, and check their receipts.</p>

      <HeroMonthBars {...graph} />

      <div className="mt-4 flex flex-col gap-4 lg:mt-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <label htmlFor="hero-month" className="mb-2 block font-semibold text-ink">
            Month
          </label>
          <select
            id="hero-month"
            value={period}
            onChange={(e) => show(e.target.value, filter)}
            className="min-h-12 w-full rounded-[14px] border border-line bg-white px-4 text-ink md:w-60"
            data-cy="hero-month-picker"
          >
            {pickerMonths().map((m) => (
              <option key={m} value={m}>
                {monthName(m)}
              </option>
            ))}
          </select>
        </div>

        {/* The counts are also the filter */}
        <div role="group" aria-label="Show by status" className="flex flex-wrap gap-2">
          {MONTH_FILTERS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => show(period, id)}
              className={`min-h-11 rounded-full border px-4 text-[15px] font-semibold transition-colors ${
                filter === id ? 'border-primary bg-primary text-white' : 'border-line bg-white text-brand hover:bg-accent'
              }`}
              data-cy={`hero-filter-${id}`}
            >
              {label}
              {!loading && !error && <span className="ml-1.5 tabular-nums">{counts[id]}</span>}
            </button>
          ))}
        </div>
      </div>

      {flash && (
        <p role="status" className="mt-4 rounded-xl bg-green-100 px-4 py-3 text-sm text-green-800" data-cy="heroes-flash">
          {flash}
        </p>
      )}

      <PendingList
        items={shown}
        loading={loading}
        error={error}
        reload={reload}
        emptyTitle={filter === 'all' ? `No Kids Heroes for ${month}` : `${filterLabel}: none for ${month}`}
        emptyText={
          filter === 'all'
            ? 'Active Kids Heroes appear here from the first month we track for them.'
            : 'Choose All to see everyone.'
        }
        renderItem={(row) => <HeroMonthRow row={row} onOpen={openRow} />}
        getKey={(row) => row.subscription_id}
        table={<HeroMonthTable rows={shown} month={month} onOpen={openRow} />}
        cy="hero-months"
      />

      {open?.month_status === 'pending' && <HeroPendingSheet {...sheetProps} />}
      {open?.month_status === 'paid' && <HeroPaidSheet {...sheetProps} />}
      {(open?.month_status === 'not_paid' || open?.month_status === 'missed') && (
        <HeroMarkPaidSheet {...sheetProps} period={period} />
      )}
    </div>
  )
}

import { useOutletContext } from 'react-router-dom'
import HeroMonthBars from '../components/HeroMonthBars'
import OverviewExpenses from '../components/OverviewExpenses'
import OverviewHeroes from '../components/OverviewHeroes'
import OverviewPledges from '../components/OverviewPledges'
import OverviewRevenue from '../components/OverviewRevenue'
import OverviewWaiting from '../components/OverviewWaiting'
import { useAdminOverview } from '../hooks/useAdminOverview'
import { useHeroMonths } from '../hooks/useHeroMonths'
import { useMonthlyReport } from '../hooks/useMonthlyReport'
import { currentMonth, monthName } from '../utils/heroMonths'

// Admin: this month at a glance (US11). Each part loads and fails on its own.
export default function AdminOverview() {
  const { counts } = useOutletContext() // the same numbers as in the admin menu
  const heroes = useAdminOverview()
  // The database's month, so every number on the page is about the same month
  const period = heroes.overview?.month ?? currentMonth()
  const report = useMonthlyReport(period)
  const graph = useHeroMonths()

  return (
    <div>
      <h1 className="font-display text-[34px] font-extrabold leading-[1.1] tracking-[-0.03em] text-brand lg:text-[40px]">
        Overview
      </h1>
      <p className="mt-2 text-muted lg:text-[17px]" data-cy="overview-month">
        {monthName(period)}
      </p>

      <div className="mt-5 grid gap-4 lg:mt-6 xl:gap-5">
        <OverviewRevenue {...heroes} />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 xl:gap-5">
          <OverviewHeroes {...heroes} />
          <OverviewPledges {...report} />
          <OverviewWaiting counts={counts} className="md:col-span-2 xl:col-span-1" />
        </div>
        <div className="grid gap-4 xl:grid-cols-2 xl:gap-5">
          <HeroMonthBars {...graph} className="min-w-0" />
          <OverviewExpenses {...report} period={period} />
        </div>
      </div>
    </div>
  )
}

import { useHeroReminders } from '../hooks/useHeroReminders'

// "Monthly reminder emails" on the donor's Kids Hero page.
// initial: reminders_enabled from get_hero_status.
export default function HeroReminderSwitch({ heroId, initial }) {
  const { enabled, saving, error, toggle } = useHeroReminders(heroId, initial)

  return (
    <div className="mt-5 border-t border-line pt-5">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p id="reminder-label" className="font-semibold text-ink">Monthly reminder emails</p>
          <p id="reminder-help" className="mt-0.5 text-sm text-muted">
            One gentle email if we haven't recorded your gift that month.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-labelledby="reminder-label"
          aria-describedby="reminder-help"
          onClick={toggle}
          disabled={saving}
          className="flex min-h-11 shrink-0 items-center gap-2 rounded-full font-semibold text-brand disabled:opacity-60"
          data-cy="hero-reminders"
        >
          <span aria-hidden="true">{enabled ? 'On' : 'Off'}</span>
          <span className={`flex h-7 w-12 items-center rounded-full p-1 transition-colors ${enabled ? 'bg-primary' : 'bg-muted'}`}>
            <span className={`h-5 w-5 rounded-full bg-white transition-transform ${enabled ? 'translate-x-5' : ''}`} />
          </span>
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-urgent-text" data-cy="hero-reminders-error">
          {error}
        </p>
      )}
    </div>
  )
}

import DateField from './DateField'
import { deliveryDetails } from '../config/delivery'
import { DELIVERY_METHODS, lastExpectedDate } from '../utils/delivery'
import { todayInKL } from '../utils/slip'

// How and when the donor will send the item, on the pledge form.
// values, errors: { method, date }. onChange(name, value).
export default function DeliveryFields({ values, errors, onChange }) {
  const today = todayInKL()
  return (
    <div className="mt-6 grid gap-5">
      <fieldset aria-describedby={errors.method ? 'delivery-method-error' : undefined}>
        <legend className="mb-2 font-semibold text-ink">How will you send it?</legend>
        <div className="grid gap-3 md:grid-cols-2">
          {DELIVERY_METHODS.map((method) => (
            <label
              key={method.value}
              className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border bg-white px-4 py-2.5 has-checked:border-primary has-checked:bg-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary ${
                errors.method ? 'border-urgent-text' : 'border-muted/70'
              }`}
              data-cy={`delivery-${method.value}`}
            >
              <input
                type="radio"
                name="delivery_method"
                value={method.value}
                checked={values.method === method.value}
                onChange={() => onChange('method', method.value)}
                className="h-5 w-5 shrink-0 accent-primary"
              />
              <span>
                <span className="block font-semibold text-ink">{method.label}</span>
                <span className="block text-sm text-muted">{method.hint}</span>
              </span>
            </label>
          ))}
        </div>
        {errors.method && (
          <p id="delivery-method-error" role="alert" className="mt-1 text-sm text-urgent-text">
            {errors.method}
          </p>
        )}
      </fieldset>

      <DateField
        id="expected-date"
        name="expected_date"
        label="Expected date"
        hint={`This is your plan, not an appointment. Please contact ${deliveryDetails.contactShortName} first to agree a day and time.`}
        error={errors.date}
        value={values.date}
        onChange={(date) => onChange('date', date)}
        min={today}
        max={lastExpectedDate(today)}
        dataCy="expected-date"
      />
    </div>
  )
}

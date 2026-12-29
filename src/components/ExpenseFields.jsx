import DateField from './DateField'
import FormField from './FormField'
import { CATEGORIES, isOldDate, NOTE_MAX, OLDEST_DATE, VENDOR_MAX } from '../utils/expense'
import { todayInKL } from '../utils/slip'

// The inputs of an expense. values: what to show. fromAi: names of the fields
// the AI filled in and nobody has changed yet. onChange(name, value).
export default function ExpenseFields({ values, errors, fromAi, onChange }) {
  const today = todayInKL()
  const hint = (field) => (fromAi.includes(field) ? 'Check this against the receipt.' : undefined)

  const input = (field) => ({
    id: `expense-${field}`,
    name: field,
    value: values[field],
    onChange: (e) => onChange(field, e.target.value),
    'aria-invalid': !!errors[field],
    'aria-describedby': `expense-${field}-msg`,
    'data-cy': `expense-${field}`,
    className: `min-h-[52px] w-full rounded-2xl border bg-white px-4 py-3 text-ink outline-none focus:border-primary focus:ring-1 focus:ring-primary ${
      errors[field] ? 'border-urgent-text' : fromAi.includes(field) ? 'border-needed-text' : 'border-muted/70'
    }`,
  })

  return (
    <div className="space-y-5">
      <FormField id="expense-vendor" label="Vendor" hint={hint('vendor')} error={errors.vendor}>
        <input {...input('vendor')} maxLength={VENDOR_MAX} placeholder="e.g. Kedai Runcit Contoh" />
      </FormField>

      <div className="grid gap-5 sm:grid-cols-2">
        <DateField
          id="expense-expense_date"
          name="expense_date"
          label="Receipt date"
          hint={
            isOldDate(values.expense_date, today)
              ? 'This is more than 12 months ago. Is the year right?'
              : hint('expense_date')
          }
          error={errors.expense_date}
          value={values.expense_date}
          onChange={(date) => onChange('expense_date', date)}
          min={OLDEST_DATE}
          max={today}
          fromAi={fromAi.includes('expense_date')}
          dataCy="expense-expense_date"
        />
        <FormField id="expense-total" label="Total (RM)" hint={hint('total')} error={errors.total}>
          <input {...input('total')} inputMode="decimal" placeholder="0.00" />
        </FormField>
      </div>

      <FormField id="expense-category" label="Category" hint={hint('category')} error={errors.category}>
        <select {...input('category')}>
          <option value="">Choose a category</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </FormField>

      <FormField
        id="expense-note"
        label="Note (optional)"
        hint={`${[...values.note].length}/${NOTE_MAX}. Don't write a child's name.`}
        error={errors.note}
      >
        <textarea {...input('note')} rows={2} />
      </FormField>
    </div>
  )
}

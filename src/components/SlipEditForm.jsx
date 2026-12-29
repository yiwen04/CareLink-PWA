import { useState } from 'react'
import DateField from './DateField'
import FormField from './FormField'
import { SLIP_TEXT_MAX, todayInKL, validateSlipEdit } from '../utils/slip'

const inputClass = 'h-[52px] w-full rounded-2xl border border-muted/70 bg-white px-4 text-ink outline-none focus:border-primary focus:ring-1 focus:ring-primary'

// The admin types the slip details themselves (when the AI got them wrong).
// slip: the current values (to start from). onSave(row) → Promise<boolean>.
export default function SlipEditForm({ slip, saving, onSave, onCancel }) {
  const [values, setValues] = useState({
    amount: slip?.slip_amount != null ? Number(slip.slip_amount).toFixed(2) : '',
    date: slip?.slip_date ?? '',
    reference: slip?.slip_reference ?? '',
    bank: slip?.slip_bank ?? '',
  })
  const [errors, setErrors] = useState({})
  const today = todayInKL()

  function update(e) {
    setValues({ ...values, [e.target.name]: e.target.value })
  }

  function updateDate(date) {
    setValues({ ...values, date })
    setErrors({ ...errors, date: undefined })
  }

  async function submit(e) {
    e.preventDefault()
    const { errors: found, row } = validateSlipEdit(values, today)
    setErrors(found)
    if (Object.keys(found).length > 0) return
    await onSave(row) // the card closes the form if it worked
  }

  return (
    <form onSubmit={submit} noValidate className="mt-3 space-y-4" data-cy="slip-edit-form">
      <FormField id="slip-amount" label="Amount (RM)" error={errors.amount}>
        <input
          id="slip-amount"
          name="amount"
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0.01"
          value={values.amount}
          onChange={update}
          aria-describedby="slip-amount-msg"
          className={inputClass}
          data-cy="slip-edit-amount"
        />
      </FormField>
      <DateField
        id="slip-date"
        name="date"
        label="Transfer date"
        error={errors.date}
        value={values.date}
        onChange={updateDate}
        max={today}
        dataCy="slip-edit-date"
      />
      <FormField id="slip-reference" label="Reference" error={errors.reference}>
        <input
          id="slip-reference"
          name="reference"
          maxLength={SLIP_TEXT_MAX}
          value={values.reference}
          onChange={update}
          aria-describedby="slip-reference-msg"
          className={inputClass}
          data-cy="slip-edit-reference"
        />
      </FormField>
      <FormField id="slip-bank" label="Bank" error={errors.bank}>
        <input
          id="slip-bank"
          name="bank"
          maxLength={SLIP_TEXT_MAX}
          value={values.bank}
          onChange={update}
          aria-describedby="slip-bank-msg"
          className={inputClass}
          data-cy="slip-edit-bank"
        />
      </FormField>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="submit"
          disabled={saving}
          className="min-h-12 rounded-full px-3 font-display font-semibold bg-primary text-white transition-colors hover:bg-brand disabled:opacity-40"
          data-cy="slip-edit-save"
        >
          {saving ? 'Saving…' : 'Save'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="min-h-12 rounded-full px-3 font-display font-semibold border-2 border-primary bg-white text-primary transition-colors hover:bg-accent disabled:opacity-40"
          data-cy="slip-edit-cancel"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import FormField from './FormField'
import { DESCRIPTION_MAX, NAME_MAX, toItemRow, validateItem } from '../utils/validateItem'
import { DEFAULT_ITEM_TYPE, ITEM_TYPES, itemTypeIcon } from '../utils/itemTypes'

// Turn a database row (or nothing, for a new item) into form values.
// Inputs always hold strings, so numbers are converted with String().
// Only the checkbox (accepts_physical) is true / false.
function toFormValues(item) {
  if (!item) {
    return {
      name: '',
      description: '',
      target_qty: '',
      unit_price: '',
      urgency: 'medium',
      item_type: DEFAULT_ITEM_TYPE,
      accepts_physical: false,
    }
  }
  return {
    name: item.name,
    item_type: item.item_type ?? DEFAULT_ITEM_TYPE,
    description: item.description ?? '',
    target_qty: String(item.target_qty),
    unit_price: item.unit_price == null ? '' : String(item.unit_price),
    // Old items may still say "low"; the form only offers Urgent or Needed
    urgency: item.urgency === 'high' ? 'high' : 'medium',
    accepts_physical: item.accepts_physical === true,
  }
}

// Each option uses the same colours as its badge on the list,
// so it never looks like the dark-blue "Save item" button.
// (Tailwind needs full class names written out, so they live here.)
const urgencyOptions = [
  {
    value: 'high',
    label: 'Urgent',
    selected: 'has-checked:border-urgent-text has-checked:bg-urgent-bg has-checked:text-urgent-text',
  },
  {
    value: 'medium',
    label: 'Needed',
    selected: 'has-checked:border-needed-text has-checked:bg-needed-bg has-checked:text-needed-text',
  },
]

// The add/edit form. item = the row being edited, or null when adding.
// save = function from useWishlistItem that writes to Supabase.
export default function ItemForm({ item, save }) {
  const navigate = useNavigate()
  const pledgedQty = item?.pledged_qty ?? 0
  const [values, setValues] = useState(() => toFormValues(item))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)

  // Update one field, and clear its error so the red message goes away while typing
  function update(e) {
    const { name, type, checked } = e.target
    const value = type === 'checkbox' ? checked : e.target.value
    setValues((v) => ({ ...v, [name]: value }))
    setErrors((errs) => ({ ...errs, [name]: undefined }))
  }

  async function handleSubmit(e) {
    e.preventDefault() // stop the browser reloading the page
    setSaveError(null)

    const newErrors = validateItem(values, pledgedQty)
    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) return // fix errors first

    setSaving(true)
    const message = await save(toItemRow(values))
    if (message) {
      setSaving(false)
      setSaveError(message)
      return
    }
    // Saved: back to the list, with a short message to show there
    navigate('/admin/wishlist', {
      replace: true,
      state: { message: `Saved “${values.name.trim()}”.` },
    })
  }

  // Same box style as the other forms; red border when the field has an error
  function inputClass(field) {
    return `min-h-[52px] py-3 w-full rounded-2xl border bg-white px-4 text-ink outline-none focus:border-primary focus:ring-1 focus:ring-primary ${
      errors[field] ? 'border-urgent-text' : 'border-muted/70'
    }`
  }

  // Accessibility: tell screen readers the field is wrong and where the message is
  function a11y(field) {
    return { 'aria-invalid': !!errors[field], 'aria-describedby': `${field}-msg` }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5 rounded-[28px] bg-white p-5 shadow-[0_16px_40px_rgba(27,35,80,0.12)] md:p-8" data-cy="item-form">
      {/* Short fields sit side by side on a computer */}
      <div className="grid gap-5 lg:grid-cols-2">
        <FormField id="name" label="Item name" error={errors.name}>
          <input
            id="name"
            name="name"
            value={values.name}
            onChange={update}
            maxLength={NAME_MAX}
            placeholder="e.g. Rice (10kg bag)"
            className={inputClass('name')}
            data-cy="item-name"
            {...a11y('name')}
          />
        </FormField>

        <FormField id="item_type" label="Item type" error={errors.item_type}>
          <select
            id="item_type"
            name="item_type"
            value={values.item_type}
            onChange={update}
            className={inputClass('item_type')}
            data-cy="item-type"
            {...a11y('item_type')}
          >
            {ITEM_TYPES.map((type) => (
              <option key={type} value={type}>
                {itemTypeIcon(type)} {type}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <FormField
        id="description"
        label="Description (optional)"
        hint={`${[...values.description].length}/${DESCRIPTION_MAX}`}
        error={errors.description}
      >
        <textarea
          id="description"
          name="description"
          rows={3}
          value={values.description}
          onChange={update}
          placeholder="Short note for donors"
          className={inputClass('description')}
          data-cy="item-description"
          {...a11y('description')}
        />
      </FormField>

      <div className="grid gap-5 lg:grid-cols-2">
        <FormField
          id="target_qty"
          label="Target quantity"
          hint={pledgedQty > 0 ? `${pledgedQty} already pledged.` : undefined}
          error={errors.target_qty}
        >
          <input
            id="target_qty"
            name="target_qty"
            inputMode="numeric"
            value={values.target_qty}
            onChange={update}
            placeholder="10"
            className={inputClass('target_qty')}
            data-cy="item-target"
            {...a11y('target_qty')}
          />
        </FormField>

        <FormField
          id="unit_price"
          label="Price per unit (optional)"
          hint="Leave empty if the item has no fixed price."
          error={errors.unit_price}
        >
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted">RM</span>
            <input
              id="unit_price"
              name="unit_price"
              inputMode="decimal"
              value={values.unit_price}
              onChange={update}
              placeholder="0.00"
              className={`${inputClass('unit_price')} pl-12`}
              data-cy="item-price"
              {...a11y('unit_price')}
            />
          </div>
        </FormField>
      </div>

      {/* Urgency: two big tap targets. Real radio buttons underneath, so
          keyboards and screen readers work; has-checked: styles the chosen one.
          The ✓ means the choice isn't shown by colour alone. */}
      <fieldset>
        <legend className="mb-2 font-semibold text-ink">Urgency</legend>
        <div className="grid grid-cols-2 gap-3">
          {urgencyOptions.map((opt) => (
            <label
              key={opt.value}
              className={`group flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-line bg-white font-semibold text-muted has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary ${opt.selected}`}
              data-cy={`item-urgency-${opt.value}`}
            >
              <input
                type="radio"
                name="urgency"
                value={opt.value}
                checked={values.urgency === opt.value}
                onChange={update}
                className="sr-only"
              />
              <span aria-hidden="true" className="hidden group-has-checked:inline">✓</span>
              {opt.label}
            </label>
          ))}
        </div>
        {errors.urgency && <p className="mt-1 text-sm text-urgent-text">{errors.urgency}</p>}
      </fieldset>

      {/* Off by default, so bills are never offered as goods (US13) */}
      <label className="flex cursor-pointer items-start gap-3 py-2">
        <input
          type="checkbox"
          name="accepts_physical"
          checked={values.accepts_physical}
          onChange={update}
          aria-describedby="accepts_physical-msg"
          className="mt-0.5 h-5 w-5 shrink-0 accent-primary"
          data-cy="item-accepts-physical"
        />
        <span>
          <span className="block font-semibold text-ink">Donors can send this item</span>
          <span id="accepts_physical-msg" className="mt-0.5 block text-sm text-muted">
            They can bring it or send it by courier instead of transferring money. Leave this off for bills.
          </span>
        </span>
      </label>

      {saveError && (
        <p role="alert" className="rounded-xl bg-urgent-bg px-4 py-3 text-sm text-urgent-text" data-cy="item-save-error">
          {saveError}
        </p>
      )}

      {/* Cancel + Save, side by side like the Figma sheet */}
      <div className="grid grid-cols-2 gap-3 pt-2">
        <Link
          to="/admin/wishlist"
          className="flex items-center justify-center min-h-12 rounded-full px-3 font-display font-semibold border-2 border-primary text-primary transition-colors hover:bg-accent"
          data-cy="item-cancel"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={saving}
          className="min-h-12 rounded-full px-3 font-display font-semibold bg-primary text-white transition-colors hover:bg-brand disabled:opacity-60"
          data-cy="item-save"
        >
          {saving ? 'Saving…' : 'Save item'}
        </button>
      </div>
    </form>
  )
}

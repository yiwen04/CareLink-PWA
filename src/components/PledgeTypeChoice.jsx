const OPTIONS = [
  { value: 'money', label: 'Transfer money' },
  { value: 'item', label: 'Send the item' },
]

// The two ways to give, at the top of the pledge form. Only for items that accept goods.
// value: 'money' or 'item'. onChange(value).
export default function PledgeTypeChoice({ value, onChange }) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold text-ink">How would you like to give?</legend>
      <div className="grid grid-cols-2 gap-3">
        {OPTIONS.map((option) => (
          <label
            key={option.value}
            className="group flex min-h-12 cursor-pointer items-center justify-center gap-1 rounded-full border-2 border-line bg-white px-1 text-center text-sm font-semibold whitespace-nowrap text-muted md:text-base has-checked:border-primary has-checked:bg-accent has-checked:text-brand has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary"
            data-cy={`pledge-type-${option.value}`}
          >
            <input
              type="radio"
              name="pledge_type"
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            <span aria-hidden="true" className="hidden group-has-checked:inline">✓</span>
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

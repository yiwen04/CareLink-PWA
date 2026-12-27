import { tierAmountText } from '../utils/heroAmount'

// One monthly amount on the Kids Heroes page: three of these sit side by side.
// A real radio button sits underneath (hidden with sr-only), so keyboards
// and screen readers work. "has-checked:" fills the box when it is chosen.
export default function TierOption({ tier, checked, onChange }) {
  const { main, sub } = tierAmountText(tier)

  return (
    <label
      className="relative flex min-h-[76px] cursor-pointer flex-col items-center justify-center rounded-[18px] border-2 border-line bg-white px-1 py-2 text-center text-brand transition-colors hover:border-primary has-checked:border-primary has-checked:bg-primary has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary lg:min-h-[104px] lg:rounded-[20px]"
      data-cy={`hero-tier-${tier.is_custom ? 'custom' : Number(tier.amount)}`}
    >
      <input
        type="radio"
        name="hero-tier"
        value={tier.id}
        checked={checked}
        onChange={() => onChange(tier.id)}
        className="sr-only"
      />
      <span className="font-display text-xl font-bold leading-tight lg:text-[26px]">{main}</span>
      <span className="mt-0.5 text-sm lg:mt-1">{sub}</span>
    </label>
  )
}

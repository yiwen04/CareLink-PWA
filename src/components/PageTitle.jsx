// Centred page heading used on the public pages ("WISHLIST", "KIDS HEROES").
// Pass the title in any case: it is shown uppercase with wide letter spacing.
export default function PageTitle({ title, description }) {
  return (
    <header className="pb-6 pt-8 text-center">
      <h1 className="font-display text-2xl font-semibold uppercase tracking-[0.25em] text-brand">{title}</h1>
      {description && <p className="mx-auto mt-2 max-w-xs text-sm text-muted">{description}</p>}
    </header>
  )
}

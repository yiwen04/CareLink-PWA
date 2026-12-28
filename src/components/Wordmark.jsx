// "CareLink" text logo: "Care" in navy, "Link" in the darker theme yellow
// (the normal yellow is too light to read on white).
export default function Wordmark() {
  return (
    <span className="whitespace-nowrap font-display text-2xl font-extrabold tracking-[-0.03em] lg:text-[26px]">
      <span className="text-brand">Care</span>
      <span className="text-highlight-dark">Link</span>
    </span>
  )
}

// Large page heading used on the public pages ("Wishlist", "Kids Heroes").
// Phone and tablet: the description sits below. Computer: to the right of the title.
// sentence: for a whole sentence ("Thank you, …!"). Smaller, with the description always below.
export default function PageTitle({ title, description, sentence = false }) {
  if (sentence) {
    return (
      <header className="pb-5 lg:pb-8">
        <h1 className="font-display text-[38px] font-extrabold leading-[1.05] tracking-[-0.04em] break-words text-brand lg:text-[64px] lg:leading-none">
          {title}
        </h1>
        {description && <p className="mt-3 text-[17px] leading-normal text-ink lg:mt-4 lg:text-[19px]">{description}</p>}
      </header>
    )
  }

  return (
    <header className="pb-5 lg:flex lg:items-end lg:justify-between lg:gap-6 lg:pb-12">
      <h1 className="font-display text-[52px] font-extrabold leading-none tracking-[-0.04em] text-brand lg:text-[88px] lg:leading-[0.95]">
        {title}
      </h1>
      {description && (
        <p className="mt-3 text-[17px] leading-normal text-ink lg:mt-0 lg:max-w-[360px] lg:text-[19px]">{description}</p>
      )}
    </header>
  )
}

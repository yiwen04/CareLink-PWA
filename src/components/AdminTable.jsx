// The white table used on admin pages on a computer (lg). Phones and tablets show cards instead.
// caption: read by screen readers only. columns: [{ label, align: 'right', hidden: true }]
// (hidden: the heading is for screen readers only, e.g. above the "Check" links).
// children: the <tr> rows. Start each row with <th scope="row">.
export default function AdminTable({ caption, columns, children, cy }) {
  return (
    // A very long word scrolls inside this box, never the whole page
    <div className="overflow-x-auto rounded-3xl bg-white shadow-[0_8px_24px_rgba(27,35,80,0.07)]">
      <table
        className="w-full text-left text-[15px] xl:text-base [&_td]:px-2.5 [&_td]:py-4 [&_td]:align-top xl:[&_td]:px-4 xl:[&_td]:py-5 [&_th]:px-2.5 [&_th]:py-4 [&_th]:align-top xl:[&_th]:px-4 xl:[&_th]:py-5 [&_tr>*:first-child]:pl-5 xl:[&_tr>*:first-child]:pl-6 [&_tr>*:last-child]:pr-5 xl:[&_tr>*:last-child]:pr-6"
        data-cy={cy}
      >
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line">
            {columns.map(({ label, align, hidden }) => (
              <th
                key={label}
                scope="col"
                className={`whitespace-nowrap text-[15px] font-medium text-muted ${align === 'right' ? 'text-right' : ''}`}
              >
                {hidden ? <span className="sr-only">{label}</span> : label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  )
}

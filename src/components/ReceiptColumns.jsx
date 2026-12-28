// Layout of the two admin detail pages (pledge and Kids Hero).
// Phone and tablet: details, transfer receipt, then the rest, one under the other.
// Computer: the receipt large on the left; details and the rest on the right.
export default function ReceiptColumns({ details, receipt, children }) {
  return (
    <div className="mt-4 grid gap-4 lg:mt-6 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-x-8 xl:gap-x-12">
      <div className="min-w-0 lg:col-start-2 lg:row-start-1">{details}</div>
      <section className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
        <h2 className="mb-2 font-display text-xl font-bold tracking-[-0.02em] text-brand">Transfer receipt</h2>
        {receipt}
      </section>
      <div className="min-w-0 space-y-4 lg:col-start-2 lg:row-start-2">{children}</div>
    </div>
  )
}

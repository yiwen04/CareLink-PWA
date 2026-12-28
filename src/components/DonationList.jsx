import DonationCard from './DonationCard'

// A list of donation cards.
// rows: what to show. donations: the result of useMyDonations (for the e-receipt downloads).
// className: spacing or columns for the list.
export default function DonationList({ rows, donations, className = 'space-y-3' }) {
  const { downloading, downloadError, downloadReceipt } = donations
  return (
    <ul className={className}>
      {rows.map((row) => (
        <DonationCard
          key={`${row.kind}-${row.id}`}
          row={row}
          downloading={downloading === row.id}
          downloadError={downloadError?.id === row.id ? downloadError.message : null}
          onDownload={downloadReceipt}
        />
      ))}
    </ul>
  )
}

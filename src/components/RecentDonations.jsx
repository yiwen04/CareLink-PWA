import { useRecentDonations } from '../hooks/useRecentDonations'
import PendingList from './PendingList'
import RecentRow from './RecentRow'
import RecentTable from './RecentTable'

// The "Recent" tab on Donations: approved pledges and Kids Heroes, newest
// first. Its own component so the data only loads when the tab is open.
export default function RecentDonations() {
  const { rows, loading, error, reload } = useRecentDonations()

  return (
    <>
      <p className="mt-4 text-[15px] text-muted">
        Approved donations, newest first. Open one to view, issue or resend its receipt.
      </p>
      <PendingList
        items={rows}
        loading={loading}
        error={error}
        reload={reload}
        emptyTitle="No approved donations yet"
        emptyText="Confirmed pledges and active Kids Heroes will appear here."
        renderItem={(row) => <RecentRow row={row} />}
        getKey={(row) => row.key}
        table={<RecentTable rows={rows} />}
        cy="recent"
      />
    </>
  )
}

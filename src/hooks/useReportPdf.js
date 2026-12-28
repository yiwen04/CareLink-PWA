import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { reportFileName } from '../utils/report'

// Admin: download the report of one month as a PDF, made by the expense-report
// Edge Function. Returns { download(period), downloading, error }.
export function useReportPdf() {
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState(null)

  async function download(period) {
    setDownloading(true)
    setError(null)
    const { data, error: failed } = await supabase.functions.invoke('expense-report', { body: { month: period } })
    setDownloading(false)
    if (failed || !(data instanceof Blob)) {
      setError("Couldn't make the PDF. Try again in a moment.")
      return
    }
    // A temporary address for the file in this browser, clicked for the admin
    const url = URL.createObjectURL(data)
    const link = document.createElement('a')
    link.href = url
    link.download = reportFileName(period)
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 60_000) // after the download has started
  }

  return { download, downloading, error }
}

import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { sameVendor } from '../utils/expense'
import { formatSlipDate } from '../utils/slip'

// Is there another expense with the same vendor, date and total?
// row: checked values from validateExpense. ownId: this expense, left out.
// Returns that expense ({ id, status }) or null. A failed check stays quiet:
// it is only a warning and never blocks saving.
export function useDuplicateExpense(row, ownId) {
  const { vendor, expense_date: date, total } = row
  // Half-typed dates are not looked up
  const key = vendor && formatSlipDate(date) && total ? JSON.stringify([vendor, date, total]) : null
  const [found, setFound] = useState({ key: null, match: null })

  useEffect(() => {
    if (!key) return
    let ignore = false
    // Wait until the admin stops typing for a moment
    const timer = setTimeout(async () => {
      const { data } = await supabase
        .from('expenses')
        .select('id, vendor, status')
        .eq('expense_date', date)
        .eq('total', total)
      const match = data?.find((e) => e.id !== ownId && sameVendor(e.vendor, vendor)) ?? null
      if (!ignore) setFound({ key, match })
    }, 400)
    return () => {
      ignore = true
      clearTimeout(timer)
    }
  }, [key, vendor, date, total, ownId])

  return found.key === key ? found.match : null
}

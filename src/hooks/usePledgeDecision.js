import { usePendingDecision } from './usePendingDecision'

// Confirm or decline one pledge: decide('confirmed') or decide('rejected').
// For an item offer these mean Received and Not received (US13).
// Shares the "only if still pending" logic with Kids Heroes.
export function usePledgeDecision(id) {
  return usePendingDecision('pledges', id)
}

// NGO details printed on every e-receipt (issue-receipt function).
// PLACEHOLDER values: replace them with the home's real, public details
// before going live, then redeploy issue-receipt.
// Only organisation details here: never a child's name or a private person.

export const NGO = {
  NGO_NAME: 'PLACEHOLDER Children\'s Home',
  REG_NO: 'PLACEHOLDER-REG-0000',
  ADDRESS: 'PLACEHOLDER Street 1, 00000 Placeholder City, Placeholder State, Malaysia',
  PHONE: '+60 0-0000 0000',
  EMAIL: 'placeholder@example.org',
  WEBSITE: 'https://example.org',
} as const

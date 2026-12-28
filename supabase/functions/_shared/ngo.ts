// The home's details, printed on every e-receipt (issue-receipt) and on the
// monthly report (expense-report). Source: the home's own website.
// After a change, deploy both functions again.
// Only organisation details here: never a child's name or a private person.

export const NGO = {
  NGO_NAME: 'Pertubuhan Kebajikan dan Penjagaan Kanak-Kanak Kurang Upaya Negeri Johor',
  REG_NO: '', // empty until the home confirms it: an empty value is not printed
  ADDRESS: 'No. 1, Jalan Keembong 45, Taman Johor Jaya, 81100 Johor Bahru, Johor',
  PHONE: '+607-351 8055',
  EMAIL: 'pertubuhankebajikanoku@gmail.com',
  WEBSITE: 'https://specialchildrenhome.org.my/',
}

// The lines under the home's name. An empty detail is left out, label included.
export function ngoLines(ngo: typeof NGO = NGO): string[] {
  const labelled = (label: string, value: string) => (value.trim() ? `${label}: ${value.trim()}` : '')
  return [
    labelled('Registration no.', ngo.REG_NO),
    ngo.ADDRESS.trim(),
    [labelled('Tel', ngo.PHONE), labelled('Email', ngo.EMAIL)].filter(Boolean).join('   '),
    ngo.WEBSITE.trim(),
  ].filter(Boolean)
}

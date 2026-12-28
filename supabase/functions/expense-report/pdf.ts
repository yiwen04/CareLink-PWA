// Builds the monthly report PDF (A4 portrait, one page, standard fonts only).
// Totals only: no donor names, emails or receipt images. Same look as the e-receipt.

import { PDFDocument, type PDFFont, rgb, StandardFonts } from 'npm:pdf-lib@1.17.1'
import { NGO, ngoLines } from '../_shared/ngo.ts'
import { formatReceiptDate, formatRM, toWinAnsi, wrapText } from '../issue-receipt/receipt.ts'
import { DONATION_LABELS, formatSigned, type MonthlyReport, monthTitle, share } from './report.ts'

function hex(color: string) {
  const n = parseInt(color.slice(1), 16)
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}

const BRAND = hex('#2A2A6E')
const LINK = hex('#AA8B0E') // only for "Link" in the wordmark
const INK = hex('#1B1B33')
const MUTED = hex('#54546E')
const LINE = hex('#DDD8EE')
const ACCENT = hex('#E8E4F6')

const A4: [number, number] = [595.28, 841.89]
const MARGIN = 48

// madeAt: ISO timestamp, printed as the Malaysia date
export async function buildReportPdf(report: MonthlyReport, madeAt: string): Promise<Uint8Array> {
  const title = `Monthly report, ${monthTitle(report.month)}`
  const doc = await PDFDocument.create()
  doc.setTitle(title)
  doc.setAuthor(NGO.NGO_NAME)
  doc.setCreator('CareLink')

  const page = doc.addPage(A4)
  const regular = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const right = page.getWidth() - MARGIN
  const contentWidth = right - MARGIN
  let y = page.getHeight() - MARGIN

  type Style = { size: number; font: PDFFont; color: ReturnType<typeof rgb> }
  // Wrapped text; moves y down
  const write = (text: string, style: Style, gap = 3) => {
    for (const line of wrapText(toWinAnsi(text), contentWidth, (s) => style.font.widthOfTextAtSize(s, style.size))) {
      y -= style.size
      page.drawText(line, { x: MARGIN, y, ...style })
      y -= gap
    }
  }
  const drawRight = (text: string, edge: number, style: Style) =>
    page.drawText(text, { x: edge - style.font.widthOfTextAtSize(text, style.size), y, ...style })
  const rule = () => page.drawLine({ start: { x: MARGIN, y }, end: { x: right, y }, thickness: 1, color: LINE })

  // ---------- Header ----------
  const markSize = 26
  y -= markSize
  page.drawText('Care', { x: MARGIN, y, size: markSize, font: bold, color: BRAND })
  page.drawText('Link', { x: MARGIN + bold.widthOfTextAtSize('Care', markSize), y, size: markSize, font: bold, color: LINK })
  y -= 16
  write(NGO.NGO_NAME, { size: 11, font: bold, color: INK })
  for (const line of ngoLines()) write(line, { size: 9, font: regular, color: MUTED })

  y -= 10
  rule()
  y -= 16
  write(title, { size: 18, font: bold, color: BRAND }, 6)
  if (report.is_current) write('Month to date: this month is not finished yet.', { size: 10, font: regular, color: INK })
  write(`Date made: ${formatReceiptDate(madeAt)}`, { size: 10, font: regular, color: MUTED })

  // ---------- Tables ----------
  const amountEdge = right - 80 // the last 80 pt are for the share
  const row = (label: string, amount: string, part: string | null, strong = false) => {
    const style = { size: 10.5, font: strong ? bold : regular, color: INK }
    y -= 18
    page.drawText(label, { x: MARGIN, y, ...style })
    drawRight(amount, part === null ? right : amountEdge, style)
    if (part !== null) drawRight(part, right, style)
    y -= 6
    rule()
  }

  y -= 16
  write('Donations received through CareLink', { size: 13, font: bold, color: BRAND }, 0)
  for (const [key, label] of DONATION_LABELS) row(label, formatRM(report.donations[key]), null)
  row('Total received through CareLink', formatRM(report.donations_total), null, true)
  y -= 6
  write('Donations the home received outside CareLink are not included.', { size: 9, font: regular, color: MUTED })

  y -= 26
  write('Expenses by category', { size: 13, font: bold, color: BRAND }, 0)
  const small = { size: 9, font: regular, color: MUTED }
  drawRight('Amount', amountEdge, small)
  drawRight('Share', right, small)
  for (const { category, total } of report.expenses) {
    row(category, formatRM(total), share(total, report.expenses_total))
  }
  row('Total expenses', formatRM(report.expenses_total), share(report.expenses_total, report.expenses_total), true)
  if (report.expenses_total === 0) {
    y -= 8
    write('No confirmed expenses this month.', { size: 10, font: regular, color: MUTED })
  }

  // ---------- Difference ----------
  y -= 24
  const boxHeight = 54
  page.drawRectangle({ x: MARGIN, y: y - boxHeight, width: contentWidth, height: boxHeight, color: ACCENT })
  page.drawText('Difference (CareLink donations minus expenses)', {
    x: MARGIN + 14, y: y - 20, size: 9.5, font: regular, color: MUTED,
  })
  page.drawText(formatSigned(report.difference), { x: MARGIN + 14, y: y - 42, size: 18, font: bold, color: BRAND })

  // ---------- Footer (pinned to the bottom of the page) ----------
  y = MARGIN + 34
  rule()
  y -= 6
  write('Donations are counted by the date of the e-receipt, expenses by the date on the receipt (Malaysia time).', {
    size: 8.5, font: regular, color: MUTED,
  })
  write('Prepared from records in CareLink. Not an audited statement.', { size: 8.5, font: bold, color: MUTED })

  return await doc.save()
}

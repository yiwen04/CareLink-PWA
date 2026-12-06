// Builds the e-receipt PDF (A5 portrait, standard fonts only).
// Colours come from docs/DESIGN.md.

import { PDFDocument, type PDFFont, type PDFPage, rgb, StandardFonts } from 'npm:pdf-lib@1.17.1'
import { NGO } from '../_shared/ngo.ts'
import { formatReceiptDate, formatRM, toWinAnsi, wrapText } from './receipt.ts'

export type ReceiptPdfData = {
  receiptNo: string
  issuedAt: string // ISO timestamp
  donorName: string
  description: string
  amount: number
  slipReference: string | null
}

function hex(color: string) {
  const n = parseInt(color.slice(1), 16)
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}

const BRAND = hex('#2A2A6E') // navy: "Care", headings
const LINK = hex('#AA8B0E') // highlight-dark: only for "Link" in the wordmark
const INK = hex('#1B1B33') // body text
const MUTED = hex('#54546E') // labels, small print
const LINE = hex('#DDD8EE') // dividers
const ACCENT = hex('#E8E4F6') // amount box fill

const A5: [number, number] = [419.53, 595.28]
const MARGIN = 36

export async function buildReceiptPdf(data: ReceiptPdfData): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  doc.setTitle(`Donation receipt ${data.receiptNo}`)
  doc.setAuthor(NGO.NGO_NAME)
  doc.setCreator('CareLink')

  const page = doc.addPage(A5)
  const regular = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const width = page.getWidth()
  const contentWidth = width - MARGIN * 2
  let y = page.getHeight() - MARGIN

  // Draws wrapped text and moves y down. Returns nothing.
  const write = (
    p: PDFPage,
    text: string,
    opts: { x: number; size: number; font: PDFFont; color: ReturnType<typeof rgb>; maxWidth: number; gap?: number },
  ) => {
    const lines = wrapText(toWinAnsi(text), opts.maxWidth, (s) => opts.font.widthOfTextAtSize(s, opts.size))
    for (const line of lines) {
      y -= opts.size
      p.drawText(line, { x: opts.x, y, size: opts.size, font: opts.font, color: opts.color })
      y -= opts.gap ?? 3
    }
  }

  // ---------- Header: wordmark + title ----------
  const markSize = 24
  y -= markSize
  page.drawText('Care', { x: MARGIN, y, size: markSize, font: bold, color: BRAND })
  page.drawText('Link', { x: MARGIN + bold.widthOfTextAtSize('Care', markSize), y, size: markSize, font: bold, color: LINK })
  y -= 14
  write(page, 'OFFICIAL DONATION RECEIPT', { x: MARGIN, size: 11, font: bold, color: BRAND, maxWidth: contentWidth })

  // ---------- NGO block ----------
  y -= 8
  write(page, NGO.NGO_NAME, { x: MARGIN, size: 10, font: bold, color: INK, maxWidth: contentWidth })
  const small = { x: MARGIN, size: 8.5, font: regular, color: MUTED, maxWidth: contentWidth, gap: 2.5 }
  write(page, `Registration no.: ${NGO.REG_NO}`, small)
  write(page, NGO.ADDRESS, small)
  write(page, `Tel: ${NGO.PHONE}   Email: ${NGO.EMAIL}`, small)
  write(page, NGO.WEBSITE, small)

  y -= 10
  page.drawLine({ start: { x: MARGIN, y }, end: { x: width - MARGIN, y }, thickness: 1, color: LINE })
  y -= 14

  // ---------- Details ----------
  const labelWidth = 104
  const valueX = MARGIN + labelWidth
  const valueWidth = contentWidth - labelWidth
  const row = (label: string, value: string) => {
    const top = y
    page.drawText(toWinAnsi(label), { x: MARGIN, y: top - 10, size: 9, font: regular, color: MUTED })
    write(page, value, { x: valueX, size: 10, font: bold, color: INK, maxWidth: valueWidth })
    y = Math.min(y, top - 13) - 7
  }
  row('Receipt no.', data.receiptNo)
  row('Date issued', formatReceiptDate(data.issuedAt))
  row('Received from', data.donorName)
  row('Description', data.description)
  row('Payment method', 'Bank transfer')
  if (data.slipReference?.trim()) row('Slip reference', data.slipReference.trim())

  // ---------- Amount box ----------
  y -= 6
  const boxHeight = 54
  page.drawRectangle({ x: MARGIN, y: y - boxHeight, width: contentWidth, height: boxHeight, color: ACCENT })
  page.drawText('Amount received', { x: MARGIN + 14, y: y - 20, size: 9, font: regular, color: MUTED })
  page.drawText(formatRM(data.amount), { x: MARGIN + 14, y: y - 42, size: 18, font: bold, color: BRAND })
  y -= boxHeight

  // ---------- Footer (pinned to the bottom of the page) ----------
  const footerTop = MARGIN + 34
  page.drawLine({ start: { x: MARGIN, y: footerTop }, end: { x: width - MARGIN, y: footerTop }, thickness: 1, color: LINE })
  page.drawText('Thank you for supporting our children.', { x: MARGIN, y: footerTop - 16, size: 10, font: bold, color: BRAND })
  page.drawText('This is a computer-generated receipt; no signature required.', {
    x: MARGIN,
    y: footerTop - 30,
    size: 8,
    font: regular,
    color: MUTED,
  })

  return await doc.save()
}

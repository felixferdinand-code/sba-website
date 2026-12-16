import PDFDocument from 'pdfkit'

const NAVY = '#161616'
const ORANGE = '#E8CCA7'
const GRAY = '#7D756A'
const LIGHT = '#F3F0EA'

function idr(n) {
  return 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID')
}

function dateId(value) {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
}

function customizationText(item) {
  if (!item.customization) return ''
  try {
    const c = typeof item.customization === 'string' ? JSON.parse(item.customization) : item.customization
    return c?.summary ? `Kustomisasi: ${c.summary}` : ''
  } catch {
    return ''
  }
}

export function streamQuotationPdf(res, quote, items) {
  const doc = new PDFDocument({ size: 'A4', margin: 48, info: { Title: `Quotation ${quote.number}` } })
  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader('Content-Disposition', `attachment; filename="${quote.number}.pdf"`)
  doc.pipe(res)

  const left = 48
  const right = 595 - 48
  const width = right - left

  // Header band
  doc.rect(0, 0, 595, 110).fill(NAVY)
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(22).text('SBA', left, 38)
  doc.font('Helvetica').fontSize(9).fillColor('#CBD5E1')
    .text('Sumber Berkat Abadi  •  Integrated Construction', left, 68)
  doc.fillColor(ORANGE).font('Helvetica-Bold').fontSize(9)
    .text('cv.sumba.bali2018@gmail.com', left, 84)
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(18)
    .text('PENAWARAN HARGA', 300, 42, { width: right - 300, align: 'right' })
  doc.font('Helvetica').fontSize(10).fillColor('#CBD5E1')
    .text(quote.number, 300, 68, { width: right - 300, align: 'right' })

  doc.y = 135
  doc.fillColor(GRAY).font('Helvetica').fontSize(9)
  doc.text('Ditujukan kepada:', left, 135)
  doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(11).text(quote.customer_name, left, 150)
  doc.font('Helvetica').fontSize(9).fillColor(GRAY)
  let cy = 166
  if (quote.customer_company) { doc.text(quote.customer_company, left, cy); cy += 13 }
  if (quote.customer_email) { doc.text(quote.customer_email, left, cy); cy += 13 }
  if (quote.customer_phone) { doc.text(quote.customer_phone, left, cy); cy += 13 }

  doc.fillColor(GRAY).font('Helvetica').fontSize(9)
    .text('Tanggal', 380, 135, { width: 167, align: 'right' })
    .text('Berlaku s/d', 380, 152, { width: 167, align: 'right' })
    .text('Status', 380, 169, { width: 167, align: 'right' })
  doc.fillColor(NAVY).font('Helvetica-Bold')
    .text(dateId(quote.created_at), 380, 135, { width: 167, align: 'right' })
    .text(dateId(quote.valid_until), 380, 152, { width: 167, align: 'right' })
    .text(quote.status, 380, 169, { width: 167, align: 'right' })

  const metaTop = Math.max(cy + 14, 208)
  doc.roundedRect(left, metaTop, width, 54, 6).fill(LIGHT)
  doc.fillColor(GRAY).font('Helvetica').fontSize(8)
  doc.text('PROYEK', left + 12, metaTop + 10)
  doc.text('LOKASI', left + 300, metaTop + 10)
  doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(10)
  doc.text(quote.project_name || '-', left + 12, metaTop + 24, { width: 270, ellipsis: true })
  doc.text(quote.project_location || '-', left + 300, metaTop + 24, { width: 230, ellipsis: true })

  let y = metaTop + 78
  doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(9)
  doc.text('DESKRIPSI', left, y)
  doc.text('QTY', 330, y, { width: 45, align: 'right' })
  doc.text('HARGA', 385, y, { width: 75, align: 'right' })
  doc.text('JUMLAH', 470, y, { width: 77, align: 'right' })
  y += 16
  doc.moveTo(left, y).lineTo(right, y).strokeColor('#E2E8F0').lineWidth(1).stroke()
  y += 8

  doc.font('Helvetica').fontSize(9)
  for (const item of items) {
    if (y > 700) { doc.addPage(); y = 60 }
    const rowTop = y
    doc.fillColor(NAVY).font('Helvetica-Bold').text(item.name, left, y, { width: 260 })
    const nameHeight = doc.heightOfString(item.name, { width: 260 })
    const kind = item.category === 'jasa' ? 'Jasa' : 'Produk'
    const metaText = `${item.sku} • ${kind} • ${item.unit}`
    doc.fillColor(GRAY).font('Helvetica').fontSize(8)
      .text(metaText, left, y + nameHeight + 2, { width: 260 })
    const metaHeight = doc.heightOfString(metaText, { width: 260 })
    const customText = customizationText(item)
    let customHeight = 0
    if (customText) {
      doc.fillColor(ORANGE).font('Helvetica-Oblique').fontSize(7.5)
        .text(customText, left, y + nameHeight + 4 + metaHeight, { width: 260 })
      customHeight = doc.heightOfString(customText, { width: 260 }) + 2
    }
    const h = Math.max(nameHeight + 16 + metaHeight + customHeight, 26)
    doc.fillColor(NAVY).font('Helvetica').fontSize(9)
      .text(String(item.qty), 330, y, { width: 45, align: 'right' })
      .text(idr(item.price), 385, y, { width: 75, align: 'right' })
      .text(idr(item.line_total), 470, y, { width: 77, align: 'right' })
    y = rowTop + h
    doc.moveTo(left, y).lineTo(right, y).strokeColor('#EEF2F7').lineWidth(0.8).stroke()
    y += 7
  }

  y += 8
  const totalsX = 320
  const totalsW = right - totalsX
  const line = (label, value, bold = false, color = NAVY) => {
    doc.fillColor(bold ? NAVY : GRAY).font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(bold ? 11 : 9)
      .text(label, totalsX, y, { width: totalsW * 0.55 })
      .text(value, totalsX + totalsW * 0.55, y, { width: totalsW * 0.45, align: 'right', color })
    y += bold ? 22 : 17
  }
  line('Subtotal', idr(quote.subtotal))
  if (Number(quote.product_subtotal) > 0 || Number(quote.service_subtotal) > 0) {
    line('  Subtotal produk', idr(quote.product_subtotal ?? 0))
    line('  Subtotal jasa', idr(quote.service_subtotal ?? 0))
  }
  if (quote.discount > 0) line(`Diskon (${quote.discount_percent ?? 0}%)`, '-' + idr(quote.discount), false, '#DC2626')
  if (quote.tax_amount > 0) line(`PPN (${quote.tax_rate}%)`, idr(quote.tax_amount))
  line('Ongkos kirim', 'Dihitung terpisah')
  doc.moveTo(totalsX, y).lineTo(right, y).strokeColor('#E2E8F0').lineWidth(1).stroke()
  y += 10
  doc.roundedRect(totalsX, y - 4, totalsW, 34, 5).fill(NAVY)
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(10).text('TOTAL', totalsX + 10, y + 6)
  doc.fillColor(ORANGE).font('Helvetica-Bold').fontSize(14).text(idr(quote.total), totalsX + 10, y + 4, { width: totalsW - 20, align: 'right' })
  y += 48

  if (quote.notes) {
    if (y > 700) { doc.addPage(); y = 60 }
    doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(9).text('CATATAN', left, y)
    doc.fillColor(GRAY).font('Helvetica').fontSize(9).text(quote.notes, left, y + 14, { width })
    y += doc.heightOfString(quote.notes, { width }) + 28
  }

  if (y > 700) { doc.addPage(); y = 60 }
  doc.fillColor(GRAY).font('Helvetica').fontSize(8)
    .text('Tidak termasuk ongkos kirim. Harga berlaku sesuai tanggal di atas dan belum termasuk pajak yang berlaku.', left, y, { width })
    .text('Pembayaran: DP 30% saat kontrak, 40% termin progres, 30% sebelum serah terima.', left, y + 12, { width })
  y += 36
  doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(9).text('Hormat kami,', left, y)
  doc.fillColor(GRAY).font('Helvetica').fontSize(8).text('CV Sumber Berkat Abadi', left, y + 42)
  doc.text('cv.sumba.bali2018@gmail.com  •  082147228343', left, y + 54)

  doc.end()
}

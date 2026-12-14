import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Logo from '../components/Logo'
import StatusBadge from '../components/StatusBadge'
import { ErrorState, PageLoader } from '../components/States'
import { api, pdfUrl } from '../lib/api'
import { useFetch } from '../lib/hooks'
import { dateId, idr } from '../lib/format'
import { ArrowRight, CheckCircle, Copy, Download, Mail, MapPin, Phone, Printer, Shield } from '../components/Icons'
import { useToast } from '../context/ToastContext'

export default function QuotationView() {
  const { token } = useParams()
  const { show } = useToast()
  const { data, loading, error, reload } = useFetch(() => api(`/public/quotations/${token}`), [token])
  const [copied, setCopied] = useState(false)

  useEffect(() => { document.title = 'Penawaran Harga — SBA' }, [])

  if (loading) return <div className="quote-page"><PageLoader label="Memuat quotation…" /></div>
  if (error) {
    return (
      <div className="quote-page">
        <div className="container section">
          <ErrorState message={error} onRetry={reload} />
          <div className="center mt-24"><Link to="/" className="btn btn-outline">Kembali ke beranda</Link></div>
        </div>
      </div>
    )
  }

  const q = data.quotation
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      show('Tautan quotation disalin.')
      setTimeout(() => setCopied(false), 2500)
    } catch {
      show('Gagal menyalin tautan.', 'error')
    }
  }

  return (
    <div className="quote-page">
      <header className="quote-topbar">
        <div className="container quote-topbar-inner">
          <Logo />
          <div className="quote-topbar-actions no-print">
            <Link to="/" className="btn btn-ghost btn-sm">Kembali ke situs</Link>
            <button className="btn btn-outline btn-sm" onClick={copyLink}>{copied ? <CheckCircle size={16} /> : <Copy size={16} />} {copied ? 'Tersalin' : 'Salin tautan'}</button>
            <button className="btn btn-outline btn-sm" onClick={() => window.print()}><Printer size={16} /> Cetak</button>
            <a className="btn btn-primary btn-sm" href={pdfUrl(token)}><Download size={16} /> Unduh PDF</a>
          </div>
        </div>
      </header>

      <div className="container quote-wrap">
        <div className="quote-notice no-print">
          <CheckCircle size={20} />
          <div>
            <strong>Penawaran resmi berhasil dibuat</strong>
            <span>Nomor <b>{q.number}</b> telah tercatat di sistem CRM kami. Simpan tautan halaman ini untuk mengakses dokumen kembali.</span>
          </div>
        </div>

        <article className="quote-doc">
          <div className="quote-doc-head">
            <div>
              <Logo />
              <p className="quote-company">CV Sumber Berkat Abadi<br />Integrated Construction · Prefabrikasi · Material</p>
              <p className="quote-company-contact"><MapPin size={13} /> Gedung SBA, Jl. Jend. Sudirman Kav. 52-53, Jakarta 12190</p>
              <p className="quote-company-contact"><Phone size={13} /> +62 21 5000 8899 · <Mail size={13} /> sales@sumberberkatabadi.co.id</p>
            </div>
            <div className="quote-title">
              <span>PENAWARAN HARGA</span>
              <strong>{q.number}</strong>
              <StatusBadge status={q.status} />
            </div>
          </div>

          <div className="quote-meta">
            <div className="quote-customer">
              <span className="quote-label">Ditujukan kepada</span>
              <strong>{q.customer_name}</strong>
              {q.customer_company && <span>{q.customer_company}</span>}
              {q.customer_email && <span>{q.customer_email}</span>}
              {q.customer_phone && <span>{q.customer_phone}</span>}
            </div>
            <div className="quote-dates">
              <div><span>Tanggal terbit</span><strong>{dateId(q.created_at)}</strong></div>
              <div><span>Berlaku hingga</span><strong>{dateId(q.valid_until)}</strong></div>
              <div><span>Referensi</span><strong>{q.number}</strong></div>
            </div>
          </div>

          <div className="quote-project">
            <div><span className="quote-label">Proyek</span><strong>{q.project_name || '-'}</strong></div>
            <div><span className="quote-label">Lokasi</span><strong>{q.project_location || '-'}</strong></div>
          </div>

          <div className="quote-table-wrap">
            <table className="quote-table">
              <thead>
                <tr>
                  <th>Deskripsi item</th>
                  <th className="num">Qty</th>
                  <th className="num">Harga satuan</th>
                  <th className="num">Jumlah</th>
                </tr>
              </thead>
              <tbody>
                {q.items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.name}</strong>
                      <span className="quote-item-sku">{item.sku} · per {item.unit}</span>
                    </td>
                    <td className="num">{Number(item.qty).toLocaleString('id-ID')}</td>
                    <td className="num">{idr(item.price)}</td>
                    <td className="num">{idr(item.line_total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="quote-bottom">
            <div className="quote-terms">
              <h4>Catatan & ketentuan</h4>
              {q.notes && <p>{q.notes}</p>}
              <ul>
                <li>Tidak termasuk ongkos kirim.</li>
                <li>Harga di atas merupakan snapshot harga katalog pada saat penawaran dibuat.</li>
                <li>Penawaran berlaku hingga {dateId(q.valid_until)}.</li>
                <li>Pembayaran: DP 30% saat kontrak, 40% termin progres, 30% sebelum serah terima.</li>
                <li>Harga belum termasuk pekerjaan di luar lingkup yang tercantum.</li>
              </ul>
              <div className="quote-signature">
                <div>
                  <span>Hormat kami,</span>
                  <strong>SBA</strong>
                  <small>Sales &amp; Project Team</small>
                </div>
              </div>
            </div>
            <div className="quote-totals">
              <div><span>Subtotal</span><b>{idr(q.subtotal)}</b></div>
              {q.discount > 0 && <div className="is-discount"><span>Diskon ({q.discount_percent}%)</span><b>-{idr(q.discount)}</b></div>}
              {q.tax_amount > 0 && <div><span>PPN ({q.tax_rate}%)</span><b>{idr(q.tax_amount)}</b></div>}
              <div><span>Ongkos kirim</span><b>Dihitung terpisah</b></div>
              <div className="quote-grand"><span>Total</span><b>{idr(q.total)}</b></div>
            </div>
          </div>

          <div className="quote-doc-foot">
            <span><Shield size={14} /> Dokumen ini dihasilkan oleh sistem SBA dan sah tanpa tanda tangan basah.</span>
            <span>{q.number} · {dateId(q.created_at)}</span>
          </div>
        </article>

        <div className="quote-cta no-print">
          <div>
            <h3>Ada pertanyaan tentang penawaran ini?</h3>
            <p>Tim kami siap membantu penyesuaian lingkup, jadwal, atau metode pembayaran.</p>
          </div>
          <div className="quote-cta-actions">
            <a href={`https://wa.me/6281210008899?text=${encodeURIComponent(`Halo SBA, saya ingin menindaklanjuti quotation ${q.number}.`)}`} target="_blank" rel="noreferrer" className="btn btn-primary">Hubungi via WhatsApp</a>
            <Link to="/kontak" className="btn btn-outline">Kirim pesan <ArrowRight size={16} /></Link>
          </div>
        </div>
      </div>
    </div>
  )
}

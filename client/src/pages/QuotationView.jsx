import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import Logo from '../components/Logo'
import StatusBadge from '../components/StatusBadge'
import { ErrorState, PageLoader } from '../components/States'
import { accountPdfUrl, adminPdfUrl, api } from '../lib/api'
import { useFetch } from '../lib/hooks'
import { dateId, idr } from '../lib/format'
import { ArrowRight, CheckCircle, Download, Mail, MapPin, Phone, Printer, Shield, Sparkle } from '../components/Icons'
import { useAuth } from '../context/AuthContext'

export default function QuotationView({ scope = 'account' }) {
  const { id } = useParams()
  const { user } = useAuth()
  const endpoint = scope === 'admin' ? `/admin/quotations/${id}` : `/account/quotations/${id}`
  const { data, loading, error, reload } = useFetch(() => api(endpoint), [endpoint])
  const pdfHref = scope === 'admin' ? adminPdfUrl(id) : accountPdfUrl(id)
  const backTo = scope === 'admin' ? '/admin/quotations' : (user?.role === 'admin' ? '/admin' : '/akun')

  useEffect(() => { document.title = 'Penawaran Harga — SBA' }, [])

  if (loading) return <div className="quote-page"><PageLoader label="Memuat quotation…" /></div>
  if (error) {
    return (
      <div className="quote-page">
        <div className="container section">
          <ErrorState message={error} onRetry={reload} />
          <div className="center mt-24"><Link to={backTo} className="btn btn-outline">Kembali</Link></div>
        </div>
      </div>
    )
  }

  const q = data.quotation
  const ai = q.ai_analysis && typeof q.ai_analysis === 'object' ? q.ai_analysis : null
  const productSubtotal = Number(q.product_subtotal) || 0
  const serviceSubtotal = Number(q.service_subtotal) || 0
  const hasSplit = productSubtotal > 0 || serviceSubtotal > 0
  const fallbackProduct = Number(q.default_product_subtotal) || 0
  const fallbackService = Number(q.default_service_subtotal) || 0
  const adjusted = hasSplit && (productSubtotal !== fallbackProduct || serviceSubtotal !== fallbackService)

  return (
    <div className="quote-page">
      <header className="quote-topbar">
        <div className="container quote-topbar-inner">
          <Logo />
          <div className="quote-topbar-actions no-print">
            <Link to={backTo} className="btn btn-ghost btn-sm">Kembali</Link>
            <button className="btn btn-outline btn-sm" onClick={() => window.print()}><Printer size={16} /> Cetak</button>
            <a className="btn btn-primary btn-sm" href={pdfHref}><Download size={16} /> Unduh PDF</a>
          </div>
        </div>
      </header>

      <div className="container quote-wrap">
        <div className="quote-notice no-print">
          <CheckCircle size={20} />
          <div>
            <strong>Dokumen quotation internal</strong>
            <span>Nomor <b>{q.number}</b> hanya dapat diakses oleh pemilik quotation atau administrator yang sudah login.</span>
          </div>
        </div>

        <article className="quote-doc">
          <div className="quote-doc-head">
            <div>
              <Logo />
              <p className="quote-company">CV Sumber Berkat Abadi<br />Integrated Construction · Prefabrikasi · Material</p>
              <p className="quote-company-contact"><MapPin size={13} /> Jl. Surya Bhuana IC Gg.II No.2, Kerobokan Kaja, Kuta Utara Badung</p>
              <p className="quote-company-contact"><Phone size={13} /> 082147228343 · <Mail size={13} /> cv.sumba.bali2018@gmail.com</p>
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
                      <span className="quote-item-sku">{item.sku} · {item.category === 'jasa' ? 'Jasa' : 'Produk'} · per {item.unit}</span>
                      {item.category === 'jasa' && Number(item.product_price) > 0 && (
                        <span className="quote-item-sku">Produk {idr(item.product_price)} · Jasa {idr(item.service_price)} / {item.unit}</span>
                      )}
                      {item.customization && (() => {
                        try {
                          const c = typeof item.customization === 'string' ? JSON.parse(item.customization) : item.customization
                          return c?.summary ? <span className="quote-item-sku">Kustomisasi: {c.summary}</span> : null
                        } catch { return null }
                      })()}
                    </td>
                    <td className="num">{Number(item.qty).toLocaleString('id-ID')}</td>
                    <td className="num">{idr(item.price)}</td>
                    <td className="num">{idr(item.line_total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {ai?.analysis && (
            <div className="quote-ai-block">
              <div className="quote-ai-head">
                <Sparkle size={16} />
                <strong>{ai.mode === 'ai' ? 'Analisis Gambar AI' : 'Simulasi Estimator (AI belum terhubung)'}</strong>
                {ai.analysis.estimatedAreaM2 && <span>± {Number(ai.analysis.estimatedAreaM2).toLocaleString('id-ID')} m²</span>}
                {ai.analysis.confidence != null && <span>Keyakinan {Math.round(ai.analysis.confidence * 100)}%</span>}
              </div>
              {ai.analysis.assumptions?.length > 0 && (
                <div>
                  <span className="quote-label">Asumsi</span>
                  <ul>{ai.analysis.assumptions.map((a, i) => <li key={i}>{a}</li>)}</ul>
                </div>
              )}
              {ai.analysis.uncertainties?.length > 0 && (
                <div>
                  <span className="quote-label">Ketidakpastian</span>
                  <ul>{ai.analysis.uncertainties.map((a, i) => <li key={i}>{a}</li>)}</ul>
                </div>
              )}
            </div>
          )}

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
              {hasSplit && (
                <>
                  <div><span>Subtotal produk</span><b>{idr(productSubtotal)}</b></div>
                  <div><span>Subtotal jasa</span><b>{idr(serviceSubtotal)}</b></div>
                  {adjusted && (
                    <div className="quote-adjust-note">
                      <span>Default produk {idr(fallbackProduct)} · jasa {idr(fallbackService)}</span>
                    </div>
                  )}
                </>
              )}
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
            <a href={`https://wa.me/6282147228343?text=${encodeURIComponent(`Halo SBA, saya ingin menindaklanjuti quotation ${q.number}.`)}`} target="_blank" rel="noreferrer" className="btn btn-primary">Hubungi via WhatsApp</a>
            <Link to="/kontak" className="btn btn-outline">Kirim pesan <ArrowRight size={16} /></Link>
          </div>
        </div>
      </div>
    </div>
  )
}

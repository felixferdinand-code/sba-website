import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Modal from '../../components/Modal'
import StatusBadge from '../../components/StatusBadge'
import { EmptyState, ErrorState, Spinner, TableSkeleton } from '../../components/States'
import { Download, External, FileText, Search, Close } from '../../components/Icons'
import { adminPdfUrl, api } from '../../lib/api'
import { useDebounced, useFetch } from '../../lib/hooks'
import { dateId, idr } from '../../lib/format'
import { useToast } from '../../context/ToastContext'

const STATUSES = ['Draft', 'Sent', 'Accepted', 'Rejected', 'Expired']

export default function AdminQuotations() {
  const { show } = useToast()
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const debounced = useDebounced(search)
  const [detailId, setDetailId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [updating, setUpdating] = useState(false)

  const query = useMemo(() => {
    const q = new URLSearchParams()
    if (status) q.set('status', status)
    if (debounced) q.set('search', debounced)
    return q.toString()
  }, [status, debounced])

  const { data, loading, error, reload } = useFetch(() => api(`/admin/quotations?${query}`), [query])

  const openDetail = async (id) => {
    setDetailId(id)
    setDetail(null)
    setDetailError('')
    setDetailLoading(true)
    try {
      const res = await api(`/admin/quotations/${id}`)
      setDetail(res.quotation)
    } catch (e) {
      setDetailError(e.message)
    } finally {
      setDetailLoading(false)
    }
  }

  const changeStatus = async (value) => {
    if (!detail) return
    setUpdating(true)
    try {
      const res = await api(`/admin/quotations/${detail.id}`, { method: 'PATCH', body: { status: value } })
      setDetail(res.quotation)
      reload()
      show(res.message)
    } catch (e) {
      show(e.message, 'error')
    } finally {
      setUpdating(false)
    }
  }

  return (
    <div className="dash">
      <div className="dash-welcome">
        <div>
          <h2>Quotation & penawaran</h2>
          <p>Semua penawaran yang dibuat melalui estimator tercatat di sini.</p>
        </div>
      </div>

      <div className="panel">
        <div className="crm-toolbar">
          <div className="crm-tabs">
            <button className={`crm-tab ${!status ? 'is-active' : ''}`} onClick={() => setStatus('')}>Semua</button>
            {STATUSES.map((s) => (
              <button key={s} className={`crm-tab ${status === s ? 'is-active' : ''}`} onClick={() => setStatus(s)}>{s}</button>
            ))}
          </div>
          <div className="crm-search">
            <Search size={17} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nomor, pelanggan, proyek…" aria-label="Cari quotation" />
            {search && <button onClick={() => setSearch('')} aria-label="Hapus pencarian"><Close size={15} /></button>}
          </div>
        </div>

        {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <TableSkeleton rows={6} /> : data?.items?.length === 0 ? (
          <EmptyState icon={<FileText size={28} />} title="Belum ada quotation"
            description="Quotation akan muncul otomatis ketika pelanggan menyelesaikan Estimator RAB." />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nomor</th>
                  <th>Pelanggan</th>
                  <th>Proyek</th>
                  <th className="num">Total</th>
                  <th>Status</th>
                  <th>Tanggal</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.items.map((q) => (
                  <tr key={q.id} className="clickable-row" onClick={() => openDetail(q.id)}>
                    <td><div className="quote-number"><strong>{q.number}</strong><span>{q.lead_code || 'Tanpa lead'}</span></div></td>
                    <td><div className="table-stack"><strong>{q.customer_name}</strong><span>{q.customer_email || q.customer_phone}</span></div></td>
                    <td><span className="table-interest">{q.project_name || '-'}</span></td>
                    <td className="num"><strong>{idr(q.total)}</strong></td>
                    <td><StatusBadge status={q.status} /></td>
                    <td><span className="table-date">{dateId(q.created_at)}</span></td>
                    <td>
                      <div className="row-actions">
                        <a className="icon-btn" href={adminPdfUrl(q.id)} title="Unduh PDF" onClick={(e) => e.stopPropagation()}><Download size={16} /></a>
                        <Link to={`/admin/quotations/${q.id}`} className="icon-btn" title="Buka dokumen quotation" onClick={(e) => e.stopPropagation()}><External size={16} /></Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={!!detailId}
        onClose={() => { setDetailId(null); setDetail(null) }}
        title="Detail quotation"
        subtitle={detail ? detail.number : 'Memuat…'}
        size="lg"
        footer={detail ? (
          <>
            <a className="btn btn-outline" href={adminPdfUrl(detail.id)}><Download size={16} /> Unduh PDF</a>
            <Link to={`/admin/quotations/${detail.id}`} className="btn btn-primary">Buka dokumen quotation <External size={16} /></Link>
          </>
        ) : null}
      >
        {detailLoading ? <div className="center pad-48"><Spinner size={28} /></div> : detailError ? <ErrorState message={detailError} onRetry={() => openDetail(detailId)} /> : detail && (
          <div className="quote-detail">
            <div className="quote-detail-top">
              <div>
                <h3>{detail.customer_name}</h3>
                <p>{detail.customer_company || 'Perorangan'} · {detail.customer_phone}</p>
                <p>{detail.customer_email || 'Tanpa email'}</p>
              </div>
              <div className="quote-detail-status">
                <StatusBadge status={detail.status} />
                <select className="input-select" value={detail.status} onChange={(e) => changeStatus(e.target.value)} disabled={updating} aria-label="Ubah status quotation">
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <div className="quote-detail-meta">
              <div><span>Proyek</span><strong>{detail.project_name || '-'}</strong></div>
              <div><span>Lokasi</span><strong>{detail.project_location || '-'}</strong></div>
              <div><span>Terbit</span><strong>{dateId(detail.created_at)}</strong></div>
              <div><span>Berlaku hingga</span><strong>{dateId(detail.valid_until)}</strong></div>
              <div><span>Lead</span><strong>{detail.lead ? `${detail.lead.code} · ${detail.lead.status}` : '-'}</strong></div>
            </div>

            <table className="data-table compact">
              <thead><tr><th>Item</th><th className="num">Qty</th><th className="num">Harga</th><th className="num">Jumlah</th></tr></thead>
              <tbody>
                {detail.items.map((i) => (
                  <tr key={i.id}>
                    <td>
                      <strong>{i.name}</strong>
                      <span className="cell-sub">{i.sku} · /{i.unit}</span>
                      {i.customization && (() => {
                        try {
                          const c = typeof i.customization === 'string' ? JSON.parse(i.customization) : i.customization
                          return c?.summary ? <span className="cell-sub">Kustom: {c.summary}</span> : null
                        } catch { return null }
                      })()}
                    </td>
                    <td className="num">{i.qty}</td>
                    <td className="num">{idr(i.price)}</td>
                    <td className="num">{idr(i.line_total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="quote-detail-totals">
              <div><span>Subtotal</span><b>{idr(detail.subtotal)}</b></div>
              <div><span>Subtotal produk</span><b>{idr(detail.product_subtotal || 0)}</b></div>
              <div><span>Subtotal jasa</span><b>{idr(detail.service_subtotal || 0)}</b></div>
              {detail.discount > 0 && <div><span>Diskon ({detail.discount_percent}%)</span><b>-{idr(detail.discount)}</b></div>}
              {detail.tax_amount > 0 && <div><span>PPN ({detail.tax_rate}%)</span><b>{idr(detail.tax_amount)}</b></div>}
              <div><span>Ongkos kirim</span><b>Dihitung terpisah</b></div>
              <div className="grand"><span>Total</span><b>{idr(detail.total)}</b></div>
            </div>

            {detail.notes && <div className="quote-detail-notes"><span>Catatan</span><p>{detail.notes}</p></div>}
          </div>
        )}
      </Modal>
    </div>
  )
}

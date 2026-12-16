import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState, ErrorState, Skeleton, TableSkeleton } from '../../components/States'
import { Box, Calendar, Chart, FileText } from '../../components/Icons'
import StatusBadge from '../../components/StatusBadge'
import { api } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { CATEGORY_LABEL, idr, num } from '../../lib/format'

function ymd(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const CATEGORIES = [
  { value: '', label: 'Semua kategori' },
  { value: 'material', label: 'Material Bangunan' },
  { value: 'prefabrikasi', label: 'Produk Prefabrikasi' },
  { value: 'jasa', label: 'Jasa Konstruksi' },
]

export default function AdminReports() {
  const [tab, setTab] = useState('sales')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [category, setCategory] = useState('')

  const salesQuery = useMemo(() => {
    const q = new URLSearchParams()
    if (start) q.set('start', start)
    if (end) q.set('end', end)
    if (category) q.set('category', category)
    q.set('tzOffset', String(new Date().getTimezoneOffset()))
    return q.toString()
  }, [start, end, category])

  const sales = useFetch(() => api(`/admin/reports/sales?${salesQuery}`), [salesQuery])
  const pipeline = useFetch(() => api('/admin/reports/pipeline'), [])

  const setRange = (preset) => {
    const now = new Date()
    if (preset === 'month') {
      setStart(ymd(new Date(now.getFullYear(), now.getMonth(), 1)))
      setEnd(ymd(now))
    } else if (preset === '30') {
      const from = new Date(now)
      from.setDate(from.getDate() - 29)
      setStart(ymd(from))
      setEnd(ymd(now))
    } else if (preset === 'year') {
      setStart(ymd(new Date(now.getFullYear(), 0, 1)))
      setEnd(ymd(now))
    } else {
      setStart('')
      setEnd('')
    }
  }

  const s = sales.data?.summary
  const rows = sales.data?.items || []
  const p = pipeline.data?.pipeline

  return (
    <div className="dash">
      <div className="dash-welcome">
        <div>
          <h2>Laporan penjualan &amp; pipeline</h2>
          <p>Laporan produk terjual dari transaksi aktual dan rincian sumber nilai pipeline.</p>
        </div>
      </div>

      <div className="report-guide">
        <div>
          <Box size={17} />
          <div>
            <strong>Kegunaan laporan produk terjual</strong>
            <p>Melihat produk/jasa yang benar-benar terjual (quotation Accepted), jumlah unit, total nilai penjualan, produk terlaris, ringkasan performa, serta filter periode &amp; kategori untuk evaluasi penjualan.</p>
          </div>
        </div>
        <div>
          <Chart size={17} />
          <div>
            <strong>Kegunaan laporan pipeline</strong>
            <p>Menjelaskan asal angka nilai pipeline di dashboard: nilai quotation aktif + estimasi lead aktif yang belum memiliki quotation, beserta daftar kontributornya agar tidak ada selisih angka.</p>
          </div>
        </div>
      </div>

      <div className="crm-tabs report-tabs">
        <button className={`crm-tab ${tab === 'sales' ? 'is-active' : ''}`} onClick={() => setTab('sales')}>
          <Box size={15} /> Laporan produk terjual
        </button>
        <button className={`crm-tab ${tab === 'pipeline' ? 'is-active' : ''}`} onClick={() => setTab('pipeline')}>
          <Chart size={15} /> Laporan pipeline
        </button>
      </div>

      {tab === 'sales' ? (
        <>
          <div className="panel report-filter-panel">
            <div className="report-filters">
              <label className="field">
                <span>Tanggal mulai</span>
                <input type="date" value={start} max={end || undefined} onChange={(e) => setStart(e.target.value)} />
              </label>
              <label className="field">
                <span>Tanggal akhir</span>
                <input type="date" value={end} min={start || undefined} onChange={(e) => setEnd(e.target.value)} />
              </label>
              <label className="field">
                <span>Kategori</span>
                <select value={category} onChange={(e) => setCategory(e.target.value)}>
                  {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </label>
              <div className="report-presets">
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setRange('month')}>Bulan ini</button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setRange('30')}>30 hari</button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setRange('year')}>Tahun ini</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRange('all')}>Semua periode</button>
              </div>
            </div>
            <p className="report-criteria"><Calendar size={14} /> Periode: <b>{sales.data?.period?.label || 'Semua periode'}</b> · {sales.data?.criteria}</p>
          </div>

          {sales.error ? <ErrorState message={sales.error} onRetry={sales.reload} /> : (
            <>
              <div className="report-stats">
                <div className="stat-card tone-blue">
                  <span className="stat-card-label">Total nilai penjualan</span>
                  <strong>{sales.loading ? '—' : idr(s?.totalRevenue || 0)}</strong>
                  <span className="stat-card-sub">Dari {sales.loading ? '—' : num(s?.transactions || 0)} transaksi quotation Accepted</span>
                </div>
                <div className="stat-card tone-green">
                  <span className="stat-card-label">Jumlah produk terjual</span>
                  <strong>{sales.loading ? '—' : num(s?.totalUnits || 0)}</strong>
                  <span className="stat-card-sub">{sales.loading ? '—' : num(s?.productsSold || 0)} jenis produk/jasa terjual</span>
                </div>
                <div className="stat-card tone-orange">
                  <span className="stat-card-label">Rata-rata per transaksi</span>
                  <strong>{sales.loading ? '—' : idr(s?.avgTransaction || 0)}</strong>
                  <span className="stat-card-sub">Total nilai penjualan / transaksi</span>
                </div>
                <div className="stat-card tone-navy">
                  <span className="stat-card-label">Produk paling banyak terjual</span>
                  <strong className="report-top-name">{sales.loading ? '—' : (s?.topProduct?.name || '-')}</strong>
                  <span className="stat-card-sub">{s?.topProduct ? `${num(s.topProduct.qty_sold)} ${s.topProduct.unit} · ${idr(s.topProduct.total_sales)}` : 'Belum ada transaksi'}</span>
                </div>
              </div>

              {sales.data?.byCategory?.length > 0 && (
                <div className="report-cat-grid">
                  {sales.data.byCategory.map((c) => (
                    <div className="report-cat-card" key={c.category}>
                      <span>{CATEGORY_LABEL[c.category] || c.category}</span>
                      <strong>{idr(c.total)}</strong>
                      <small>{num(c.qty)} unit · {c.products} item</small>
                    </div>
                  ))}
                </div>
              )}

              <div className="panel">
                <div className="panel-head">
                  <div>
                    <h2>Daftar produk terjual</h2>
                    <p>Diurutkan dari total nilai penjualan tertinggi.</p>
                  </div>
                </div>
                {sales.loading ? <TableSkeleton rows={5} /> : rows.length === 0 ? (
                  <EmptyState
                    icon={<FileText size={28} />}
                    title="Belum ada transaksi penjualan pada periode ini"
                    description="Laporan hanya mengambil quotation berstatus Accepted. Ubah status quotation menjadi Accepted atau sesuaikan filter tanggal."
                    action={<Link to="/admin/quotations" className="btn btn-outline btn-sm">Buka daftar quotation</Link>}
                  />
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Nama produk / jasa</th>
                          <th>Kategori</th>
                          <th className="num">Jumlah terjual</th>
                          <th className="num">Transaksi</th>
                          <th className="num">Rata-rata harga</th>
                          <th className="num">Total nilai penjualan</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((r) => (
                          <tr key={`${r.sku}-${r.name}`}>
                            <td><b>{r.rank}</b></td>
                            <td>
                              <div className="table-stack">
                                <strong>{r.name}</strong>
                                <span>{r.sku} · per {r.unit}</span>
                              </div>
                            </td>
                            <td><span className="table-interest">{CATEGORY_LABEL[r.category] || r.category}</span></td>
                            <td className="num">{num(r.qty_sold)} {r.unit}</td>
                            <td className="num">{num(r.transactions)}</td>
                            <td className="num">{idr(r.avg_unit_price)}</td>
                            <td className="num"><strong>{idr(r.total_sales)}</strong></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </>
      ) : (
        <>
          {pipeline.error ? <ErrorState message={pipeline.error} onRetry={pipeline.reload} /> : pipeline.loading ? (
            <div className="panel pad-24"><Skeleton height={160} /></div>
          ) : (
            <>
              <div className="report-stats report-stats-3">
                <div className="stat-card tone-blue">
                  <span className="stat-card-label">Total nilai pipeline</span>
                  <strong>{idr(p?.total || 0)}</strong>
                  <span className="stat-card-sub">Sumber data tunggal untuk dashboard &amp; laporan</span>
                </div>
                <div className="stat-card tone-violet">
                  <span className="stat-card-label">Quotation aktif ({p?.openQuotationCount || 0})</span>
                  <strong>{idr(p?.openQuotationsValue || 0)}</strong>
                  <span className="stat-card-sub">Status Draft &amp; Sent</span>
                </div>
                <div className="stat-card tone-orange">
                  <span className="stat-card-label">Lead aktif tanpa quotation ({p?.activeLeadCount || 0})</span>
                  <strong>{idr(p?.activeLeadsValue || 0)}</strong>
                  <span className="stat-card-sub">Status New Lead, Contacted, Quotation Sent</span>
                </div>
              </div>
              <div className="panel">
                <div className="panel-head">
                  <div>
                    <h2>Rincian sumber nilai pipeline</h2>
                    <p>{p?.definition}</p>
                  </div>
                </div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Sumber</th>
                        <th>Referensi</th>
                        <th>Pelanggan / proyek</th>
                        <th>Status</th>
                        <th className="num">Nilai</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(p?.items || []).map((item) => (
                        <tr key={`${item.type}-${item.id}`}>
                          <td><span className="table-interest">{item.type === 'quotation' ? 'Quotation' : 'Lead'}</span></td>
                          <td><strong>{item.reference}</strong></td>
                          <td>
                            <div className="table-stack">
                              <strong>{item.name}{item.company ? ` · ${item.company}` : ''}</strong>
                              <span>{item.project || '-'}</span>
                            </div>
                          </td>
                          <td><StatusBadge status={item.status} /></td>
                          <td className="num"><strong>{idr(item.value)}</strong></td>
                        </tr>
                      ))}
                      {(p?.items || []).length === 0 && (
                        <tr><td colSpan={5}><p className="muted pad-16">Belum ada data pipeline aktif.</p></td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}

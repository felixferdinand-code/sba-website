import { Link } from 'react-router-dom'
import StatusBadge from '../../components/StatusBadge'
import { ErrorState, Skeleton, TableSkeleton } from '../../components/States'
import { ArrowRight, Box, FileText, Folder, Plus, Target, TrendingUp, Users } from '../../components/Icons'
import { api } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { idr, idrCompact, dateTimeId, initials, num } from '../../lib/format'

const STATUS_ORDER = ['New Lead', 'Contacted', 'Quotation Sent', 'Deal', 'Cancelled']
const STATUS_COLORS = {
  'New Lead': 'var(--blue)',
  Contacted: 'var(--amber)',
  'Quotation Sent': 'var(--violet)',
  Deal: 'var(--green)',
  Cancelled: 'var(--gray)',
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

function monthLabel(key) {
  if (!key) return ''
  const [y, m] = key.split('-')
  return `${MONTHS[Number(m) - 1]} ${y.slice(2)}`
}

export default function Dashboard() {
  const { data, loading, error, reload } = useFetch(() => api('/admin/summary'), [])

  if (error) return <ErrorState message={error} onRetry={reload} />

  const leads = data?.leads
  const stats = [
    { label: 'Total leads', value: loading ? '—' : num(leads?.total), sub: 'Seluruh pipeline', icon: <Users size={20} />, tone: 'navy' },
    { label: 'Lead bulan ini', value: loading ? '—' : num(leads?.newThisMonth), sub: 'Masuk bulan berjalan', icon: <TrendingUp size={20} />, tone: 'orange' },
    { label: 'Nilai pipeline', value: loading ? '—' : idrCompact(leads?.pipelineValue), sub: 'Quotation aktif + lead aktif (tanpa dobel)', icon: <FileText size={20} />, tone: 'blue' },
    { label: 'Nilai deal', value: loading ? '—' : idrCompact(leads?.wonValue), sub: 'Quotation diterima', icon: <Folder size={20} />, tone: 'green' },
  ]

  const maxMonthly = Math.max(1, ...(data?.monthly || []).map((m) => m.total))
  const statusMax = Math.max(1, ...Object.values(leads?.byStatus || {}))
  const ms = data?.orderMilestones || data?.milestones

  return (
    <div className="dash">
      <div className="dash-welcome">
        <div>
          <h2>Selamat datang kembali 👋</h2>
          <p>Berikut ringkasan pipeline dan aktivitas tim Anda hari ini.</p>
        </div>
        <div className="dash-quick">
          <Link to="/admin/leads?new=1" className="btn btn-outline btn-sm"><Plus size={16} /> Lead baru</Link>
          <Link to="/admin/produk?new=1" className="btn btn-primary btn-sm"><Plus size={16} /> Produk baru</Link>
        </div>
      </div>

      <div className="stats-grid">
        {stats.map((s) => (
          <div className={`stat-card tone-${s.tone}`} key={s.label}>
            <span className="stat-card-icon">{s.icon}</span>
            <span className="stat-card-label">{s.label}</span>
            <strong>{s.value}</strong>
            <span className="stat-card-sub">{s.sub}</span>
          </div>
        ))}
      </div>

      <div className="dash-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Pipeline leads</h2>
              <p>Distribusi status seluruh lead</p>
            </div>
            <Link to="/admin/leads" className="link-arrow">Kelola leads <ArrowRight size={15} /></Link>
          </div>
          {loading ? (
            <div className="pipeline-skeleton">{[...Array(5)].map((_, i) => <Skeleton key={i} height={34} />)}</div>
          ) : (
            <div className="pipeline-list">
              {STATUS_ORDER.map((status) => {
                const count = leads?.byStatus?.[status] || 0
                return (
                  <Link to={`/admin/leads?status=${encodeURIComponent(status)}`} className="pipeline-row" key={status}>
                    <span className="pipeline-label"><i style={{ background: STATUS_COLORS[status] }} /> {status}</span>
                    <span className="pipeline-bar"><i style={{ width: `${(count / statusMax) * 100}%`, background: STATUS_COLORS[status] }} /></span>
                    <b>{count}</b>
                  </Link>
                )
              })}
            </div>
          )}
          <div className="pipeline-breakdown">
            <div><span>Quotation aktif ({leads?.pipeline?.openQuotationCount ?? 0})</span><b>{loading ? '—' : idr(leads?.pipeline?.openQuotationsValue || 0)}</b></div>
            <div><span>Lead aktif tanpa quotation ({leads?.pipeline?.activeLeadCount ?? 0})</span><b>{loading ? '—' : idr(leads?.pipeline?.activeLeadsValue || 0)}</b></div>
          </div>
          <div className="pipeline-total">
            <span>Total pipeline</span>
            <strong>{loading ? '—' : idrCompact(leads?.pipelineValue)}</strong>
          </div>
          <p className="pipeline-def">{leads?.pipeline?.definition} <Link to="/admin/laporan" className="report-inline-link">Lihat rincian di Laporan →</Link></p>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Trend Lead 6 Bulan</h2>
              <p>Tren akuisisi lead masuk</p>
            </div>
          </div>
          {loading ? (
            <div className="chart-skeleton"><Skeleton height={180} /></div>
          ) : (
            <div className="bar-chart">
              {(data?.monthly || []).map((m) => (
                <div className="bar-col" key={m.month}>
                  <span className="bar-value">{m.total}</span>
                  <div className="bar-track"><i style={{ height: `${Math.max(8, (m.total / maxMonthly) * 100)}%` }} /></div>
                  <span className="bar-label">{monthLabel(m.month)}</span>
                </div>
              ))}
              {(data?.monthly || []).length === 0 && <p className="muted">Belum ada data bulanan.</p>}
            </div>
          )}
          <div className="catalog-mini">
            <div><span><Box size={16} /> Produk aktif</span><strong>{loading ? '—' : data?.catalog?.products}</strong></div>
            <div><span><Folder size={16} /> Proyek</span><strong>{loading ? '—' : data?.catalog?.projects}</strong></div>
            <div><span><FileText size={16} /> Quotation</span><strong>{loading ? '—' : data?.quotations?.total}</strong></div>
          </div>
        </section>
      </div>

      <div className="dash-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2><Target size={17} /> Progress pekerjaan</h2>
              <p>Ringkasan milestone pesanan pelanggan (quotation Accepted)</p>
            </div>
            <Link to="/admin/progress" className="link-arrow">Kelola progress <ArrowRight size={15} /></Link>
          </div>
          {loading ? <TableSkeleton rows={3} /> : (
            <div className="milestone-summary">
              <div className="milestone-summary-top">
                <div>
                  <span>Rata-rata progress</span>
                  <strong>{ms?.avgProgress ?? 0}%</strong>
                </div>
                <div className="milestone-summary-bar"><i style={{ width: `${ms?.avgProgress ?? 0}%` }} /></div>
              </div>
              <div className="milestone-summary-grid">
                <div><span>Pesanan</span><strong>{ms?.totalOrders ?? ms?.totalProjects ?? 0}</strong></div>
                <div><span>Selesai</span><strong>{ms?.completedMilestones ?? 0}</strong></div>
                <div><span>Berjalan</span><strong>{ms?.inProgressMilestones ?? 0}</strong></div>
                <div><span>Terlambat</span><strong>{ms?.delayedMilestones ?? 0}</strong></div>
                <div><span>Belum mulai</span><strong>{ms?.notStartedMilestones ?? 0}</strong></div>
              </div>
              <p className="pipeline-def milestone-foot">Proyek portofolio: {data?.milestones?.totalProjects ?? 0} proyek · rata-rata progress {data?.milestones?.avgProgress ?? 0}%</p>
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Lead terbaru</h2>
              <p>6 pengajuan terakhir yang masuk</p>
            </div>
            <Link to="/admin/leads" className="link-arrow">Lihat semua <ArrowRight size={15} /></Link>
          </div>
          {loading ? <TableSkeleton rows={5} /> : (
            <div className="mini-table">
              {data?.recentLeads?.map((lead) => (
                <Link to={`/admin/leads?lead=${lead.id}`} className="mini-row" key={lead.id}>
                  <span className="avatar avatar-sm">{initials(lead.name)}</span>
                  <div className="mini-row-main">
                    <strong>{lead.name}</strong>
                    <span>{lead.code} · {lead.source}</span>
                  </div>
                  <StatusBadge status={lead.status} />
                  <span className="mini-row-value">{idrCompact(lead.budget)}</span>
                </Link>
              ))}
              {data?.recentLeads?.length === 0 && <p className="muted pad-16">Belum ada lead.</p>}
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Aktivitas terbaru</h2>
              <p>Riwayat follow-up tim</p>
            </div>
          </div>
          {loading ? <TableSkeleton rows={5} /> : (
            <div className="activity-list">
              {data?.recentFollowups?.map((f) => (
                <div className="activity-item" key={f.id}>
                  <span className="activity-dot" />
                  <div>
                    <strong>{f.lead_name} <small>{f.type}</small></strong>
                    <p>{f.note}</p>
                    <span className="activity-meta">{f.created_by} · {dateTimeId(f.created_at)}</span>
                  </div>
                </div>
              ))}
              {data?.recentFollowups?.length === 0 && <p className="muted pad-16">Belum ada aktivitas.</p>}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

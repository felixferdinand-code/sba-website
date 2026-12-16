import { useEffect, useState } from 'react'
import { EmptyState, ErrorState, Spinner, TableSkeleton } from '../../components/States'
import StatusBadge from '../../components/StatusBadge'
import { Calendar, CheckCircle, Target } from '../../components/Icons'
import { api } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { dateId, idr } from '../../lib/format'
import { useToast } from '../../context/ToastContext'

const STATUSES = ['Not Started', 'In Progress', 'Completed', 'Delayed']

function MilestoneRow({ milestone, endpoint = '/admin/milestones', onSaved }) {
  const { show } = useToast()
  const [status, setStatus] = useState(milestone.status)
  const [progress, setProgress] = useState(String(milestone.progress))
  const [notes, setNotes] = useState(milestone.notes || '')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setStatus(milestone.status)
    setProgress(String(milestone.progress))
    setNotes(milestone.notes || '')
  }, [milestone])

  const dirty = status !== milestone.status || Number(progress) !== Number(milestone.progress) || notes !== (milestone.notes || '')

  const save = async () => {
    if (saving) return
    setSaving(true)
    try {
      const res = await api(endpoint, {
        method: 'PATCH',
        body: { status, progress: Number(progress) || 0, notes },
      })
      show(res.message)
      onSaved?.(res)
    } catch (err) {
      show(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={`milestone-row ${milestone.status === 'Delayed' ? 'is-delayed' : ''}`}>
      <div className="milestone-row-main">
        <div className="milestone-seq">{milestone.seq}</div>
        <div className="milestone-info">
          <div className="milestone-title-line">
            <strong>{milestone.name}</strong>
            <StatusBadge status={milestone.status} />
            <span className="milestone-weight">Bobot {milestone.weight}%</span>
          </div>
          <p>{milestone.description}</p>
          <div className="milestone-dates">
            <span><Calendar size={13} /> Rencana: {dateId(milestone.planned_start)} – {dateId(milestone.planned_end)}</span>
            {milestone.actual_start && <span>Mulai: {dateId(milestone.actual_start)}</span>}
            {milestone.actual_end && <span><CheckCircle size={13} /> Selesai: {dateId(milestone.actual_end)}</span>}
            {milestone.seq > 1 && <span className="milestone-dep">Bergantung pada tahap #{milestone.seq - 1}</span>}
          </div>
        </div>
      </div>
      <div className="milestone-controls">
        <div className="milestone-progress">
          <div className="milestone-progress-head">
            <span>Progress</span>
            <strong>{Number(milestone.progress).toLocaleString('id-ID')}%</strong>
          </div>
          <div className="milestone-bar"><i style={{ width: `${Number(milestone.progress)}%` }} /></div>
        </div>
        <label className="field milestone-field">
          <span>Status</span>
          <select value={status} onChange={(e) => {
            const next = e.target.value
            setStatus(next)
            if (next === 'Completed') setProgress('100')
            if (next === 'Not Started') setProgress('0')
          }}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="field milestone-field milestone-field-sm">
          <span>Progress (%)</span>
          <input type="number" min="0" max="100" value={progress} onChange={(e) => setProgress(e.target.value)} />
        </label>
        <label className="field milestone-field milestone-field-notes">
          <span>Catatan</span>
          <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Catatan progress…" />
        </label>
        <button type="button" className="btn btn-primary btn-sm" onClick={save} disabled={saving || !dirty}>
          {saving ? <><Spinner size={14} /> Menyimpan…</> : 'Simpan'}
        </button>
      </div>
    </div>
  )
}

function MilestoneSummaryCards({ summary, isOrders }) {
  return (
    <div className="report-stats">
      <div className="stat-card tone-blue">
        <span className="stat-card-label">{isOrders ? 'Rata-rata progress pesanan' : 'Rata-rata progress proyek'}</span>
        <strong>{summary?.avgProgress ?? 0}%</strong>
        <span className="stat-card-sub">
          {isOrders ? `${summary?.totalOrders ?? 0} pesanan Accepted` : `${summary?.totalProjects ?? 0} proyek`} · {summary?.totalMilestones ?? 0} milestone
        </span>
      </div>
      <div className="stat-card tone-green">
        <span className="stat-card-label">Milestone selesai</span>
        <strong>{summary?.completedMilestones ?? 0}</strong>
        <span className="stat-card-sub">Status Completed (100%)</span>
      </div>
      <div className="stat-card tone-orange">
        <span className="stat-card-label">Sedang berjalan</span>
        <strong>{summary?.inProgressMilestones ?? 0}</strong>
        <span className="stat-card-sub">Status In Progress</span>
      </div>
      <div className="stat-card tone-navy">
        <span className="stat-card-label">Terlambat / belum mulai</span>
        <strong>{(summary?.delayedMilestones ?? 0)} / {(summary?.notStartedMilestones ?? 0)}</strong>
        <span className="stat-card-sub">Delayed / Not Started</span>
      </div>
    </div>
  )
}

export default function AdminProgress() {
  const [tab, setTab] = useState('orders')
  const projectsFetch = useFetch(() => api('/admin/milestones'), [])
  const ordersFetch = useFetch(() => api('/admin/order-milestones'), [])
  const [projectId, setProjectId] = useState(null)
  const [orderId, setOrderId] = useState(null)

  const isOrders = tab === 'orders'
  const active = isOrders ? ordersFetch : projectsFetch
  const { data, loading, error, reload } = active
  const items = isOrders ? (data?.orders || []) : (data?.projects || [])
  const selected = items.find((p) => p.id === (isOrders ? orderId : projectId)) || items[0] || null
  const summary = data?.summary
  const selectItem = (id) => (isOrders ? setOrderId(id) : setProjectId(id))

  return (
    <div className="dash">
      <div className="dash-welcome">
        <div>
          <h2>Progress &amp; milestone pekerjaan</h2>
          <p>Progress pesanan pelanggan dibuat otomatis dari layanan/produk yang dipesan saat quotation berstatus Accepted. Progress pelanggan hanya menampilkan pesanan miliknya sendiri.</p>
        </div>
      </div>

      <div className="crm-tabs report-tabs">
        <button className={`crm-tab ${tab === 'orders' ? 'is-active' : ''}`} onClick={() => setTab('orders')}>
          <Target size={15} /> Pesanan pelanggan
        </button>
        <button className={`crm-tab ${tab === 'projects' ? 'is-active' : ''}`} onClick={() => setTab('projects')}>
          <Target size={15} /> Proyek portofolio
        </button>
      </div>

      {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <TableSkeleton rows={5} /> : (
        <>
          <MilestoneSummaryCards summary={summary} isOrders={isOrders} />

          {items.length === 0 ? (
            <div className="panel">
              <EmptyState
                icon={<Target size={28} />}
                title={isOrders ? 'Belum ada pesanan dengan progress' : 'Belum ada proyek'}
                description={isOrders
                  ? 'Milestone pekerjaan pelanggan dibuat otomatis ketika status quotation diubah menjadi Accepted di menu Quotation.'
                  : 'Tambahkan proyek di menu Portofolio untuk membuat milestone pekerjaan.'}
              />
            </div>
          ) : (
            <div className="progress-layout">
              <aside className="panel progress-project-list">
                <div className="panel-head">
                  <div>
                    <h2>{isOrders ? 'Pesanan' : 'Proyek'}</h2>
                    <p>{items.length} {isOrders ? 'pesanan Accepted' : 'proyek dengan milestone'}</p>
                  </div>
                </div>
                <div className="progress-projects">
                  {items.map((p) => (
                    <button key={p.id} className={`progress-project ${selected?.id === p.id ? 'is-active' : ''}`} onClick={() => selectItem(p.id)}>
                      <div>
                        <strong>{isOrders ? (p.project_name || `Pesanan ${p.number}`) : p.title}</strong>
                        <span>
                          {isOrders
                            ? `${p.number} · ${p.customer_name}`
                            : `${p.category} · ${p.year}`}
                        </span>
                      </div>
                      <div className="progress-project-bar">
                        <i style={{ width: `${p.progress}%` }} />
                      </div>
                      <b>{p.progress}%</b>
                    </button>
                  ))}
                </div>
              </aside>

              {selected && (
                <section className="panel progress-detail">
                  <div className="panel-head">
                    <div>
                      {isOrders ? (
                        <>
                          <h2>{selected.project_name || `Pesanan ${selected.number}`}</h2>
                          <p>
                            {selected.number} · {selected.customer_name}
                            {selected.customer_company ? ` (${selected.customer_company})` : ''} · {selected.project_location || 'Lokasi belum diisi'}
                            {' · '}Total {idr(selected.total)} · Progress {selected.progress}%
                          </p>
                        </>
                      ) : (
                        <>
                          <h2>{selected.title}</h2>
                          <p>{selected.category} · {selected.year} · {selected.milestoneCount} tahapan · Progress keseluruhan {selected.progress}%</p>
                        </>
                      )}
                    </div>
                    <StatusBadge status={selected.status} />
                  </div>
                  <div className="milestone-overall">
                    <div className="milestone-bar milestone-bar-lg"><i style={{ width: `${selected.progress}%` }} /></div>
                    <div className="milestone-overall-legend">
                      {STATUSES.map((s) => <span key={s}>{s}: <b>{selected.byStatus?.[s] || 0}</b></span>)}
                      {isOrders && <span>Tanggal order: <b>{dateId(selected.created_at)}</b></span>}
                    </div>
                  </div>
                  <div className="milestone-list">
                    {selected.milestones.map((m) => (
                      <MilestoneRow
                        key={m.id}
                        milestone={m}
                        endpoint={isOrders ? `/admin/quotation-milestones/${m.id}` : `/admin/milestones/${m.id}`}
                        onSaved={() => reload()}
                      />
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}

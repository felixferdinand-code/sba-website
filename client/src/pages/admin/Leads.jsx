import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Modal, { ConfirmDialog } from '../../components/Modal'
import StatusBadge from '../../components/StatusBadge'
import Pagination from '../../components/Pagination'
import { EmptyState, ErrorState, Spinner, TableSkeleton } from '../../components/States'
import {
  ArrowRight, Calendar, Close, FileText, Mail, MapPin, Phone, Plus, Search, Trash,
  Users, Wallet, WhatsApp,
} from '../../components/Icons'
import { api } from '../../lib/api'
import { useDebounced, useFetch, useLockBody } from '../../lib/hooks'
import { idr, dateTimeId, dateId, initials, num } from '../../lib/format'
import { useToast } from '../../context/ToastContext'

const STATUSES = ['New Lead', 'Contacted', 'Quotation Sent', 'Deal', 'Cancelled']
const FOLLOWUP_TYPES = ['Catatan', 'Telepon', 'WhatsApp', 'Email', 'Meeting', 'Survey', 'Quotation', 'Deal']
const EMPTY_LEAD = {
  name: '', phone: '', email: '', company: '', productInterest: '', budget: '', status: 'New Lead',
  message: '',
}

export default function Leads() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') || ''
  const leadParam = params.get('lead')
  const { show } = useToast()
  const [search, setSearch] = useState('')
  const debounced = useDebounced(search)
  const [page, setPage] = useState(1)

  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [updating, setUpdating] = useState(false)
  const [followType, setFollowType] = useState('Catatan')
  const [followNote, setFollowNote] = useState('')
  const [following, setFollowing] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const [addOpen, setAddOpen] = useState(params.get('new') === '1')
  const [newLead, setNewLead] = useState(EMPTY_LEAD)
  const [newErrors, setNewErrors] = useState({})
  const [creating, setCreating] = useState(false)

  useLockBody(!!leadParam || addOpen)

  const query = useMemo(() => {
    const q = new URLSearchParams()
    if (debounced) q.set('search', debounced)
    if (status) q.set('status', status)
    q.set('page', String(page))
    return q.toString()
  }, [debounced, status, page])

  const { data, loading, error, reload } = useFetch(() => api(`/admin/leads?${query}`), [query])

  useEffect(() => { setPage(1) }, [debounced, status])

  useEffect(() => {
    if (!leadParam) { setDetail(null); return }
    let alive = true
    setDetailLoading(true)
    setDetailError('')
    api(`/admin/leads/${leadParam}`)
      .then((d) => { if (alive) setDetail(d.lead) })
      .catch((e) => { if (alive) setDetailError(e.message) })
      .finally(() => { if (alive) setDetailLoading(false) })
    return () => { alive = false }
  }, [leadParam])

  useEffect(() => {
    if (!leadParam && !addOpen) return
    const onKey = (e) => { if (e.key === 'Escape') { closeDrawer(); setAddOpen(false) } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leadParam, addOpen])

  const setStatusFilter = (value) => {
    const next = new URLSearchParams(params)
    if (value) next.set('status', value)
    else next.delete('status')
    setParams(next)
    setPage(1)
  }

  const openLead = (id) => {
    const next = new URLSearchParams(params)
    next.set('lead', String(id))
    setParams(next)
    setFollowType('Catatan')
    setFollowNote('')
  }

  const closeDrawer = () => {
    const next = new URLSearchParams(params)
    next.delete('lead')
    setParams(next)
    setDetail(null)
  }

  const changeStatus = async (value) => {
    if (!detail || updating) return
    setUpdating(true)
    try {
      const result = await api(`/admin/leads/${detail.id}`, { method: 'PATCH', body: { status: value } })
      const fresh = await api(`/admin/leads/${detail.id}`)
      setDetail(fresh.lead)
      reload()
      show(result.message || 'Status lead diperbarui.')
    } catch (e) {
      show(e.message, 'error')
    } finally {
      setUpdating(false)
    }
  }

  const submitFollowup = async (e) => {
    e.preventDefault()
    if (!detail) return
    if (followNote.trim().length < 3) { show('Catatan follow-up minimal 3 karakter.', 'error'); return }
    setFollowing(true)
    try {
      const result = await api(`/admin/leads/${detail.id}/followups`, { method: 'POST', body: { type: followType, note: followNote } })
      setDetail((d) => ({ ...d, followups: result.followups }))
      setFollowNote('')
      reload()
      show('Follow-up tersimpan.')
    } catch (e2) {
      show(e2.message, 'error')
    } finally {
      setFollowing(false)
    }
  }

  const removeLead = async () => {
    if (!detail) return
    setDeleting(true)
    try {
      await api(`/admin/leads/${detail.id}`, { method: 'DELETE' })
      show('Lead dihapus.')
      setDeleteOpen(false)
      closeDrawer()
      reload()
    } catch (e) {
      show(e.message, 'error')
    } finally {
      setDeleting(false)
    }
  }

  const createLead = async (e) => {
    e.preventDefault()
    const err = {}
    if (newLead.name.trim().length < 2) err.name = 'Nama minimal 2 karakter.'
    if (!/^\d{8,15}$/.test(newLead.phone.replace(/[\s\-().+]/g, ''))) err.phone = 'Nomor telepon tidak valid.'
    if (newLead.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(newLead.email)) err.email = 'Email tidak valid.'
    if (newLead.message.trim().length < 10) err.message = 'Catatan minimal 10 karakter.'
    setNewErrors(err)
    if (Object.keys(err).length) return
    setCreating(true)
    try {
      await api('/admin/leads', {
        method: 'POST',
        body: {
          ...newLead,
          budget: Number(newLead.budget) || 0,
          source: 'Manual Admin',
          productInterest: newLead.productInterest,
        },
      })
      show('Lead baru ditambahkan.')
      setAddOpen(false)
      setNewLead(EMPTY_LEAD)
      reload()
    } catch (e2) {
      show(e2.message, 'error')
    } finally {
      setCreating(false)
    }
  }

  const counts = data?.counts || {}
  const totalAll = STATUSES.reduce((s, v) => s + (counts[v] || 0), 0)

  return (
    <div className="dash">
      <div className="dash-welcome">
        <div>
          <h2>Leads & CRM</h2>
          <p>Kelola seluruh calon pelanggan dan riwayat komunikasinya.</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setAddOpen(true)}><Plus size={16} /> Tambah lead</button>
      </div>

      <div className="panel">
        <div className="crm-toolbar">
          <div className="crm-tabs">
            <button className={`crm-tab ${!status ? 'is-active' : ''}`} onClick={() => setStatusFilter('')}>
              Semua <span>{totalAll}</span>
            </button>
            {STATUSES.map((s) => (
              <button key={s} className={`crm-tab ${status === s ? 'is-active' : ''}`} onClick={() => setStatusFilter(s)}>
                {s} <span>{counts[s] || 0}</span>
              </button>
            ))}
          </div>
          <div className="crm-search">
            <Search size={17} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama, telepon, kode lead…" aria-label="Cari lead" />
            {search && <button onClick={() => setSearch('')} aria-label="Hapus pencarian"><Close size={15} /></button>}
          </div>
        </div>

        {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <TableSkeleton rows={7} /> : data?.items?.length === 0 ? (
          <EmptyState
            icon={<Users size={28} />}
            title="Tidak ada lead ditemukan"
            description={search || status ? 'Coba ubah kata kunci atau filter status.' : 'Lead dari website, estimator, dan input manual akan muncul di sini.'}
            action={(search || status) ? <button className="btn btn-outline btn-sm" onClick={() => { setSearch(''); setStatusFilter('') }}>Reset filter</button> : <button className="btn btn-primary btn-sm" onClick={() => setAddOpen(true)}>Tambah lead</button>}
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table leads-table">
                <thead>
                  <tr>
                    <th>Lead</th>
                    <th>Kontak</th>
                    <th>Minat</th>
                    <th>Status</th>
                    <th className="num">Estimasi</th>
                    <th>Diperbarui</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((lead) => (
                    <tr key={lead.id} onClick={() => openLead(lead.id)} className="clickable-row">
                      <td>
                        <div className="table-person">
                          <span className="avatar avatar-sm">{initials(lead.name)}</span>
                          <div><strong>{lead.name}</strong><span>{lead.code} · {lead.source}</span></div>
                        </div>
                      </td>
                      <td>
                        <div className="table-stack">
                          <span>{lead.phone}</span>
                          <span>{lead.email || '-'}</span>
                        </div>
                      </td>
                      <td><span className="table-interest">{lead.product_interest || lead.company || '-'}</span></td>
                      <td><StatusBadge status={lead.status} /></td>
                      <td className="num">{lead.budget ? idr(lead.budget) : '-'}</td>
                      <td><span className="table-date">{dateId(lead.updated_at)}</span></td>
                      <td><button className="icon-btn" aria-label={`Buka ${lead.name}`}><ArrowRight size={16} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="table-foot">
              <span>Menampilkan {data.items.length} dari {data.total} lead</span>
              <Pagination page={data.page} pages={data.pages} onChange={setPage} />
            </div>
          </>
        )}
      </div>

      {leadParam && (
        <div className="drawer-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) closeDrawer() }}>
          <aside className="drawer" role="dialog" aria-modal="true" aria-label="Detail lead">
            <div className="drawer-head">
              <span>Detail lead</span>
              <button className="icon-btn" onClick={closeDrawer} aria-label="Tutup"><Close size={20} /></button>
            </div>
            {detailLoading ? (
              <div className="center pad-48"><Spinner size={28} /></div>
            ) : detailError ? (
              <div className="pad-24"><ErrorState message={detailError} onRetry={() => openLead(leadParam)} /></div>
            ) : detail ? (
              <>
                <div className="drawer-profile">
                  <span className="avatar avatar-lg">{initials(detail.name)}</span>
                  <div>
                    <h2>{detail.name}</h2>
                    <p>{detail.code} · {detail.company || 'Perorangan'}</p>
                  </div>
                  <StatusBadge status={detail.status} />
                </div>

                <div className="drawer-section">
                  <h3>Status pipeline</h3>
                  <select className="input-select status-select" value={detail.status} onChange={(e) => changeStatus(e.target.value)} disabled={updating}>
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  {updating && <span className="inline-loading"><Spinner size={14} /> Menyimpan status…</span>}
                </div>

                <div className="drawer-section">
                  <h3>Informasi kontak</h3>
                  <div className="detail-rows">
                    <div><span><Phone size={15} /> Telepon</span><a href={`tel:${detail.phone}`}>{detail.phone}</a></div>
                    <div><span><Mail size={15} /> Email</span>{detail.email ? <a href={`mailto:${detail.email}`}>{detail.email}</a> : <b>-</b>}</div>
                    <div><span><WhatsApp size={15} /> WhatsApp</span><a href={`https://wa.me/${detail.phone.replace(/[^\d]/g, '').replace(/^0/, '62')}`} target="_blank" rel="noreferrer">Chat pelanggan</a></div>
                    <div><span><Calendar size={15} /> Masuk</span><b>{dateTimeId(detail.created_at)}</b></div>
                    <div><span><Wallet size={15} /> Estimasi</span><b>{detail.budget ? idr(detail.budget) : '-'}</b></div>
                    <div><span><Users size={15} /> Sumber</span><b>{detail.source}</b></div>
                  </div>
                </div>

                <div className="drawer-section">
                  <h3>Kebutuhan</h3>
                  <p className="drawer-message">{detail.message}</p>
                </div>

                {detail.quotations?.length > 0 && (
                  <div className="drawer-section">
                    <h3>Quotation ({detail.quotations.length})</h3>
                    <div className="quote-links">
                      {detail.quotations.map((q) => (
                        <div className="quote-link" key={q.id}>
                          <div>
                            <strong>{q.number}</strong>
                            <span>{q.project_name || 'Tanpa nama proyek'} · {idr(q.total)}</span>
                          </div>
                          <div className="quote-link-actions">
                            <StatusBadge status={q.status} dot={false} />
                            <Link to={`/quotation/${q.token}`} target="_blank" className="icon-btn" title="Buka quotation"><FileText size={16} /></Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="drawer-section">
                  <h3>Tambah follow-up</h3>
                  <form className="follow-form" onSubmit={submitFollowup}>
                    <div className="follow-form-row">
                      <select className="input-select" value={followType} onChange={(e) => setFollowType(e.target.value)} aria-label="Jenis follow-up">
                        {FOLLOWUP_TYPES.map((t) => <option key={t}>{t}</option>)}
                      </select>
                    </div>
                    <textarea value={followNote} onChange={(e) => setFollowNote(e.target.value)} rows={3}
                      placeholder="Tulis hasil komunikasi, kesepakatan, atau langkah berikutnya…" />
                    <button className="btn btn-primary btn-sm" disabled={following}>
                      {following ? <><Spinner size={15} /> Menyimpan…</> : 'Simpan follow-up'}
                    </button>
                  </form>
                </div>

                <div className="drawer-section">
                  <h3>Riwayat follow-up</h3>
                  <div className="timeline-list">
                    {detail.followups.length === 0 && <p className="muted">Belum ada follow-up.</p>}
                    {detail.followups.map((f) => (
                      <div className="timeline-entry" key={f.id}>
                        <span className="timeline-entry-dot" />
                        <div>
                          <div className="timeline-entry-head"><strong>{f.type}</strong><span>{dateTimeId(f.created_at)}</span></div>
                          <p>{f.note}</p>
                          <small>{f.created_by}</small>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="drawer-foot">
                  <button className="btn btn-danger-ghost btn-sm" onClick={() => setDeleteOpen(true)}><Trash size={15} /> Hapus lead</button>
                  <a className="btn btn-outline btn-sm" href={`https://wa.me/${detail.phone.replace(/[^\d]/g, '').replace(/^0/, '62')}`} target="_blank" rel="noreferrer">Hubungi via WhatsApp</a>
                </div>
              </>
            ) : null}
          </aside>
        </div>
      )}

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Tambah lead baru"
        subtitle="Data akan langsung masuk ke pipeline CRM."
        footer={(
          <>
            <button className="btn btn-ghost" onClick={() => setAddOpen(false)}>Batal</button>
            <button className="btn btn-primary" onClick={createLead} disabled={creating}>{creating ? 'Menyimpan…' : 'Simpan lead'}</button>
          </>
        )}
      >
        <form className="form-grid" onSubmit={createLead}>
          <label className={`field ${newErrors.name ? 'has-error' : ''}`}>
            <span>Nama lengkap <b>*</b></span>
            <input value={newLead.name} onChange={(e) => setNewLead({ ...newLead, name: e.target.value })} placeholder="Nama calon pelanggan" />
            {newErrors.name && <em>{newErrors.name}</em>}
          </label>
          <label className={`field ${newErrors.phone ? 'has-error' : ''}`}>
            <span>Nomor telepon <b>*</b></span>
            <input value={newLead.phone} onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })} placeholder="08xxxxxxxxxx" />
            {newErrors.phone && <em>{newErrors.phone}</em>}
          </label>
          <label className={`field ${newErrors.email ? 'has-error' : ''}`}>
            <span>Email</span>
            <input value={newLead.email} onChange={(e) => setNewLead({ ...newLead, email: e.target.value })} placeholder="nama@email.com" />
            {newErrors.email && <em>{newErrors.email}</em>}
          </label>
          <label className="field">
            <span>Perusahaan</span>
            <input value={newLead.company} onChange={(e) => setNewLead({ ...newLead, company: e.target.value })} placeholder="Nama perusahaan" />
          </label>
          <label className="field">
            <span>Produk / layanan diminati</span>
            <input value={newLead.productInterest} onChange={(e) => setNewLead({ ...newLead, productInterest: e.target.value })} placeholder="Contoh: Gudang prefab" />
          </label>
          <label className="field">
            <span>Estimasi anggaran (Rp)</span>
            <input type="number" min="0" value={newLead.budget} onChange={(e) => setNewLead({ ...newLead, budget: e.target.value })} placeholder="0" />
          </label>
          <label className="field">
            <span>Status awal</span>
            <select value={newLead.status} onChange={(e) => setNewLead({ ...newLead, status: e.target.value })}>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label className={`field field-full ${newErrors.message ? 'has-error' : ''}`}>
            <span>Catatan kebutuhan <b>*</b></span>
            <textarea rows={4} value={newLead.message} onChange={(e) => setNewLead({ ...newLead, message: e.target.value })} placeholder="Kebutuhan, lokasi, atau informasi awal dari pelanggan…" />
            {newErrors.message && <em>{newErrors.message}</em>}
          </label>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={removeLead}
        loading={deleting}
        title="Hapus lead ini?"
        description={`Lead ${detail?.name} beserta riwayat follow-up akan dihapus permanen. Quotation yang pernah dibuat tetap tersimpan.`}
      />
    </div>
  )
}

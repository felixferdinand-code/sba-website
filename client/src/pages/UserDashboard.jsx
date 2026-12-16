import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import StatusBadge from '../components/StatusBadge'
import { ErrorState, PageLoader } from '../components/States'
import { ArrowRight, ArrowUpRight, Calendar, FileText, LogOut, Plus, Shield, Target } from '../components/Icons'
import { api } from '../lib/api'
import { dateId, idr } from '../lib/format'
import { useFetch } from '../lib/hooks'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function UserDashboard() {
  const { user, logout } = useAuth()
  const { show } = useToast()
  const navigate = useNavigate()
  const { data, loading, error, reload } = useFetch(() => api('/account/quotations'), [])
  const progress = useFetch(() => api('/account/progress'), [])
  const [progressProjectId, setProgressProjectId] = useState(null)
  const items = data?.items || []
  const totalValue = items.reduce((sum, item) => sum + (Number(item.total) || 0), 0)
  const firstName = (user?.name || 'Pelanggan').split(' ')[0]
  const orders = progress.data?.orders || []
  const selectedProject = orders.find((p) => p.id === progressProjectId)
    || orders.find((p) => p.status === 'In Progress' || p.status === 'Delayed')
    || orders[0] || null
  const progressSummary = progress.data?.summary

  const handleLogout = async () => {
    await logout()
    show('Anda telah keluar.')
    navigate('/')
  }

  return (
    <div className="account-page">
      <section className="account-hero">
        <div className="container">
          <span className="eyebrow">Akun pelanggan</span>
          <h1>Selamat datang,<br /><em>{firstName}.</em></h1>
          <p>
            Semua RAB dan penawaran resmi Anda tersimpan di sini.
            Lanjutkan estimasi, pantau status, atau unduh kembali dokumennya.
          </p>
          <div className="account-actions">
            <Link to="/estimator" className="btn btn-primary"><Plus size={17} /> Buat RAB baru</Link>
            <Link to="/katalog" className="btn btn-outline">Jelajahi katalog <ArrowUpRight size={16} /></Link>
            <button type="button" className="account-logout" onClick={handleLogout}><LogOut size={16} /> Keluar</button>
          </div>
        </div>
      </section>

      <section className="section account-body">
        <div className="container">
          <div className="account-stats">
            <div>
              <span>Total quotation</span>
              <strong>{loading ? '—' : items.length}</strong>
            </div>
            <div>
              <span>Nilai penawaran</span>
              <strong>{loading ? '—' : idr(totalValue)}</strong>
            </div>
            <div>
              <span>Status akun</span>
              <strong className="account-status"><Shield size={18} /> Terverifikasi</strong>
            </div>
          </div>

          <div className="panel account-panel account-progress-panel">
            <div className="panel-head">
              <div>
                <h2><Target size={18} /> Progress pekerjaan pesanan Anda</h2>
                <p>Hanya menampilkan progress dari layanan/produk yang Anda pesan dan telah dikonfirmasi (quotation Accepted).</p>
              </div>
              {progressSummary && (
                <span className="account-progress-badge">
                  Rata-rata progress <b>{progressSummary.avgProgress}%</b>
                </span>
              )}
            </div>

            {progress.error ? (
              <ErrorState message={progress.error} onRetry={progress.reload} />
            ) : progress.loading ? (
              <PageLoader label="Memuat progress pekerjaan…" />
            ) : orders.length === 0 ? (
              <div className="account-empty">
                <span className="state-icon"><Target size={26} /></span>
                <h3>Belum ada pesanan yang sedang berjalan</h3>
                <p>Progress pekerjaan hanya tersedia untuk layanan/produk yang Anda pesan setelah quotation disetujui. Hubungi tim SBA atau buat quotation melalui Estimator RAB.</p>
                <Link to="/estimator" className="btn btn-primary btn-sm"><Plus size={15} /> Buat RAB baru</Link>
              </div>
            ) : (
              <div className="account-progress-layout">
                <div className="account-progress-list">
                  {orders.map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      className={`account-progress-project ${selectedProject?.id === p.id ? 'is-active' : ''}`}
                      onClick={() => setProgressProjectId(p.id)}
                    >
                      <div className="account-progress-project-head">
                        <div>
                          <strong>{p.title}</strong>
                          <span>{p.number} · {dateId(p.created_at)}</span>
                        </div>
                        <b>{p.progress}%</b>
                      </div>
                      <div className="account-progress-bar"><i style={{ width: `${p.progress}%` }} /></div>
                      <div className="account-progress-project-foot">
                        <StatusBadge status={p.status} dot={false} />
                        <small>{p.milestoneCount} tahapan</small>
                      </div>
                    </button>
                  ))}
                </div>

                {selectedProject && (
                  <div className="account-progress-detail">
                    <div className="account-progress-detail-head">
                      <div>
                        <span className="account-progress-cat">{selectedProject.number} · {selectedProject.location || 'Lokasi belum diisi'}</span>
                        <h3>{selectedProject.title}</h3>
                      </div>
                      <StatusBadge status={selectedProject.status} />
                    </div>
                    <div className="account-progress-overall">
                      <div className="account-progress-overall-label">
                        <span>Progress keseluruhan</span>
                        <strong>{selectedProject.progress}%</strong>
                      </div>
                      <div className="account-progress-bar account-progress-bar-lg"><i style={{ width: `${selectedProject.progress}%` }} /></div>
                    </div>
                    <div className="account-milestone-list">
                      {selectedProject.milestones.map((m) => (
                        <div className={`account-milestone ${m.status === 'Delayed' ? 'is-delayed' : ''}`} key={m.id}>
                          <span className="account-milestone-seq">{m.seq}</span>
                          <div className="account-milestone-main">
                            <div className="account-milestone-head">
                              <strong>{m.name}</strong>
                              <StatusBadge status={m.status} dot={false} />
                            </div>
                            <p>{m.description}</p>
                            <div className="account-milestone-meta">
                              <span><Calendar size={12} /> {dateId(m.planned_start)} – {dateId(m.planned_end)}</span>
                              {m.actual_end && <span>Selesai: {dateId(m.actual_end)}</span>}
                            </div>
                          </div>
                          <div className="account-milestone-progress">
                            <b>{Number(m.progress).toLocaleString('id-ID')}%</b>
                            <div className="account-progress-bar"><i style={{ width: `${m.progress}%` }} /></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="panel account-panel">
            <div className="panel-head">
              <div>
                <h2>Quotation saya</h2>
                <p>Dokumen resmi yang dibuat dari Estimator RAB atas nama akun Anda.</p>
              </div>
              <Link to="/estimator" className="btn btn-outline btn-sm"><Plus size={15} /> RAB baru</Link>
            </div>

            {error ? (
              <ErrorState message={error} onRetry={reload} />
            ) : loading ? (
              <PageLoader label="Memuat quotation Anda…" />
            ) : items.length === 0 ? (
              <div className="account-empty">
                <span className="state-icon"><FileText size={26} /></span>
                <h3>Belum ada quotation</h3>
                <p>Susun RAB pertama Anda, lalu sistem akan membuat penawaran resmi yang tersimpan di akun ini.</p>
                <Link to="/estimator" className="btn btn-primary">Mulai hitung RAB <ArrowRight size={16} /></Link>
              </div>
            ) : (
              <div className="account-list">
                {items.map((item) => (
                  <article className="account-row" key={item.id}>
                    <div className="account-row-main">
                      <span className="account-row-number">{item.number}</span>
                      <h3>{item.project_name || 'Proyek tanpa nama'}</h3>
                      <p>{item.project_location || 'Lokasi belum diisi'} · {dateId(item.created_at)}</p>
                    </div>
                    <div className="account-row-meta">
                      <span>Total</span>
                      <strong>{idr(item.total)}</strong>
                      <small>Produk {idr(item.product_subtotal)} · Jasa {idr(item.service_subtotal)}</small>
                    </div>
                    <StatusBadge status={item.status} />
                    <Link to={`/akun/quotation/${item.id}`} className="account-row-link" aria-label={`Lihat ${item.number}`}>
                      Lihat <ArrowUpRight size={16} />
                    </Link>
                  </article>
                ))}
              </div>
            )}
          </div>

          <p className="account-note">
            PPN 11% ditambahkan pada quotation resmi. Ringkasan RAB menampilkan subtotal sebelum pajak.
          </p>
        </div>
      </section>
    </div>
  )
}

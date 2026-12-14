import { Link, useNavigate } from 'react-router-dom'
import StatusBadge from '../components/StatusBadge'
import { ErrorState, PageLoader } from '../components/States'
import { ArrowRight, ArrowUpRight, FileText, LogOut, Plus, Shield } from '../components/Icons'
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
  const items = data?.items || []
  const totalValue = items.reduce((sum, item) => sum + (Number(item.total) || 0), 0)
  const firstName = (user?.name || 'Pelanggan').split(' ')[0]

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
                      <small>termasuk PPN 11%</small>
                    </div>
                    <StatusBadge status={item.status} />
                    <Link to={`/quotation/${item.token}`} className="account-row-link" aria-label={`Lihat ${item.number}`}>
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

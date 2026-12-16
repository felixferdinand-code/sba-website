import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import Logo from '../../components/Logo'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { initials } from '../../lib/format'
import {
  Box, Chart, Close, Dashboard, External, FileText, Folder, Logout, Menu, Target, Users,
} from '../../components/Icons'

const NAV = [
  { to: '/admin', label: 'Ringkasan', icon: <Dashboard size={19} />, end: true },
  { to: '/admin/leads', label: 'Leads & CRM', icon: <Users size={19} /> },
  { to: '/admin/quotations', label: 'Quotation', icon: <FileText size={19} /> },
  { to: '/admin/produk', label: 'Produk & Jasa', icon: <Box size={19} /> },
  { to: '/admin/portofolio', label: 'Portofolio', icon: <Folder size={19} /> },
  { to: '/admin/progress', label: 'Progress', icon: <Target size={19} /> },
  { to: '/admin/laporan', label: 'Laporan', icon: <Chart size={19} /> },
]

const TITLES = {
  '/admin': ['Ringkasan Dashboard', 'Pantau performa pipeline dan aktivitas terbaru.'],
  '/admin/leads': ['Leads & CRM', 'Kelola calon pelanggan, status, dan riwayat follow-up.'],
  '/admin/quotations': ['Quotation', 'Pantau penawaran yang dibuat dari estimator maupun manual.'],
  '/admin/produk': ['Produk & Jasa', 'Kelola katalog, harga produk, harga jasa, dan ketersediaan.'],
  '/admin/portofolio': ['Portofolio', 'Kelola dokumentasi proyek yang tampil di website.'],
  '/admin/progress': ['Progress Pekerjaan', 'Pantau milestone, status, dan persentase penyelesaian proyek.'],
  '/admin/laporan': ['Laporan', 'Laporan produk terjual dari transaksi aktual dan rincian pipeline.'],
}

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const { show } = useToast()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const [title, subtitle] = TITLES[location.pathname] || ['Dashboard', 'Area administrasi SBA.']

  const handleLogout = async () => {
    await logout()
    show('Anda telah logout.')
  }

  return (
    <div className="admin-shell">
      <aside className={`admin-sidebar ${open ? 'is-open' : ''}`}>
        <div className="admin-sidebar-head">
          <Logo variant="light" />
          <button className="icon-btn admin-sidebar-close" onClick={() => setOpen(false)} aria-label="Tutup menu"><Close size={20} /></button>
        </div>
        <div className="admin-workspace">
          <span>Workspace</span>
          <strong>SBA HQ</strong>
        </div>
        <nav className="admin-nav" aria-label="Navigasi admin">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setOpen(false)}
              className={({ isActive }) => isActive ? 'active' : ''}>
              {item.icon}<span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="admin-sidebar-foot">
          <Link to="/" className="admin-view-site"><External size={16} /> Lihat website</Link>
          <div className="admin-user">
            <span className="avatar">{initials(user?.name)}</span>
            <div>
              <strong>{user?.name || 'Admin'}</strong>
              <span>{user?.email}</span>
            </div>
            <button className="icon-btn" onClick={handleLogout} title="Logout" aria-label="Logout"><Logout size={18} /></button>
          </div>
        </div>
      </aside>

      {open && <div className="admin-backdrop" onClick={() => setOpen(false)} />}

      <div className="admin-main">
        <header className="admin-topbar">
          <button className="icon-btn admin-menu" onClick={() => setOpen(true)} aria-label="Buka menu"><Menu size={22} /></button>
          <div className="admin-topbar-title">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          <div className="admin-topbar-actions">
            <span className="admin-live"><i /> Sistem aktif</span>
            <span className="avatar avatar-sm">{initials(user?.name)}</span>
          </div>
        </header>
        <div className="admin-content">
          <Outlet />
        </div>
      </div>
    </div>
  )
}

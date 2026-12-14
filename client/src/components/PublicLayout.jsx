import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import Logo from './Logo'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useReveal } from '../lib/hooks'
import { ArrowRight, Cart, Close, Mail, MapPin, Menu, Phone, Users as UsersIcon, WhatsApp } from './Icons'

const NAV = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/profil', label: 'Profil' },
  { to: '/katalog', label: 'Katalog' },
  { to: '/portofolio', label: 'Portofolio' },
  { to: '/estimator', label: 'Estimator RAB' },
  { to: '/kontak', label: 'Kontak' },
]

export default function PublicLayout() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { count } = useCart()
  const { user } = useAuth()
  const location = useLocation()
  const isHome = location.pathname === '/'
  const overlay = isHome && !scrolled
  useReveal()

  useEffect(() => {
    setOpen(false)
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' })
  }, [location.pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className="site">
      <header className={`site-header ${scrolled ? 'is-scrolled' : ''} ${isHome ? 'is-home' : ''} ${overlay ? 'is-overlay' : ''}`}>
        <div className="container header-inner">
          <Logo variant={overlay ? 'light' : 'dark'} />
          <nav className="main-nav" aria-label="Navigasi utama">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => isActive ? 'active' : ''}>
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="header-actions">
            <Link to={user ? (user.role === 'admin' ? '/admin' : '/akun') : '/login'} className="account-link" aria-label={user ? 'Buka akun saya' : 'Masuk ke akun'}>
              <UsersIcon size={18} />
              <span>{user ? (user.role === 'admin' ? 'Admin' : 'Akun') : 'Masuk'}</span>
            </Link>
            <Link to="/estimator" className="cart-link" aria-label={`Estimator RAB, ${count} item`}>
              <Cart size={20} />
              {count > 0 && <span className="cart-count">{count}</span>}
            </Link>
            <Link to="/kontak" className="btn btn-primary btn-sm header-cta">
              Konsultasi Gratis <ArrowRight size={16} />
            </Link>
            <button className="menu-btn" onClick={() => setOpen(true)} aria-label="Buka menu" aria-expanded={open}>
              <Menu size={22} />
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div className="mobile-drawer" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="mobile-drawer-head">
            <Logo />
            <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Tutup menu"><Close size={22} /></button>
          </div>
          <nav className="mobile-nav">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => isActive ? 'active' : ''}>
                {item.label} <ArrowRight size={16} />
              </NavLink>
            ))}
          </nav>
          <div className="mobile-drawer-foot">
            <Link to={user ? (user.role === 'admin' ? '/admin' : '/akun') : '/login'} className="btn btn-outline btn-block">
              <UsersIcon size={18} /> {user ? (user.role === 'admin' ? 'Dashboard admin' : 'Akun saya') : 'Masuk / Daftar'}
            </Link>
            <Link to="/estimator" className="btn btn-outline btn-block"><Cart size={18} /> Estimator RAB {count > 0 && `(${count})`}</Link>
            <Link to="/kontak" className="btn btn-primary btn-block">Konsultasi Gratis</Link>
            <a href="https://wa.me/6281210008899" target="_blank" rel="noreferrer" className="mobile-contact">
              <WhatsApp size={18} /> +62 812 1000 8899
            </a>
          </div>
        </div>
      )}

      <main className="site-main">
        <Outlet />
      </main>

      <a className={`wa-float ${isHome || location.pathname.startsWith('/estimator') || location.pathname.startsWith('/akun') ? 'wa-float-hidden' : ''}`} href="https://wa.me/6281210008899" target="_blank" rel="noreferrer" aria-label="Hubungi kami via WhatsApp">
        <WhatsApp size={24} />
        <span>Chat kami</span>
      </a>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-brand">
              <Logo variant="light" />
              <p>SBA adalah integrated construction partner untuk material bangunan, prefabrikasi, dan jasa konstruksi—termasuk pengadaan dan renovasi proyek sekolah melalui SIPLAH—dengan standar mutu, transparansi biaya, dan ketepatan waktu.</p>
              <div className="footer-social">
                <a href="https://wa.me/6281210008899" target="_blank" rel="noreferrer" aria-label="WhatsApp"><WhatsApp size={18} /></a>
                <a href="mailto:sales@sumberberkatabadi.co.id" aria-label="Email"><Mail size={18} /></a>
                <a href="tel:+622150008899" aria-label="Telepon"><Phone size={18} /></a>
              </div>
            </div>
            <div className="footer-col">
              <h4>Perusahaan</h4>
              <Link to="/profil">Tentang Kami</Link>
              <Link to="/portofolio">Portofolio Proyek</Link>
              <Link to="/kontak">Hubungi Kami</Link>
              <Link to="/login">Portal Admin</Link>
            </div>
            <div className="footer-col">
              <h4>Layanan</h4>
              <Link to="/katalog?category=material">Material Bangunan</Link>
              <Link to="/katalog?category=prefabrikasi">Produk Prefabrikasi</Link>
              <Link to="/katalog?category=jasa">Jasa Konstruksi</Link>
              <Link to="/estimator">Estimator RAB</Link>
            </div>
            <div className="footer-col footer-contact">
              <h4>Kantor Pusat</h4>
              <p><MapPin size={17} /> Gedung SBA, Jl. Jend. Sudirman Kav. 52-53, Jakarta Selatan 12190</p>
              <a href="tel:+622150008899"><Phone size={17} /> +62 21 5000 8899</a>
              <a href="mailto:sales@sumberberkatabadi.co.id"><Mail size={17} /> sales@sumberberkatabadi.co.id</a>
              <p><ClockIcon /> Senin–Jumat, 08.30–17.30 WIB</p>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} CV Sumber Berkat Abadi. Seluruh hak cipta dilindungi.</span>
            <div>
              <span>Jakarta · Surabaya · Bandung</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />
    </svg>
  )
}

import { Link } from 'react-router-dom'
import { ArrowRight, Home } from '../components/Icons'
import Logo from '../components/Logo'

export default function NotFound() {
  return (
    <div className="notfound">
      <div className="notfound-grid" aria-hidden="true" />
      <Logo variant="light" />
      <span className="notfound-code">404</span>
      <h1>Halaman tidak ditemukan</h1>
      <p>Halaman yang Anda cari mungkin telah dipindahkan atau alamatnya salah.</p>
      <div className="notfound-actions">
        <Link to="/" className="btn btn-primary"><Home size={17} /> Kembali ke beranda</Link>
        <Link to="/katalog" className="btn btn-ghost-light">Buka katalog <ArrowRight size={16} /></Link>
      </div>
    </div>
  )
}

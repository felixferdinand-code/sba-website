import { Link } from 'react-router-dom'

export default function Logo({ variant = 'dark', compact = false }) {
  return (
    <Link to="/" className={`logo logo-${variant}${compact ? ' logo-compact' : ''}`} aria-label="CV. Sumber Berkat Abadi - Beranda">
      <img
        src="/images/logo-sba.png?v=20261217"
        alt="CV. Sumber Berkat Abadi — Kontraktor & Perdagangan Umum"
        className="logo-img"
      />
    </Link>
  )
}

import { Link } from 'react-router-dom'

export default function Logo({ variant = 'dark', compact = false }) {
  const accent = variant === 'light' ? '#A9805A' : '#E8CCA7'
  return (
    <Link to="/" className={`logo logo-${variant}`} aria-label="SBA Sumber Berkat Abadi - Beranda">
      <span className="logo-mark" aria-hidden="true">
        <svg viewBox="0 0 40 40" width="38" height="38">
          <rect width="40" height="40" rx="9" fill={variant === 'light' ? '#fff' : '#161616'} />
          <rect x="8.5" y="23" width="5" height="8" rx="1.4" fill={accent} />
          <rect x="17.5" y="17.5" width="5" height="13.5" rx="1.4" fill={accent} />
          <rect x="26.5" y="12" width="5" height="19" rx="1.4" fill={accent} />
          <path d="M8.5 33.5h23" stroke={variant === 'light' ? '#161616' : '#fff'} strokeWidth="1.6" strokeLinecap="round" opacity=".55" />
        </svg>
      </span>
      {!compact && (
        <span className="logo-type">
          <strong>SBA</strong>
          <span>Sumber Berkat Abadi</span>
        </span>
      )}
    </Link>
  )
}

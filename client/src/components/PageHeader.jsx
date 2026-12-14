import { Link } from 'react-router-dom'
import { ChevronRight } from './Icons'

export default function PageHeader({ eyebrow, title, description, crumbs = [], children }) {
  return (
    <section className="page-hero">
      <div className="page-hero-grid" aria-hidden="true" />
      <div className="container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Beranda</Link>
          {crumbs.map((c) => (
            <span key={c.label}>
              <ChevronRight size={13} />
              {c.to ? <Link to={c.to}>{c.label}</Link> : <b>{c.label}</b>}
            </span>
          ))}
        </nav>
        <span className="eyebrow eyebrow-light">{eyebrow}</span>
        <h1>{title}</h1>
        {description && <p className="page-hero-desc">{description}</p>}
        {children}
      </div>
    </section>
  )
}

import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useFetch } from '../lib/hooks'
import ProjectCard from '../components/ProjectCard'
import { ErrorState, PageLoader } from '../components/States'
import { ArrowRight, Calendar, CheckCircle, MapPin, User } from '../components/Icons'

export default function PortfolioDetail() {
  const { slug } = useParams()
  const { data, loading, error, reload } = useFetch(() => api(`/public/projects/${slug}`), [slug])

  if (loading) return <PageLoader label="Memuat detail proyek…" />
  if (error) {
    return (
      <div className="container section">
        <ErrorState message={error} onRetry={reload} />
        <div className="center mt-24"><Link to="/portofolio" className="btn btn-outline">Kembali ke portofolio</Link></div>
      </div>
    )
  }

  const { project, related } = data
  return (
    <>
      <section className="detail-hero">
        <div className="container">
          <nav className="breadcrumbs crumb-light" aria-label="Breadcrumb">
            <Link to="/">Beranda</Link><span>/</span>
            <Link to="/portofolio">Portofolio</Link><span>/</span>
            <b>{project.title}</b>
          </nav>
          <div className="detail-hero-grid">
            <div>
              <span className="eyebrow eyebrow-light">{project.category}</span>
              <h1>{project.title}</h1>
              <div className="detail-meta-row">
                <span><MapPin size={16} /> {project.location}</span>
                <span><Calendar size={16} /> {project.year}</span>
                <span><User size={16} /> {project.client || 'Private client'}</span>
              </div>
            </div>
            <Link to="/kontak" className="btn btn-primary">Diskusikan proyek serupa <ArrowRight size={17} /></Link>
          </div>
        </div>
      </section>

      <section className="project-detail-body">
        <div className="container">
          <div className="project-detail-image" data-reveal>
            <img src={project.image_url} alt={project.title} onError={(e) => { e.currentTarget.src = '/placeholder.svg' }} />
          </div>
          <div className="project-detail-grid">
            <div className="project-detail-main">
              <span className="eyebrow">Ringkasan Proyek</span>
              <h2>Tentang proyek ini</h2>
              <p>{project.description}</p>
              <h3>Lingkup pekerjaan</h3>
              <ul className="scope-list">
                {project.scope.map((s) => <li key={s}><CheckCircle size={18} /> {s}</li>)}
              </ul>
            </div>
            <aside className="project-detail-side">
              <div className="info-card">
                <h3>Informasi proyek</h3>
                <dl>
                  <div><dt>Klien</dt><dd>{project.client || '-'}</dd></div>
                  <div><dt>Lokasi</dt><dd>{project.location}</dd></div>
                  <div><dt>Tahun</dt><dd>{project.year}</dd></div>
                  <div><dt>Kategori</dt><dd>{project.category}</dd></div>
                </dl>
                <Link to="/estimator" className="btn btn-outline btn-block">Hitung estimasi proyek</Link>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {related?.length > 0 && (
        <section className="section section-soft">
          <div className="container">
            <div className="section-head">
              <div>
                <span className="eyebrow">Proyek Lainnya</span>
                <h2>Lihat pekerjaan<br />kami yang lain.</h2>
              </div>
              <Link to="/portofolio" className="btn btn-outline">Semua proyek <ArrowRight size={16} /></Link>
            </div>
            <div className="projects-grid">
              {related.map((p) => <ProjectCard key={p.id} project={p} />)}
            </div>
          </div>
        </section>
      )}
    </>
  )
}

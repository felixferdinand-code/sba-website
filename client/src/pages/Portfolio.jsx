import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import ProjectCard from '../components/ProjectCard'
import { EmptyState, ErrorState } from '../components/States'
import { ArrowRight, Folder } from '../components/Icons'
import { api } from '../lib/api'
import { useFetch } from '../lib/hooks'

export default function Portfolio() {
  const { data, loading, error, reload } = useFetch(() => api('/public/projects'), [])
  const [category, setCategory] = useState('Semua')

  const categories = useMemo(() => {
    if (!data?.categories) return []
    return ['Semua', ...data.categories.map((c) => c.category)]
  }, [data])

  const projects = useMemo(() => {
    if (!data?.items) return []
    return category === 'Semua' ? data.items : data.items.filter((p) => p.category === category)
  }, [data, category])

  const yearRange = useMemo(() => {
    const years = [...new Set((data?.items || []).map((p) => Number(p.year)).filter(Boolean))].sort((a, b) => a - b)
    if (years.length === 0) return '2022–2026'
    if (years.length === 1) return String(years[0])
    return `${years[0]}–${years[years.length - 1]}`
  }, [data])

  return (
    <>
      <PageHeader
        eyebrow="Portofolio"
        title="Proyek yang kami kerjakan, dengan hasil yang dapat diperiksa."
        description="Rekam jejak lintas sektor — dari gedung komersial, fasilitas industri, hingga hunian dan infrastruktur."
        crumbs={[{ label: 'Portofolio' }]}
      >
        <div className="page-hero-stats">
          <div><strong>{loading ? '—' : data?.total ?? 0}</strong><span>Proyek terdokumentasi</span></div>
          <div><strong>{loading ? '—' : categories.length - 1}</strong><span>Kategori sektor</span></div>
          <div><strong>{yearRange}</strong><span>Rentang proyek terbaru</span></div>
        </div>
      </PageHeader>

      <section className="section">
        <div className="container">
          <div className="filter-bar">
            <div className="filter-tabs" role="tablist" aria-label="Filter kategori proyek">
              {categories.map((c) => (
                <button key={c} className={`filter-tab ${category === c ? 'is-active' : ''}`} onClick={() => setCategory(c)} role="tab" aria-selected={category === c}>
                  {c}
                  {c !== 'Semua' && <span>{data?.items.filter((p) => p.category === c).length}</span>}
                </button>
              ))}
            </div>
          </div>

          {error ? (
            <ErrorState message={error} onRetry={reload} />
          ) : loading ? (
            <div className="projects-grid projects-grid-page">
              {Array.from({ length: 6 }).map((_, i) => <div key={i} className="project-skeleton"><span className="skeleton" /></div>)}
            </div>
          ) : projects.length === 0 ? (
            <EmptyState
              icon={<Folder size={28} />}
              title="Belum ada proyek pada kategori ini"
              description="Silakan pilih kategori lain atau lihat seluruh portofolio kami."
              action={<button className="btn btn-outline btn-sm" onClick={() => setCategory('Semua')}>Tampilkan semua</button>}
            />
          ) : (
            <div className="projects-grid projects-grid-page">
              {projects.map((p) => <ProjectCard key={p.id} project={p} />)}
            </div>
          )}
        </div>
      </section>

      <section className="cta-section">
        <div className="container">
          <div className="cta-banner">
            <div>
              <span className="eyebrow eyebrow-light">Proyek Anda berikutnya</span>
              <h2>Ingin hasil seperti ini<br />untuk proyek Anda?</h2>
              <p>Konsultasikan kebutuhan Anda dan dapatkan rekomendasi teknis serta estimasi biaya awal.</p>
            </div>
            <div className="cta-actions">
              <Link to="/kontak" className="btn btn-primary btn-lg">Mulai konsultasi <ArrowRight size={18} /></Link>
              <Link to="/estimator" className="btn btn-ghost-light btn-lg">Hitung estimasi</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

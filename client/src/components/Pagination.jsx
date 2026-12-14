import { ChevronLeft, ChevronRight } from './Icons'

export default function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null
  const items = []
  const push = (p) => items.push(p)
  const start = Math.max(1, Math.min(page - 2, pages - 4))
  const end = Math.min(pages, start + 4)
  for (let i = start; i <= end; i++) push(i)

  return (
    <nav className="pagination" aria-label="Navigasi halaman">
      <button className="page-btn" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Halaman sebelumnya">
        <ChevronLeft size={16} />
      </button>
      {start > 1 && <span className="page-ellipsis">…</span>}
      {items.map((p) => (
        <button key={p} className={`page-btn ${p === page ? 'is-active' : ''}`} onClick={() => onChange(p)} aria-current={p === page ? 'page' : undefined}>
          {p}
        </button>
      ))}
      {end < pages && <span className="page-ellipsis">…</span>}
      <button className="page-btn" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Halaman berikutnya">
        <ChevronRight size={16} />
      </button>
    </nav>
  )
}

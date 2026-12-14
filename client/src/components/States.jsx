import { Alert, Refresh } from './Icons'

export function Spinner({ size = 20 }) {
  return <span className="spinner" style={{ width: size, height: size }} aria-hidden="true" />
}

export function PageLoader({ label = 'Memuat halaman…' }) {
  return (
    <div className="page-loader">
      <Spinner size={30} />
      <span>{label}</span>
    </div>
  )
}

export function ErrorState({ message = 'Terjadi kesalahan.', onRetry }) {
  return (
    <div className="state-box state-error" role="alert">
      <span className="state-icon"><Alert size={26} /></span>
      <h3>Gagal memuat data</h3>
      <p>{message}</p>
      {onRetry && (
        <button className="btn btn-outline btn-sm" onClick={onRetry}>
          <Refresh size={16} /> Coba lagi
        </button>
      )}
    </div>
  )
}

export function EmptyState({ icon, title = 'Belum ada data', description, action }) {
  return (
    <div className="state-box state-empty">
      {icon && <span className="state-icon">{icon}</span>}
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action}
    </div>
  )
}

export function Skeleton({ width, height = 16, radius = 8, style }) {
  return <span className="skeleton" style={{ width, height, borderRadius: radius, ...style }} />
}

export function ProductSkeleton() {
  return (
    <div className="product-card skeleton-card">
      <Skeleton height={190} radius={0} />
      <div className="skeleton-body">
        <Skeleton width="40%" height={12} />
        <Skeleton width="85%" height={18} />
        <Skeleton width="60%" height={12} />
        <Skeleton width="45%" height={20} />
      </div>
    </div>
  )
}

export function TableSkeleton({ rows = 6 }) {
  return (
    <div className="table-skeleton">
      {Array.from({ length: rows }).map((_, i) => (
        <div className="table-skeleton-row" key={i}>
          <Skeleton width={36} height={36} radius={10} />
          <Skeleton width={`${40 + (i % 4) * 10}%`} height={14} />
          <Skeleton width={90} height={24} radius={20} />
        </div>
      ))}
    </div>
  )
}

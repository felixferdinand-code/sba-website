import { STATUS_TONE } from '../lib/format'

export default function StatusBadge({ status, dot = true }) {
  const tone = STATUS_TONE[status] || 'gray'
  return (
    <span className={`status-badge tone-${tone}`}>
      {dot && <span className="status-dot" />}
      {status}
    </span>
  )
}

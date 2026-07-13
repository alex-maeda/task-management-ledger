import type { TaskStats } from '../api/types'

export default function StatsBar({ stats }: { stats?: TaskStats }) {
  const items = [
    { label: 'Open', value: stats?.open },
    { label: 'Due today', value: stats?.dueToday },
    { label: 'Overdue', value: stats?.overdue, alert: (stats?.overdue ?? 0) > 0 },
    { label: 'Done', value: stats?.done },
  ]

  return (
    <dl className="stats-grid">
      {items.map((item) => (
        <div className="stat" key={item.label}>
          <dd className={`stat-value${item.alert ? ' stat-alert' : ''}`}>{item.value ?? '-'}</dd>
          <dt className="stat-label">{item.label}</dt>
        </div>
      ))}
    </dl>
  )
}

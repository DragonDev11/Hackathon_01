export function WeightSumBar({ items, label, onBalance }) {
  const sum = Math.round(items.reduce((acc, it) => acc + (Number(it.weight) || 0), 0) * 100) / 100
  const remaining = Math.round((100 - sum) * 100) / 100
  const isComplete = Math.abs(sum - 100) < 0.05
  return (
    <div className="weight-sum-bar">
      <div>
        <strong>{label}:</strong>{' '}
        <span className={isComplete ? 'text-success' : 'text-warn'}>
          {sum}% / 100%
        </span>{' '}
        <span className="muted-inline">({remaining > 0 ? `${remaining}% remaining` : 'synced'})</span>
      </div>
      {onBalance && (
        <button type="button" className="btn btn-sm" onClick={onBalance}>
          Balance evenly
        </button>
      )}
    </div>
  )
}

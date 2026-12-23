/**
 * Helpers for synced percentage weight sliders capped at 100.00%.
 */

export function round2(value) {
  return Math.round((Number(value) || 0) * 100) / 100
}

export function sumWeights(items = []) {
  return round2(items.reduce((acc, item) => acc + (Number(item.weight) || 0), 0))
}

/**
 * Updates one item's weight inside a group while guaranteeing the group sum never exceeds 100%.
 * If the user drags a slider past the remaining budget, it clamps cleanly to (100 - othersSum).
 */
export function clampSyncedWeights(items = [], targetId, desiredValue) {
  const numeric = Math.max(0, Math.min(100, Number(desiredValue) || 0))
  const othersSum = items.reduce(
    (acc, item) => (item.id === targetId ? acc : acc + (Number(item.weight) || 0)),
    0,
  )
  const maxAllowed = Math.max(0, round2(100 - othersSum))
  const clamped = round2(Math.min(numeric, maxAllowed))
  return items.map((item) =>
    item.id === targetId ? { ...item, weight: clamped } : item,
  )
}

/**
 * Distributes 100.00% evenly across all items, putting any rounding remainder on the first item(s).
 */
export function balanceWeightsEvenly(items = []) {
  const count = items.length
  if (count === 0) return []
  const baseCents = Math.floor(10000 / count)
  let remainder = 10000 - baseCents * count
  return items.map((item) => {
    const extra = remainder > 0 ? 1 : 0
    if (remainder > 0) remainder -= 1
    return { ...item, weight: (baseCents + extra) / 100 }
  })
}

export function clampScore(val, max = 20) {
  const n = Number(val)
  if (Number.isNaN(n)) return 0
  return Math.max(0, Math.min(Math.min(Number(max) || 20, 20), n))
}

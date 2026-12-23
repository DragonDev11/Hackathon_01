export function clampSyncedWeights(items, changedIndex, desiredValue) {
  const numericDesired = Math.max(0, Math.min(100, Number(desiredValue) || 0))
  const otherSum = items.reduce((acc, item, idx) => (idx === changedIndex ? acc : acc + (Number(item.weight) || 0)), 0)
  const maxAllowed = Math.max(0, 100 - otherSum)
  const capped = Math.min(numericDesired, maxAllowed)
  return items.map((item, idx) => (idx === changedIndex ? { ...item, weight: Math.round(capped * 100) / 100 } : item))
}

export function balanceWeightsEvenly(items) {
  if (!items.length) return items
  const base = Math.floor(10000 / items.length) / 100
  let assigned = 0
  return items.map((item, idx) => {
    if (idx === items.length - 1) {
      return { ...item, weight: Math.round((100 - assigned) * 100) / 100 }
    }
    assigned += base
    return { ...item, weight: base }
  })
}

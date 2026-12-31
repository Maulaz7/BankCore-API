export type Point = { x: number; y: number }

/**
 * SVG path through every point. The curve is monotone: it never rises above or dips
 * below the values it joins, so it cannot suggest amounts that did not happen.
 */
export function smoothPath(points: Point[]): string {
  if (points.length === 0) return ''

  const slopes = points.slice(1).map(({ x, y }, i) => (y - points[i].y) / (x - points[i].x))
  const tangents = points.map((_, i) => {
    const before = slopes[i - 1] ?? 0
    const after = slopes[i] ?? 0
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after)
  })

  return points.slice(1).reduce(
    (path, { x, y }, i) => {
      const from = points[i]
      const third = (x - from.x) / 3
      const c1 = `${round(from.x + third)} ${round(from.y + tangents[i] * third)}`
      const c2 = `${round(x - third)} ${round(y - tangents[i + 1] * third)}`
      return `${path} C ${c1}, ${c2}, ${round(x)} ${round(y)}`
    },
    `M ${round(points[0].x)} ${round(points[0].y)}`,
  )
}

/** A round number that fits the value, and whose half is also easy to read. */
export function niceCeiling(value: number): number {
  if (value <= 0) return 1
  const magnitude = 10 ** Math.floor(Math.log10(value))
  return [1, 2, 3, 4, 5, 6, 8, 10].map((step) => step * magnitude).find((step) => step >= value)!
}

function round(value: number): number {
  return Math.round(value * 100) / 100
}

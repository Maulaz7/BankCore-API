import { expect, it } from 'vitest'
import { niceCeiling, smoothPath } from './curve'

it('passes through every point', () => {
  const path = smoothPath([
    { x: 0, y: 10 },
    { x: 30, y: 40 },
    { x: 60, y: 0 },
  ])
  expect(path).toMatch(/^M 0 10 C .*, 30 40 C .*, 60 0$/)
  expect(smoothPath([])).toBe('')
})

it('never leaves the range of the two points it joins', () => {
  const ys = [0, 0, 100, 100, 5, 90, 0]
  const path = smoothPath(ys.map((y, i) => ({ x: i * 30, y })))
  path
    .split(' C ')
    .slice(1)
    .forEach((segment, i) => {
      const controls = segment.split(', ').map((pair) => Number(pair.split(' ')[1]))
      for (const y of controls) {
        expect(y).toBeGreaterThanOrEqual(Math.min(ys[i], ys[i + 1]))
        expect(y).toBeLessThanOrEqual(Math.max(ys[i], ys[i + 1]))
      }
    })
})

it.each([
  [0, 1],
  [7, 8],
  [100, 100],
  [1800, 2000],
  [2300, 3000],
  [95001, 100000],
])('fits %i in a scale up to %i', (value, ceiling) => {
  expect(niceCeiling(value)).toBe(ceiling)
})

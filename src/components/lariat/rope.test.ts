import { describe, expect, it } from 'vite-plus/test'

import { buildFromPoints } from './rope'

const strandCount = (strandD: string): number =>
  strandD.split('M').filter(Boolean).length

describe('buildFromPoints', () => {
  it('draws nothing for fewer than two points', () => {
    expect(buildFromPoints([], 5)).toStrictEqual({ pathD: '', strandD: '' })
    expect(buildFromPoints([{ x: 1, y: 2 }], 5)).toStrictEqual({
      pathD: '',
      strandD: '',
    })
  })

  it('draws the path but no strands for a zero-length segment', () => {
    const { pathD, strandD } = buildFromPoints(
      [
        { x: 3, y: 4 },
        { x: 3, y: 4 },
      ],
      5
    )
    expect(pathD).toBe('M3.0 4.0L3.0 4.0')
    expect(strandD).toBe('')
  })

  it('lays a strand every 3.1px along a straight run', () => {
    const { pathD, strandD } = buildFromPoints(
      [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
      ],
      5
    )
    expect(pathD).toBe('M0.0 0.0L10.0 0.0')
    // At 0, 3.1, 6.2, and 9.3px.
    expect(strandCount(strandD)).toBe(4)
  })

  it('carries strand spacing across segment joins', () => {
    const split = buildFromPoints(
      [
        { x: 0, y: 0 },
        { x: 5, y: 0 },
        { x: 10, y: 0 },
      ],
      5
    )
    expect(strandCount(split.strandD)).toBe(4)
  })
})

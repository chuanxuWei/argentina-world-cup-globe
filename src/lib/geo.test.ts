import { describe, expect, it } from 'vitest'
import { greatCircleInterpolate } from './geo'

describe('greatCircleInterpolate', () => {
  const start = { lat: -32.9442, lng: -60.6505 }
  const end = { lat: 25.7617, lng: -80.1918 }

  it('lands exactly on both endpoints', () => {
    expect(greatCircleInterpolate(start, end, 0)).toEqual({
      ...start,
      altitude: 0.018,
    })
    expect(greatCircleInterpolate(start, end, 1)).toEqual({
      ...end,
      altitude: 0.018,
    })
  })

  it('clamps progress outside the valid range', () => {
    expect(greatCircleInterpolate(start, end, -2)).toMatchObject(start)
    expect(greatCircleInterpolate(start, end, 3)).toMatchObject(end)
  })

  it('takes the short path across the international date line', () => {
    const midpoint = greatCircleInterpolate(
      { lat: 10, lng: 179 },
      { lat: 10, lng: -179 },
      0.5,
    )

    expect(Math.abs(midpoint.lng)).toBeGreaterThan(179)
    expect(midpoint.lat).toBeCloseTo(10, 1)
    expect(midpoint.altitude).toBeGreaterThan(0.018)
  })
})

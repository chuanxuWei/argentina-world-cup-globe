import { describe, expect, it } from 'vitest'
import { DATA_CHECKED_AT, players } from './squad'

const isValidUrl = (value: string) => {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

describe('Argentina squad data', () => {
  it('contains exactly the current 26-player squad with Senesi replacing Balerdi', () => {
    expect(players).toHaveLength(26)
    expect(players.some((player) => player.id === 'marcos-senesi')).toBe(true)
    expect(
      players.some((player) =>
        `${player.id} ${player.name}`.toLowerCase().includes('balerdi'),
      ),
    ).toBe(false)
    expect(DATA_CHECKED_AT).toBe('2026-07-15')
  })

  it('uses unique squad numbers and stable identifiers', () => {
    const numbers = players.map((player) => player.number)
    const ids = players.map((player) => player.id)

    expect(new Set(numbers)).toHaveLength(players.length)
    expect(new Set(ids)).toHaveLength(players.length)
    expect([...numbers].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 26 }, (_, index) => index + 1),
    )
  })

  it('provides legal birthplace and club coordinates plus complete sources', () => {
    players.forEach((player) => {
      for (const place of [player.birthplace, player.club.place]) {
        expect(place.city, `${player.name} city`).not.toBe('')
        expect(place.country, `${player.name} country`).not.toBe('')
        expect(place.lat, `${player.name} latitude`).toBeGreaterThanOrEqual(-90)
        expect(place.lat, `${player.name} latitude`).toBeLessThanOrEqual(90)
        expect(place.lng, `${player.name} longitude`).toBeGreaterThanOrEqual(-180)
        expect(place.lng, `${player.name} longitude`).toBeLessThanOrEqual(180)
      }

      expect(player.sources.length, `${player.name} sources`).toBeGreaterThan(0)
      expect(
        player.sources.every(isValidUrl),
        `${player.name} player source URLs`,
      ).toBe(true)
      expect(isValidUrl(player.club.sourceUrl), `${player.name} club URL`).toBe(
        true,
      )
      expect(player.portrait?.src, `${player.name} local portrait`).toBe(
        `/portraits/${player.id}.png`,
      )
      expect(player.portrait?.credit, `${player.name} portrait credit`).toBe(
        '© FIFA',
      )
      expect(
        isValidUrl(player.portrait?.sourceUrl ?? ''),
        `${player.name} portrait source`,
      ).toBe(true)
      expect(
        isValidUrl(player.portrait?.assetUrl ?? ''),
        `${player.name} portrait asset URL`,
      ).toBe(true)
    })
  })
})

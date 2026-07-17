import { describe, expect, it } from 'vitest'
import { players } from '../data/squad'
import { buildLocationBuckets } from './locations'

const sorted = (values: string[]) => [...values].sort()

describe('buildLocationBuckets', () => {
  it.each([
    ['birth', 'birth'],
    ['club', 'club'],
  ] as const)('keeps every player in the %s layer', (mode, kind) => {
    const buckets = buildLocationBuckets(players, mode)
    const referencedPlayers = buckets.flatMap((bucket) => bucket.playerIds)

    expect(buckets.every((bucket) => bucket.kind === kind)).toBe(true)
    expect(referencedPlayers).toHaveLength(players.length)
    expect(sorted(referencedPlayers)).toEqual(
      sorted(players.map((player) => player.id)),
    )
    buckets.forEach((bucket) => {
      expect(bucket.count).toBe(bucket.playerIds.length)
      expect(new Set(bucket.playerIds)).toHaveLength(bucket.playerIds.length)
    })
  })

  it('retains all 52 player-place references in the combined layer', () => {
    const buckets = buildLocationBuckets(players, 'all')
    const references = buckets.flatMap((bucket) => bucket.playerIds)

    expect(references).toHaveLength(players.length * 2)
    expect(
      buckets
        .filter((bucket) => bucket.kind === 'birth')
        .reduce((sum, bucket) => sum + bucket.count, 0),
    ).toBe(players.length)
    expect(
      buckets
        .filter((bucket) => bucket.kind === 'club')
        .reduce((sum, bucket) => sum + bucket.count, 0),
    ).toBe(players.length)
  })

  it('aggregates same-city clubs without dropping their players', () => {
    const londonPlayers = players
      .filter((player) => player.club.place.city === 'London')
      .map((player) => player.id)
    const londonBucket = buildLocationBuckets(players, 'club').find(
      (bucket) => bucket.city === 'London',
    )

    expect(londonPlayers.length).toBeGreaterThan(1)
    expect(londonBucket).toBeDefined()
    expect(londonBucket?.count).toBe(londonPlayers.length)
    expect(sorted(londonBucket?.playerIds ?? [])).toEqual(sorted(londonPlayers))
  })
})

import type { LayerMode, LocationBucket, PlayerRecord } from '../types'

const locationKey = (
  kind: LocationBucket['kind'],
  city: string,
  country: string,
) => `${kind}:${city.toLocaleLowerCase()}:${country.toLocaleLowerCase()}`

export function buildLocationBuckets(
  squad: PlayerRecord[],
  mode: LayerMode = 'all',
): LocationBucket[] {
  const buckets = new Map<string, LocationBucket>()

  const add = (
    player: PlayerRecord,
    kind: LocationBucket['kind'],
    city: string,
    country: string,
    lat: number,
    lng: number,
  ) => {
    const key = locationKey(kind, city, country)
    const existing = buckets.get(key)

    if (existing) {
      existing.playerIds.push(player.id)
      existing.count = existing.playerIds.length
      return
    }

    buckets.set(key, {
      id: key,
      kind,
      city,
      country,
      lat,
      lng,
      playerIds: [player.id],
      count: 1,
    })
  }

  squad.forEach((player) => {
    if (mode !== 'club') {
      add(
        player,
        'birth',
        player.birthplace.city,
        player.birthplace.country,
        player.birthplace.lat,
        player.birthplace.lng,
      )
    }
    if (mode !== 'birth') {
      add(
        player,
        'club',
        player.club.place.city,
        player.club.place.country,
        player.club.place.lat,
        player.club.place.lng,
      )
    }
  })

  return [...buckets.values()]
}

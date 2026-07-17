export type Position = 'goalkeeper' | 'defender' | 'midfielder' | 'forward'
export type LayerMode = 'all' | 'birth' | 'club'
export type AppPhase = 'intro' | 'overview' | 'player-route'

export interface GeoPlace {
  city: string
  region?: string
  country: string
  lat: number
  lng: number
}

export interface ClubLocation {
  name: string
  place: GeoPlace
  sourceUrl: string
}

export interface LicensedAsset {
  src: string
  alt: string
  credit: string
  license: string
  sourceUrl: string
  assetUrl?: string
}

export interface PlayerRecord {
  id: string
  number: number
  name: string
  position: Position
  birthDate: string
  birthplace: GeoPlace
  club: ClubLocation
  portrait?: LicensedAsset
  sources: string[]
}

export interface RoutePoint {
  lat: number
  lng: number
  altitude: number
}

export interface LocationBucket {
  id: string
  kind: 'birth' | 'club'
  city: string
  country: string
  lat: number
  lng: number
  playerIds: string[]
  count: number
}

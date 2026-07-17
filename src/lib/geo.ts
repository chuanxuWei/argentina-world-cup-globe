import type { GeoPlace, RoutePoint } from '../types'

const toRadians = (degrees: number) => (degrees * Math.PI) / 180
const toDegrees = (radians: number) => (radians * 180) / Math.PI

const normalizeLongitude = (longitude: number) =>
  ((longitude + 540) % 360) - 180

export function greatCircleInterpolate(
  start: Pick<GeoPlace, 'lat' | 'lng'>,
  end: Pick<GeoPlace, 'lat' | 'lng'>,
  rawProgress: number,
  maxAltitude = 0.28,
): RoutePoint {
  const progress = Math.min(1, Math.max(0, rawProgress))

  if (progress === 0) return { ...start, altitude: 0.018 }
  if (progress === 1) return { ...end, altitude: 0.018 }

  const startLat = toRadians(start.lat)
  const startLng = toRadians(start.lng)
  const endLat = toRadians(end.lat)
  const endLng = toRadians(end.lng)

  const startVector = [
    Math.cos(startLat) * Math.cos(startLng),
    Math.cos(startLat) * Math.sin(startLng),
    Math.sin(startLat),
  ]
  const endVector = [
    Math.cos(endLat) * Math.cos(endLng),
    Math.cos(endLat) * Math.sin(endLng),
    Math.sin(endLat),
  ]

  const dot = Math.min(
    1,
    Math.max(
      -1,
      startVector.reduce(
        (sum, value, index) => sum + value * endVector[index],
        0,
      ),
    ),
  )
  const omega = Math.acos(dot)
  const sinOmega = Math.sin(omega)

  const weights =
    Math.abs(sinOmega) < 1e-6
      ? [1 - progress, progress]
      : [
          Math.sin((1 - progress) * omega) / sinOmega,
          Math.sin(progress * omega) / sinOmega,
        ]

  const vector = startVector.map(
    (value, index) => value * weights[0] + endVector[index] * weights[1],
  )
  const magnitude = Math.hypot(...vector)
  const [x, y, z] = vector.map((value) => value / magnitude)

  return {
    lat: toDegrees(Math.atan2(z, Math.hypot(x, y))),
    lng: normalizeLongitude(toDegrees(Math.atan2(y, x))),
    altitude: 0.018 + Math.sin(Math.PI * progress) * maxAltitude,
  }
}

export function formatDistance(start: GeoPlace, end: GeoPlace): string {
  const earthRadius = 6371
  const latDelta = toRadians(end.lat - start.lat)
  const lngDelta = toRadians(end.lng - start.lng)
  const startLat = toRadians(start.lat)
  const endLat = toRadians(end.lat)
  const a =
    Math.sin(latDelta / 2) ** 2 +
    Math.cos(startLat) * Math.cos(endLat) * Math.sin(lngDelta / 2) ** 2
  const distance = 2 * earthRadius * Math.asin(Math.sqrt(a))

  return new Intl.NumberFormat('zh-CN', {
    maximumFractionDigits: 0,
  }).format(distance)
}

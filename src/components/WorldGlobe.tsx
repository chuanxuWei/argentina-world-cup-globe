import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import Globe, { type GlobeMethods } from 'react-globe.gl'
import { feature } from 'topojson-client'
import type { Feature, FeatureCollection, Geometry } from 'geojson'
import type {
  GeometryCollection,
  Topology,
} from 'topojson-specification'
import atlasJson from 'world-atlas/countries-110m.json'
import {
  AmbientLight,
  DirectionalLight,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshPhongMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
} from 'three'
import { greatCircleInterpolate } from '../lib/geo'
import type { LocationBucket, PlayerRecord } from '../types'

type CountryProperties = { name: string }
type CountryFeature = Feature<Geometry, CountryProperties>

interface RouteDatum {
  startLat: number
  startLng: number
  endLat: number
  endLng: number
}

interface GlobeLabel {
  lat: number
  lng: number
  text: string
  color: string
}

const ROUTE_ALTITUDE = 0.19

export interface GlobeHandle {
  zoomIn: () => void
  zoomOut: () => void
  reset: () => void
}

interface WorldGlobeProps {
  selectedPlayer: PlayerRecord
  routeProgress: number
  resettingReplay: boolean
  locations: LocationBucket[]
  reducedMotion: boolean
  active: boolean
  interactive: boolean
  onLocationSelect: (location: LocationBucket) => void
}

const topology = atlasJson as unknown as Topology
const countryCollection = feature<CountryProperties>(
  topology,
  topology.objects.countries as GeometryCollection<CountryProperties>,
) as FeatureCollection<Geometry, CountryProperties>
const countries = countryCollection.features

function useElementSize() {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 900, height: 720 })

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return

    const update = () => {
      const bounds = element.getBoundingClientRect()
      setSize({
        width: Math.max(320, Math.round(bounds.width)),
        height: Math.max(240, Math.round(bounds.height)),
      })
    }

    update()
    if (typeof ResizeObserver === 'undefined') return

    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return { ref, size }
}

function createFootball() {
  const group = new Group()
  const shell = new Mesh(
    new IcosahedronGeometry(2.35, 2),
    new MeshStandardMaterial({
      color: '#f4efe3',
      roughness: 0.72,
      metalness: 0.03,
      flatShading: true,
    }),
  )
  const seams = new Mesh(
    new IcosahedronGeometry(2.39, 1),
    new MeshStandardMaterial({
      color: '#07111d',
      wireframe: true,
      transparent: true,
      opacity: 0.76,
    }),
  )
  group.add(shell, seams)
  group.rotation.set(0.45, 0.2, -0.3)
  return group
}

function createClubMarker(raw: object) {
  const location = raw as LocationBucket
  const marker = new Mesh(
    new OctahedronGeometry(1.25 + Math.min(location.count, 6) * 0.12, 0),
    new MeshStandardMaterial({
      color: '#f6b40e',
      emissive: '#8a4e00',
      emissiveIntensity: 0.65,
      roughness: 0.35,
      metalness: 0.2,
    }),
  )
  marker.rotation.set(Math.PI / 4, 0, Math.PI / 4)
  return marker
}

const WorldGlobe = forwardRef<GlobeHandle, WorldGlobeProps>(
  function WorldGlobe(
    {
      selectedPlayer,
      routeProgress,
      resettingReplay,
      locations,
      reducedMotion,
      active,
      interactive,
      onLocationSelect,
    },
    forwardedRef,
  ) {
    const globeRef = useRef<GlobeMethods | undefined>(undefined)
    const { ref: containerRef, size } = useElementSize()
    const [ready, setReady] = useState(false)
    const initializedRef = useRef(false)
    const footballRef = useRef<Group | null>(null)
    const cameraPlayerRef = useRef('')
    const ballData = useMemo(() => [{ kind: 'ball' as const }], [])

    const birthLocations = useMemo(
      () => locations.filter((location) => location.kind === 'birth'),
      [locations],
    )
    const clubLocations = useMemo(
      () => locations.filter((location) => location.kind === 'club'),
      [locations],
    )

    const routePosition = useMemo(
      () =>
        greatCircleInterpolate(
          selectedPlayer.birthplace,
          selectedPlayer.club.place,
          routeProgress,
          ROUTE_ALTITUDE - 0.018,
        ),
      [routeProgress, selectedPlayer],
    )

    const route = useMemo<RouteDatum[]>(
      () => [
        {
          startLat: selectedPlayer.birthplace.lat,
          startLng: selectedPlayer.birthplace.lng,
          endLat: selectedPlayer.club.place.lat,
          endLng: selectedPlayer.club.place.lng,
        },
      ],
      [selectedPlayer],
    )

    const routePositionRef = useRef(routePosition)

    useEffect(() => {
      routePositionRef.current = routePosition
    }, [routePosition])

    const labels = useMemo<GlobeLabel[]>(
      () => [
        {
          lat: selectedPlayer.birthplace.lat,
          lng: selectedPlayer.birthplace.lng,
          text: selectedPlayer.birthplace.city,
          color: '#a9d9ff',
        },
        {
          lat: selectedPlayer.club.place.lat,
          lng: selectedPlayer.club.place.lng,
          text: selectedPlayer.club.place.city,
          color: '#ffd364',
        },
      ],
      [selectedPlayer],
    )

    const rings = useMemo(
      () =>
        reducedMotion
          ? []
          : labels.map((label, index) => ({
              ...label,
              color: index === 0 ? '#75aadb' : '#f6b40e',
            })),
      [labels, reducedMotion],
    )

    const globeMaterial = useMemo(
      () =>
        new MeshPhongMaterial({
          color: '#04192a',
          emissive: '#010913',
          emissiveIntensity: 0.72,
          shininess: 7,
          specular: '#376a89',
        }),
      [],
    )

    useEffect(() => () => globeMaterial.dispose(), [globeMaterial])

    useEffect(
      () => () => {
        footballRef.current?.traverse((child) => {
          if (!(child instanceof Mesh)) return
          child.geometry.dispose()
          if (Array.isArray(child.material)) {
            child.material.forEach((material) => material.dispose())
          } else {
            child.material.dispose()
          }
        })
        footballRef.current = null
      },
      [],
    )

    const handleReady = useCallback(() => {
      const globe = globeRef.current
      if (!globe || initializedRef.current) return
      initializedRef.current = true

      const radius = globe.getGlobeRadius()
      const controls = globe.controls()
      controls.enablePan = false
      controls.enableRotate = true
      controls.enableZoom = true
      controls.minDistance = radius * 1.3
      controls.maxDistance = radius * 4.7
      controls.rotateSpeed = 0.58
      controls.zoomSpeed = 0.72

      const renderer = globe.renderer()
      const mobile = window.matchMedia('(max-width: 760px)').matches
      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2),
      )
      renderer.setClearColor(0x000000, 0)

      const keyLight = new DirectionalLight('#cbe8ff', 1.45)
      keyLight.position.set(-90, 65, 110)
      globe.lights([new AmbientLight('#6a8ca5', 1.25), keyLight])
      globe.pointOfView({ lat: -34, lng: -64, altitude: 1.72 }, 0)
      setReady(true)
    }, [])

    useEffect(() => {
      const frame = requestAnimationFrame(() => handleReady())
      return () => cancelAnimationFrame(frame)
    }, [handleReady])

    useEffect(() => {
      if (!ready || !active) return

      const playerChanged = cameraPlayerRef.current !== selectedPlayer.id
      cameraPlayerRef.current = selectedPlayer.id

      if (routeProgress <= 0.005) {
        globeRef.current?.pointOfView(
          {
            lat: selectedPlayer.birthplace.lat,
            lng: selectedPlayer.birthplace.lng,
            altitude: 1.08,
          },
          reducedMotion
            ? 0
            : resettingReplay
              ? 680
              : playerChanged
                ? 850
                : 0,
        )
        return
      }

      globeRef.current?.pointOfView(
        {
          lat: routePosition.lat,
          lng: routePosition.lng,
          altitude: 1.22 + Math.sin(Math.PI * routeProgress) * 0.48,
        },
        0,
      )
    }, [
      active,
      ready,
      reducedMotion,
      resettingReplay,
      routePosition,
      routeProgress,
      selectedPlayer,
    ])

    useEffect(() => {
      const globe = globeRef.current
      const football = footballRef.current
      if (!active || !globe || !football || !ready) return
      const point = globe.getCoords(
        routePosition.lat,
        routePosition.lng,
        routePosition.altitude,
      )
      football.position.set(point.x, point.y, point.z)
      football.rotation.y = routePosition.lng * 0.035
      football.rotation.x = routePosition.lat * 0.025
    }, [active, ready, routePosition])

    useEffect(() => {
      if (footballRef.current) {
        footballRef.current.visible = !resettingReplay
      }
    }, [ready, resettingReplay])

    useEffect(() => {
      const syncVisibility = () => {
        const globe = globeRef.current
        if (!globe) return
        if (document.hidden) globe.pauseAnimation()
        else globe.resumeAnimation()
      }

      document.addEventListener('visibilitychange', syncVisibility)
      return () => document.removeEventListener('visibilitychange', syncVisibility)
    }, [])

    useImperativeHandle(
      forwardedRef,
      () => ({
        zoomIn() {
          const globe = globeRef.current
          if (!globe) return
          const current = globe.pointOfView()
          globe.pointOfView(
            { altitude: Math.max(0.55, current.altitude * 0.76) },
            reducedMotion ? 0 : 260,
          )
        },
        zoomOut() {
          const globe = globeRef.current
          if (!globe) return
          const current = globe.pointOfView()
          globe.pointOfView(
            { altitude: Math.min(3.2, current.altitude * 1.3) },
            reducedMotion ? 0 : 260,
          )
        },
        reset() {
          globeRef.current?.pointOfView(
            { lat: -34, lng: -64, altitude: 1.72 },
            reducedMotion ? 0 : 550,
          )
        },
      }),
      [reducedMotion],
    )

    const makeFootball = useCallback(() => {
      const football = createFootball()
      footballRef.current = football
      const globe = globeRef.current
      const position = routePositionRef.current
      if (globe) {
        const point = globe.getCoords(
          position.lat,
          position.lng,
          position.altitude,
        )
        football.position.set(point.x, point.y, point.z)
      }
      return football
    }, [])

    return (
      <div
        ref={containerRef}
        className="globe-stage"
        role="img"
        aria-label={`可旋转和缩放的三维地球。当前路线：${selectedPlayer.birthplace.city} 到 ${selectedPlayer.club.place.city}`}
      >
        <Globe
          ref={globeRef}
          width={size.width}
          height={size.height}
          backgroundColor="rgba(0,0,0,0)"
          animateIn={!reducedMotion}
          waitForGlobeReady
          showGlobe
          globeMaterial={globeMaterial}
          showGraticules
          showAtmosphere
          atmosphereColor="#75aadb"
          atmosphereAltitude={0.17}
          polygonsData={countries}
          polygonGeoJsonGeometry="geometry"
          polygonCapColor={(raw) =>
            (raw as CountryFeature).properties?.name === 'Argentina'
              ? 'rgba(246, 180, 14, 0.42)'
              : 'rgba(117, 170, 219, 0.045)'
          }
          polygonSideColor={() => 'rgba(3, 16, 30, 0.16)'}
          polygonStrokeColor={(raw) =>
            (raw as CountryFeature).properties?.name === 'Argentina'
              ? '#f6b40e'
              : 'rgba(117, 170, 219, 0.34)'
          }
          polygonAltitude={(raw) =>
            (raw as CountryFeature).properties?.name === 'Argentina'
              ? 0.012
              : 0.004
          }
          polygonsTransitionDuration={0}
          pointsData={birthLocations}
          pointLat="lat"
          pointLng="lng"
          pointColor={() => '#75aadb'}
          pointAltitude={0.012}
          pointRadius={(raw) =>
            0.46 + Math.min((raw as LocationBucket).count, 5) * 0.09
          }
          pointResolution={10}
          pointsTransitionDuration={reducedMotion ? 0 : 180}
          pointLabel={(raw) => {
            const location = raw as LocationBucket
            return `${location.city} · 出生地${
              location.count > 1 ? ` · ${location.count} 人` : ''
            }`
          }}
          onPointClick={(raw) => onLocationSelect(raw as LocationBucket)}
          objectsData={clubLocations}
          objectLat="lat"
          objectLng="lng"
          objectAltitude={0.022}
          objectThreeObject={createClubMarker}
          objectLabel={(raw) => {
            const location = raw as LocationBucket
            return `${location.city} · 俱乐部${
              location.count > 1 ? ` · ${location.count} 人` : ''
            }`
          }}
          onObjectClick={(raw) => onLocationSelect(raw as LocationBucket)}
          arcsData={active ? route : []}
          arcStartLat="startLat"
          arcStartLng="startLng"
          arcEndLat="endLat"
          arcEndLng="endLng"
          arcColor={() => ['rgba(117,170,219,.58)', '#f6b40e']}
          arcAltitude={ROUTE_ALTITUDE}
          arcStroke={0.42}
          arcDashLength={reducedMotion ? 1 : 0.28}
          arcDashGap={reducedMotion ? 0 : 0.12}
          arcDashAnimateTime={reducedMotion ? 0 : 2600}
          arcsTransitionDuration={0}
          ringsData={active ? rings : []}
          ringLat="lat"
          ringLng="lng"
          ringColor="color"
          ringMaxRadius={3.6}
          ringPropagationSpeed={1.4}
          ringRepeatPeriod={980}
          labelsData={active ? labels : []}
          labelLat="lat"
          labelLng="lng"
          labelText="text"
          labelColor="color"
          labelAltitude={0.026}
          labelSize={1.15}
          labelDotRadius={0.22}
          labelIncludeDot
          labelsTransitionDuration={reducedMotion ? 0 : 200}
          customLayerData={active ? ballData : []}
          customThreeObject={makeFootball}
          customLayerLabel={() => `${selectedPlayer.name} 的最长一脚传球`}
          enablePointerInteraction={interactive}
          pointerEventsFilter={(_object, data) => {
            if (!data || typeof data !== 'object') return false
            return 'kind' in data && data.kind !== 'ball'
          }}
          onGlobeReady={handleReady}
        />
        {!ready && (
          <div className="globe-loader" role="status">
            <span /> 正在展开世界
          </div>
        )}
      </div>
    )
  },
)

export default WorldGlobe

import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import PlayerCard from './components/PlayerCard'
import RosterDialog from './components/RosterDialog'
import SquadBench, {
  type PositionFilter,
} from './components/SquadBench'
import type { GlobeHandle } from './components/WorldGlobe'
import {
  AFA_SQUAD_URL,
  DATA_CHECKED_AT,
  FIFA_SQUAD_PDF_URL,
  FIFA_SQUAD_URL,
  MESSI,
  players,
} from './data/squad'
import {
  FIFA_PORTRAIT_API_URL,
  FIFA_TERMS_URL,
} from './data/portraits'
import { buildLocationBuckets } from './lib/locations'
import { supportsWebGL } from './lib/webgl'
import type {
  AppPhase,
  LayerMode,
  LocationBucket,
  PlayerRecord,
} from './types'

const WorldGlobe = lazy(() => import('./components/WorldGlobe'))

const REPLAY_FADE_OUT_MS = 180
const REPLAY_RETURN_MS = 680

function useReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof window === 'undefined'
      ? false
      : window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  return reduced
}

function App() {
  const globeRef = useRef<GlobeHandle>(null)
  const sourcesCloseRef = useRef<HTMLButtonElement>(null)
  // Keep the RAF cursor authoritative; rendered state can lag by one frame.
  const progressRef = useRef(0)
  const [phase, setPhase] = useState<AppPhase>('intro')
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerRecord>(MESSI)
  const [routeProgress, setRouteProgress] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [resettingReplay, setResettingReplay] = useState(false)
  const [layerMode, setLayerMode] = useState<LayerMode>('all')
  const [positionFilter, setPositionFilter] =
    useState<PositionFilter>('all')
  const [activeBucket, setActiveBucket] =
    useState<LocationBucket | null>(null)
  const [showRoster, setShowRoster] = useState(false)
  const [showSources, setShowSources] = useState(false)
  const [webglAvailable] = useState(supportsWebGL)
  const reducedMotion = useReducedMotion()

  const locations = useMemo(
    () => buildLocationBuckets(players, layerMode),
    [layerMode],
  )

  useEffect(() => {
    if (!playing || reducedMotion) return

    let animationFrame = 0
    let previous = performance.now()
    const resetClock = () => {
      previous = performance.now()
    }
    const tick = (now: number) => {
      const next = Math.min(
        1,
        progressRef.current + (now - previous) / 4400,
      )
      previous = now
      progressRef.current = next
      setRouteProgress(next)

      if (next >= 1) {
        setPlaying(false)
        return
      }
      animationFrame = requestAnimationFrame(tick)
    }

    document.addEventListener('visibilitychange', resetClock)
    animationFrame = requestAnimationFrame(tick)
    return () => {
      document.removeEventListener('visibilitychange', resetClock)
      cancelAnimationFrame(animationFrame)
    }
  }, [playing, reducedMotion])

  useEffect(() => {
    if (!resettingReplay) return

    const resetProgressTimer = window.setTimeout(() => {
      progressRef.current = 0
      setRouteProgress(0)
    }, REPLAY_FADE_OUT_MS)
    const resumePlaybackTimer = window.setTimeout(() => {
      setResettingReplay(false)
      setPlaying(true)
    }, REPLAY_FADE_OUT_MS + REPLAY_RETURN_MS)

    return () => {
      window.clearTimeout(resetProgressTimer)
      window.clearTimeout(resumePlaybackTimer)
    }
  }, [resettingReplay])

  useEffect(() => {
    if (!showSources) return

    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowSources(false)
    }

    sourcesCloseRef.current?.focus()
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      window.removeEventListener('keydown', closeOnEscape)
      previousFocus?.focus()
    }
  }, [showSources])

  const selectPlayer = useCallback((player: PlayerRecord) => {
    setSelectedPlayer(player)
    setRouteProgress(0)
    progressRef.current = 0
    setPlaying(false)
    setResettingReplay(false)
    setActiveBucket(null)
    setShowRoster(false)
    setPositionFilter('all')
    setPhase('player-route')
  }, [])

  const selectLocation = useCallback((location: LocationBucket) => {
    if (location.count === 1) {
      const player = players.find(
        (candidate) => candidate.id === location.playerIds[0],
      )
      if (player) selectPlayer(player)
      return
    }
    setActiveBucket(location)
  }, [selectPlayer])

  const handleProgress = (value: number) => {
    setPlaying(false)
    setResettingReplay(false)
    progressRef.current = value
    setRouteProgress(value)
  }

  const startExperience = () => {
    setSelectedPlayer(MESSI)
    setRouteProgress(0)
    progressRef.current = 0
    setPlaying(false)
    setResettingReplay(false)
    setActiveBucket(null)
    setPhase('player-route')
  }

  const showOverview = () => {
    setPlaying(false)
    setResettingReplay(false)
    setActiveBucket(null)
    setPhase('overview')
  }

  const visiblePlaying = playing && !reducedMotion
  const replayReady = routeProgress >= 1 && !visiblePlaying
  const playButtonLabel = resettingReplay
    ? '正在回到开球点'
    : replayReady
      ? '重新播放长传'
      : visiblePlaying
        ? '暂停长传'
        : '播放长传'

  return (
    <main className={`app-shell phase-${phase}`}>
      <div className="paper-grain" aria-hidden="true" />
      <div className="sky-glow" aria-hidden="true" />

      <header className="site-header">
        <button
          type="button"
          className="brand-lockup"
          onClick={showOverview}
          aria-label="进入全队地球视角"
        >
          <span className="brand-sun">☼</span>
          <span>
            <strong>EL PASE MÁS LARGO</strong>
            <small>ARGENTINA · 2026</small>
          </span>
          <i aria-label="三届世界杯冠军">★★★</i>
        </button>

        <nav className="header-actions" aria-label="站点工具">
          {phase !== 'intro' && (
            <button type="button" onClick={showOverview}>
              全队视角
            </button>
          )}
          <button type="button" onClick={() => setShowRoster(true)}>
            26 人名单
          </button>
          <button type="button" onClick={() => setShowSources(true)}>
            资料来源
          </button>
        </nav>
      </header>

      <section className="world-canvas" aria-label="阿根廷球员世界地图">
        {webglAvailable ? (
          <Suspense
            fallback={
              <div className="globe-loader globe-loader--page" role="status">
                <span /> 正在装配 3D 地球
              </div>
            }
          >
            <WorldGlobe
              ref={globeRef}
              selectedPlayer={selectedPlayer}
              routeProgress={routeProgress}
              resettingReplay={resettingReplay}
              locations={locations}
              reducedMotion={reducedMotion}
              active={phase === 'player-route'}
              interactive={phase !== 'intro'}
              onLocationSelect={selectLocation}
            />
          </Suspense>
        ) : (
          <section className="webgl-fallback" aria-labelledby="fallback-title">
            <span>2D / DATA MODE</span>
            <h2 id="fallback-title">这台设备没有启用 WebGL</h2>
            <p>
              地点资料仍然完整可用。打开“26 人名单”即可浏览每名球员的出生地与俱乐部城市。
            </p>
            <button type="button" onClick={() => setShowRoster(true)}>
              浏览完整名单
            </button>
          </section>
        )}

        <div className="map-caption" aria-hidden="true">
          <span>34°36′S</span>
          <i />
          <span>58°22′W</span>
        </div>

        {phase !== 'intro' && (
          <div className="map-tools">
            <div className="layer-switch" aria-label="地图地点图层">
              {(
                [
                  ['all', '全部'],
                  ['birth', '出生地'],
                  ['club', '俱乐部'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={layerMode === value ? 'is-active' : ''}
                  aria-pressed={layerMode === value}
                  onClick={() => {
                    setLayerMode(value)
                    setActiveBucket(null)
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="map-legend">
              <span><i className="legend-origin" /> 出生地</span>
              <span><i className="legend-club" /> 俱乐部城市</span>
            </div>
          </div>
        )}

        {phase !== 'intro' && webglAvailable && (
          <div className="zoom-controls" aria-label="地球缩放控制">
            <button
              type="button"
              aria-label="放大地球"
              onClick={() => globeRef.current?.zoomIn()}
            >
              ＋
            </button>
            <button
              type="button"
              aria-label="缩小地球"
              onClick={() => globeRef.current?.zoomOut()}
            >
              −
            </button>
            <button
              type="button"
              className="reset-globe"
              onClick={() => globeRef.current?.reset()}
            >
              回到阿根廷
            </button>
          </div>
        )}

        {phase === 'intro' && (
          <section className="intro-panel">
            <p className="intro-overline">CAMPEONES DEL MUNDO · 2026</p>
            <h1>
              26 段出发，
              <span>汇成一件球衣。</span>
            </h1>
            <p className="intro-copy">
              从 Rosario 到 Miami，从 Córdoba 到 Madrid。
              <br />
              拖动一颗足球，看见阿根廷队员走向世界的距离。
            </p>
            <button
              type="button"
              className="kickoff-button"
              onClick={startExperience}
            >
              <span>开球</span>
              <i aria-hidden="true">→</i>
            </button>
            <small>拖动旋转 · 滚轮或双指缩放</small>
          </section>
        )}

        {phase === 'overview' && (
          <section className="overview-note">
            <span>VISTA DEL EQUIPO</span>
            <h1>一支国家队，连接两张世界地图。</h1>
            <p>点击任意地点，或从下方选择球员，开始一脚跨越大陆的长传。</p>
            <button type="button" onClick={() => selectPlayer(MESSI)}>
              从 Messi 开始 →
            </button>
          </section>
        )}

        {phase === 'player-route' && (
          <>
            <aside className="player-panel">
              <PlayerCard
                player={selectedPlayer}
                routeProgress={routeProgress}
              />
            </aside>

            <section className="pass-console" aria-label="最长一脚传球控制">
              <div className="pass-console__heading">
                <span>THE LONG PASS · 长传回放</span>
                <small aria-live="polite">
                  {resettingReplay
                    ? `回到开球点 · ${selectedPlayer.birthplace.city}`
                    : '拖动足球，相机会沿弧线跟随'}
                </small>
              </div>
              <div className="pass-track-row">
                <button
                  type="button"
                  className="play-button"
                  aria-label={playButtonLabel}
                  disabled={resettingReplay}
                  onClick={() => {
                    if (reducedMotion) {
                      handleProgress(replayReady ? 0 : 1)
                      return
                    }
                    if (replayReady) {
                      setPlaying(false)
                      setResettingReplay(true)
                      return
                    }
                    setPlaying((current) => !current)
                  }}
                >
                  {resettingReplay
                    ? '↶'
                    : replayReady
                      ? '↻'
                      : visiblePlaying
                        ? 'Ⅱ'
                        : '▶'}
                </button>
                <div
                  className={`pass-slider${resettingReplay ? ' is-resetting' : ''}`}
                  style={{ '--route-progress': routeProgress } as React.CSSProperties}
                >
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={Math.round(routeProgress * 100)}
                    disabled={resettingReplay}
                    onChange={(event) =>
                      handleProgress(Number(event.target.value) / 100)
                    }
                    aria-label="长传回放进度"
                    aria-valuetext={`${Math.round(routeProgress * 100)}%，从 ${selectedPlayer.birthplace.city} 前往 ${selectedPlayer.club.place.city}`}
                  />
                  <div className="pass-line" aria-hidden="true">
                    <i />
                  </div>
                  <div className="slider-football" aria-hidden="true">✦</div>
                </div>
              </div>
              <div className="pass-ends">
                <span>
                  <small>ORIGEN</small>
                  {selectedPlayer.birthplace.city}
                </span>
                <span>
                  <small>AHORA</small>
                  {selectedPlayer.club.place.city}
                </span>
              </div>
            </section>
          </>
        )}

        {activeBucket && (
          <section className="location-stack" aria-live="polite">
            <button
              type="button"
              className="location-stack__close"
              aria-label="关闭地点球员列表"
              onClick={() => setActiveBucket(null)}
            >
              ×
            </button>
            <span>
              {activeBucket.kind === 'birth' ? '出生地' : '俱乐部城市'} ·{' '}
              {activeBucket.count} 人
            </span>
            <h2>{activeBucket.city}</h2>
            <div>
              {activeBucket.playerIds.map((id) => {
                const player = players.find((candidate) => candidate.id === id)
                if (!player) return null
                return (
                  <button
                    type="button"
                    key={id}
                    onClick={() => selectPlayer(player)}
                  >
                    <span className="location-player-icon" aria-hidden="true">
                      {player.portrait && (
                        <img
                          src={player.portrait.src}
                          alt=""
                          width="32"
                          height="36"
                          loading="lazy"
                          decoding="async"
                        />
                      )}
                      <b>{player.number}</b>
                    </span>
                    <span>{player.name}</span>
                  </button>
                )
              })}
            </div>
          </section>
        )}
      </section>

      {phase !== 'intro' && (
        <SquadBench
          players={players}
          selectedId={selectedPlayer.id}
          filter={positionFilter}
          onFilterChange={setPositionFilter}
          onSelect={selectPlayer}
        />
      )}

      <footer className="site-footer">
        <span>非官方球迷数据作品 · 数据核对 {DATA_CHECKED_AT}</span>
        <span>SCROLL TO ZOOM · DRAG TO ORBIT</span>
      </footer>

      {showRoster && (
        <RosterDialog
          players={players}
          onClose={() => setShowRoster(false)}
          onSelect={selectPlayer}
        />
      )}

      {showSources && (
        <div
          className="dialog-scrim"
          role="presentation"
          onMouseDown={() => setShowSources(false)}
        >
          <section
            className="sources-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sources-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header>
              <div>
                <span>FUENTES · SOURCES</span>
                <h2 id="sources-title">数据与素材说明</h2>
              </div>
              <button
                ref={sourcesCloseRef}
                type="button"
                className="icon-button"
                onClick={() => setShowSources(false)}
                aria-label="关闭资料来源"
              >
                ×
              </button>
            </header>
            <div className="source-copy">
              <p>
                球员、号码与替补状态以 FIFA 名单为准；俱乐部展示采用 AFA
                世界杯比赛名单，冻结于本站核对日期。出生地使用公开球员资料交叉核对，坐标为城市中心点。
              </p>
              <a href={FIFA_SQUAD_URL} target="_blank" rel="noreferrer">
                FIFA · Argentina Squad ↗
              </a>
              <a href={FIFA_SQUAD_PDF_URL} target="_blank" rel="noreferrer">
                FIFA · Official Squad Lists PDF ↗
              </a>
              <a href={AFA_SQUAD_URL} target="_blank" rel="noreferrer">
                AFA · Plantel de Argentina ↗
              </a>
              <a
                href={FIFA_PORTRAIT_API_URL}
                target="_blank"
                rel="noreferrer"
              >
                FIFA API · 官方球员定妆照记录 ↗
              </a>
              <a href={FIFA_TERMS_URL} target="_blank" rel="noreferrer">
                FIFA Terms §6.4 · 非商业展示许可 ↗
              </a>
              <a
                href="https://github.com/topojson/world-atlas"
                target="_blank"
                rel="noreferrer"
              >
                Natural Earth / World Atlas · 地理边界 ↗
              </a>
              <p className="source-note">
                26 张球员定妆照来自 FIFA Digital Hub，已本地保存，不使用热链；图像版权归 FIFA
                所有；本站依据 FIFA Terms §6.4 用于非商业展示、署名并回链官方材料，不暗示 FIFA
                背书。商业用途需要另行取得许可。俱乐部徽标仍采用几何标记。
              </p>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}

export default App

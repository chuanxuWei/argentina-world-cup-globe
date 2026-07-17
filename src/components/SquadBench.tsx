import { POSITION_LABELS } from '../data/squad'
import type { PlayerRecord, Position } from '../types'

export type PositionFilter = Position | 'all'

interface SquadBenchProps {
  players: PlayerRecord[]
  selectedId: string
  filter: PositionFilter
  onFilterChange: (filter: PositionFilter) => void
  onSelect: (player: PlayerRecord) => void
}

const FILTERS: { value: PositionFilter; label: string }[] = [
  { value: 'all', label: '全队' },
  { value: 'goalkeeper', label: POSITION_LABELS.goalkeeper },
  { value: 'defender', label: POSITION_LABELS.defender },
  { value: 'midfielder', label: POSITION_LABELS.midfielder },
  { value: 'forward', label: POSITION_LABELS.forward },
]

export default function SquadBench({
  players,
  selectedId,
  filter,
  onFilterChange,
  onSelect,
}: SquadBenchProps) {
  const visiblePlayers =
    filter === 'all'
      ? players
      : players.filter((player) => player.position === filter)

  return (
    <nav className="squad-bench" aria-label="阿根廷 26 人名单">
      <div className="bench-heading">
        <span>LA BANCA · 替补席</span>
        <div className="position-filters" aria-label="按位置筛选">
          {FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              className={filter === item.value ? 'is-active' : ''}
              aria-pressed={filter === item.value}
              onClick={() => onFilterChange(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bench-track">
        {visiblePlayers.map((player) => (
          <button
            key={player.id}
            type="button"
            className={`bench-player ${
              player.id === selectedId ? 'is-selected' : ''
            }`}
            aria-label={`${String(player.number).padStart(2, '0')} ${player.name} ${POSITION_LABELS[player.position]}`}
            aria-pressed={player.id === selectedId}
            onClick={() => onSelect(player)}
          >
            <span className="bench-player__portrait" aria-hidden="true">
              {player.portrait && (
                <img
                  src={player.portrait.src}
                  alt=""
                  width="31"
                  height="48"
                  loading="lazy"
                  decoding="async"
                />
              )}
              <b>{String(player.number).padStart(2, '0')}</b>
            </span>
            <strong>{player.name}</strong>
            <small>{POSITION_LABELS[player.position]}</small>
          </button>
        ))}
      </div>
    </nav>
  )
}

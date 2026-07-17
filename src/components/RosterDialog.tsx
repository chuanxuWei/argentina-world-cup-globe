import { useEffect, useRef } from 'react'
import { POSITION_LABELS } from '../data/squad'
import type { PlayerRecord } from '../types'

interface RosterDialogProps {
  players: PlayerRecord[]
  onClose: () => void
  onSelect: (player: PlayerRecord) => void
}

export default function RosterDialog({
  players,
  onClose,
  onSelect,
}: RosterDialogProps) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    closeRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      previousFocus?.focus()
    }
  }, [onClose])

  return (
    <div className="dialog-scrim" role="presentation" onMouseDown={onClose}>
      <section
        className="roster-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="roster-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header>
          <div>
            <span>PLANTEL · 26</span>
            <h2 id="roster-title">完整球员地点名单</h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="关闭名单"
          >
            ×
          </button>
        </header>

        <ul className="roster-table">
          {players.map((player) => (
            <li key={player.id}>
              <button
                type="button"
                onClick={() => onSelect(player)}
              >
                <span className="roster-photo" aria-hidden="true">
                  {player.portrait && (
                    <img
                      src={player.portrait.src}
                      alt=""
                      width="46"
                      height="52"
                      loading="lazy"
                      decoding="async"
                    />
                  )}
                  <b>{String(player.number).padStart(2, '0')}</b>
                </span>
                <span className="roster-name">
                  <strong>{player.name}</strong>
                  <small>{POSITION_LABELS[player.position]}</small>
                </span>
                <span className="roster-route">
                  {player.birthplace.city}
                  <i aria-hidden="true">→</i>
                  {player.club.place.city}
                </span>
                <span className="roster-club">{player.club.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

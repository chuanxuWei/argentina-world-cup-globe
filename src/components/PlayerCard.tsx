import { POSITION_LABELS } from '../data/squad'
import { formatDistance } from '../lib/geo'
import type { PlayerRecord } from '../types'

interface PlayerCardProps {
  player: PlayerRecord
  routeProgress: number
}

const formatDate = (date: string) =>
  new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`))

export default function PlayerCard({
  player,
  routeProgress,
}: PlayerCardProps) {
  const atClub = routeProgress >= 0.98
  const distance = formatDistance(player.birthplace, player.club.place)

  return (
    <article className="player-ticket">
      <div className="ticket-stub" aria-hidden="true">
        <span>ARG</span>
        <span>{String(player.number).padStart(2, '0')}</span>
      </div>

      <div className="ticket-main">
        <div className="ticket-kicker">
          <span>{POSITION_LABELS[player.position]}</span>
          <span>{player.birthDate}</span>
        </div>

        <div className="player-identity">
          <div
            className={`jersey-portrait ${
              player.id === 'lionel-messi' ? 'is-captain' : ''
            }`}
          >
            {player.portrait ? (
              <img
                src={player.portrait.src}
                alt={player.portrait.alt}
                width="82"
                height="94"
                decoding="async"
              />
            ) : (
              <span>{player.number}</span>
            )}
            <small>{player.id === 'lionel-messi' ? 'C' : 'ARG'}</small>
          </div>
          <div>
            <p>SELECCIÓN ARGENTINA · 2026</p>
            <h2>{player.name}</h2>
            <span>{formatDate(player.birthDate)}</span>
          </div>
        </div>

        <div className="route-ticket" data-side={atClub ? 'club' : 'origin'}>
          <div className="route-ticket__inner">
            <section
              className="route-face route-face--front"
              aria-hidden={atClub}
            >
              <div className="route-face__eyebrow">
                <span>ORIGEN</span>
                <span>出发地</span>
              </div>
              <strong>{player.birthplace.city}</strong>
              <p>
                {[player.birthplace.region, player.birthplace.country]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </section>

            <section
              className="route-face route-face--back"
              aria-hidden={!atClub}
            >
              <div className="route-face__eyebrow">
                <span>AHORA</span>
                <span>俱乐部</span>
              </div>
              <strong>{player.club.name}</strong>
              <p>
                {player.club.place.city} · {player.club.place.country}
              </p>
            </section>
          </div>
        </div>

        <div className="ticket-meta">
          <span>
            <small>球面距离</small>
            {distance} KM
          </span>
          <span>
            <small>传球进度</small>
            {Math.round(routeProgress * 100)}%
          </span>
          <a href={player.club.sourceUrl} target="_blank" rel="noreferrer">
            俱乐部官网 ↗
          </a>
        </div>
      </div>
    </article>
  )
}

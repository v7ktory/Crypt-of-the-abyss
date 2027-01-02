import { memo, useMemo, type CSSProperties } from 'react'
import { useSession } from '../app/session'
import { HeroArt } from '../renderer/heroes'
import { signed, type HeroView, type HeroPanel } from './heroView'

const Portrait = memo(function Portrait({
  cls,
  gender,
  low,
}: Pick<HeroView, 'cls' | 'gender'> & { low: boolean }) {
  const art = useMemo(() => ({ __html: HeroArt.portrait(cls, gender === 'f') }), [cls, gender])
  return (
    <div className="portrait-frame" aria-hidden="true">
      <div
        id="hero-portrait"
        data-key={cls + (gender === 'f' ? '-f' : '')}
        className={low ? 'ha-injured' : undefined}
        style={{ '--tone': HeroArt.accent(cls) } as CSSProperties}
        dangerouslySetInnerHTML={art}
      />
    </div>
  )
})

function Sorcery({
  pool,
  toggleCast,
}: {
  pool: NonNullable<HeroView['resources']['sorcery']>
  toggleCast: () => void
}) {
  const busy = useSession((s) => s.busy)
  return (
    <div className="res-line sorcery">
      <span title="Очки колдовства">
        <span className="points-label">Очки колдовства: </span>
        <b>
          {pool.points}/{pool.max}
        </b>
      </span>
      <button
        type="button"
        className={'btn tiny cast2-tog' + (pool.secondCast ? ' on' : '')}
        id="cast2-tog"
        title="После заклинания 1-го круга и выше можно сотворить второе за 1 очко колдовства. Заговоры не продлевают ход. Выключите, чтобы завершать ход сразу после заклинания."
        aria-label="Второе заклинание"
        aria-pressed={pool.secondCast}
        disabled={busy}
        onClick={toggleCast}
      >
        ⚡ 2-е: {pool.secondCast ? 'вкл' : 'выкл'}
      </button>
    </div>
  )
}

const Details = memo(function Details({ profile, toggleCast }: Pick<HeroPanel, 'profile' | 'toggleCast'>) {
  const { xp, stats, saves, slots, resources, feats, statuses, combat } = profile
  return (
    <>
      <div className="xp-line">
        <span>Опыт</span>
        <div className="xpbar">
          <i style={{ width: xp.percent + '%' }} />
        </div>
        <span>
          {xp.current}
          {xp.next === null ? ' (макс. ур.)' : ' → ' + xp.next}
        </span>
      </div>
      <div className="stat-line">
        <span>
          КД <b>{stats.ac}</b>
        </span>
        <span>
          Атака <b>{signed(stats.attack)}</b>
        </span>
        <span>
          Урон{' '}
          <b>
            {stats.damage}
            {profile.damageBonus}
          </b>
        </span>
        {stats.dc !== null && (
          <span>
            ЯС <b>{stats.dc}</b>
          </span>
        )}
      </div>
      <div className="save-line">
        {saves.map(({ label, bonus, proficient }) => (
          <span key={label} className={proficient ? 'sv-prof' : undefined}>
            {label} {bonus}
            {proficient && '★'}
          </span>
        ))}
      </div>
      {slots.length > 0 && (
        <div className="hero-slots">
          {slots.map(({ total, left }, index) => {
            const circle = index + 1
            const label = 'Ячейки ' + circle + '-го круга'
            const summary = label + ' · ' + left + '/' + total
            return (
              <div className="res-line" key={circle} title={summary} role="img" aria-label={summary}>
                <span className="slot-label">{label}: </span>
                <span className="slot-tier">{'I'.repeat(circle)}</span>
                <span className="slot-dots">
                  {Array.from({ length: total }, (_, i) => (
                    <span key={i} className={i < left ? 'slot-dot' : 'slot-dot used'} />
                  ))}
                </span>
              </div>
            )
          })}
        </div>
      )}
      {resources.sorcery && <Sorcery pool={resources.sorcery} toggleCast={toggleCast} />}
      {resources.counts.map(({ name, value }) => (
        <div key={name} className="res-line skill-count">
          {name}: <b>{value}</b>
        </div>
      ))}
      {feats && (
        <div className="res-line">
          Черты: <b>{feats}</b>
        </div>
      )}
      {resources.uses && <div className="res-line skill-count">{resources.uses}</div>}
      {(combat || statuses.length > 0) && (
        <div className="chips">
          {statuses.map(({ tone, text }) => (
            <span className={'st-chip ' + tone} key={text}>
              {text}
            </span>
          ))}
        </div>
      )}
    </>
  )
})

export function HeroProfile() {
  const hero = useSession((s) => s.hero)
  if (!hero) return null
  const { profile, health, toggleCast } = hero
  return (
    <div className="hero-profile">
      <Portrait cls={profile.cls} gender={profile.gender} low={health.low} />
      <div id="hero-values">
        <div className="hp-line">
          <div
            className={health.low ? 'hpbar low' : 'hpbar'}
            role="meter"
            aria-label="Здоровье"
            aria-valuenow={health.current}
            aria-valuemin={0}
            aria-valuemax={health.max}
          >
            <i style={{ width: health.percent + '%' }} />
          </div>
          <span className="hp-txt">
            {health.current}/{health.max}
          </span>
        </div>
        <Details profile={profile} toggleCast={toggleCast} />
      </div>
    </div>
  )
}

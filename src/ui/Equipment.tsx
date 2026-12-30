import { useMemo } from 'react'
import { Sprites } from '../renderer/sprites'
import { icons, labels, type equipmentView } from './itemView'

interface Props {
  view: ReturnType<typeof equipmentView>
  equip: (uid: number) => void
}

export function Equipment({ view, equip }: Props) {
  const {
    key,
    gear: { armor, weapon, shield },
  } = view
  const svg = useMemo(() => Sprites.svg(key, '', { armor, weapon, shield }), [key, armor, weapon, shield])
  return (
    <>
      <div className="doll">
        <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: svg }} />
        {view.slots.map(({ slot, uid, name, color }) => (
          <button
            type="button"
            key={slot}
            className={`doll-slot ds-${slot} ${uid !== undefined ? 'filled' : ''}`}
            data-slot={slot}
            disabled={uid === undefined || view.combat}
            onClick={() => uid !== undefined && equip(uid)}
          >
            <span className="ds-label block">{labels[slot]}</span>
            <span className={'ds-item block ' + color}>{name ? icons[slot] + ' ' + name : '— пусто —'}</span>
          </button>
        ))}
      </div>
      <div className="inv-stats">
        КД <b>{view.ac}</b> · Атака{' '}
        <b>{view.attack >= 0 ? '+' + view.attack : '−' + Math.abs(view.attack)}</b> · Урон{' '}
        <b>{view.damage}</b>
        {view.dc !== null && (
          <>
            {' '}
            · ЯС <b>{view.dc}</b>
          </>
        )}
      </div>
    </>
  )
}

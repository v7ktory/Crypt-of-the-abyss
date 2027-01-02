import { create } from 'zustand'
import type { GameState } from '../engine/types'
import { spellbookView } from './spellbookView'

type Book = ReturnType<typeof spellbookView>
type Cast = (id: string, overchannel: number) => void
interface SpellbookState {
  view?: Book & { cast: Cast }
  points: number
  checked: boolean
}

const useBook = create<SpellbookState>(() => ({ points: 5, checked: false }))

export function showSpellbook(state: GameState, busy: boolean, cast: Cast) {
  const view = spellbookView(state, busy)
  // Запоминаем размер перегрузки, но подтверждение траты действует только до закрытия.
  useBook.setState(({ points }) => ({
    view: { ...view, cast },
    points: view.available > 0 ? Math.min(points, view.available) : points,
    checked: false,
  }))
}

function Overchannel({ available }: { available: number }) {
  const { checked, points } = useBook()
  return (
    <div className="oc-row">
      <label>
        <input
          id="oc-chk"
          type="checkbox"
          checked={checked}
          onChange={(event) => useBook.setState({ checked: event.currentTarget.checked })}
        />{' '}
        Перегрузка
      </label>
      <button
        className="btn tiny"
        id="oc-minus"
        type="button"
        aria-label="Уменьшить перегрузку"
        disabled={points <= 1}
        onClick={() => useBook.setState({ points: points - 1 })}
      >
        −
      </button>
      <b id="oc-n">{points}</b>
      <button
        className="btn tiny"
        id="oc-plus"
        type="button"
        aria-label="Увеличить перегрузку"
        disabled={points >= available}
        onClick={() => useBook.setState({ points: points + 1 })}
      >
        +
      </button>
      <span>очк. — +1d6 силового урона за очко (доступно: {available})</span>
    </div>
  )
}

const tags = { reaction: 'реакция — автоматически', bonus: 'бонусное действие', action: 'действие' }

export function Spellbook() {
  const view = useBook((s) => s.view)
  if (!view) return null
  if (!view.circles.length) return <div className="inv-empty">Ваш класс не знает заклинаний.</div>
  return (
    <div id="spells-body">
      {view.quicken && (
        <div className="oc-row" style={{ color: 'var(--gold2)' }}>
          ✦ Ускоренное заклинание готово: следующее заклинание 1-го круга — бонусным действием, ход не
          заканчивается.
        </div>
      )}
      {view.available > 0 && <Overchannel available={view.available} />}
      {view.circles.map((circle) => (
        <SpellCircle key={circle.level} circle={circle} heroLevel={view.heroLevel} cast={view.cast} />
      ))}
    </div>
  )
}

interface CircleProps {
  circle: Book['circles'][number]
  heroLevel: number
  cast: Cast
}

function SpellCircle({ circle, heroLevel, cast }: CircleProps) {
  const { level, locked, slots, spells } = circle
  return (
    <div className="sp-circle">
      <h4>
        {level ? level + '-й круг' : 'Заговоры'}
        {slots && ` · ячейки: ${slots.left}/${slots.total}`}
      </h4>
      {spells.map(({ id, spell, healing, note, enabled }) => (
        <div className={locked ? 'sp-row locked' : 'sp-row'} key={id}>
          <div className="sp-main">
            <span className="sp-name">
              {spell.name}
              <span className="sp-tag">
                {tags[spell.act]}
                {spell.act === 'action' && spell.conc ? ' · концентрация' : ''}
              </span>
            </span>
            <div className="sp-desc">
              {spell.desc}
              {healing && (
                <div style={{ color: 'var(--gold2)' }}>
                  Сейчас ({heroLevel} ур.): {healing.dice}
                  {healing.ab && ' + мод. ' + healing.ab}
                </div>
              )}
            </div>
          </div>
          {slots && (
            <span className="sp-slots" aria-hidden="true">
              {Array.from({ length: slots.total }, (_, i) => (
                <span className={i < slots.left ? 'slot-dot' : 'slot-dot used'} key={i} />
              ))}
            </span>
          )}
          {spell.act !== 'reaction' && (
            <button
              className="btn tiny"
              type="button"
              data-cast={id}
              title={note || undefined}
              aria-label={'Сотворить · ' + spell.name}
              disabled={!enabled}
              onClick={() => {
                const { checked, points } = useBook.getState()
                cast(id, spell.dmg && checked ? points : 0)
              }}
            >
              сотворить
            </button>
          )}
        </div>
      ))}
    </div>
  )
}

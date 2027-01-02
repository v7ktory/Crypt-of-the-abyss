import { useMemo, useState } from 'react'
import { create } from 'zustand'
import { useSession } from '../app/session'
import { TAVERN_CONGRATS, TAVERN_INTRO, TAVERN_PICKER, VICTORY } from '../engine/data'
import { floorPickerOptions } from '../engine/tavern'
import type { GameState } from '../engine/types'
import { Sprites } from '../renderer/sprites'

export type TavernMode = 'intro' | 'rest' | 'congrats'
interface TavernActions {
  go: () => void
  shop: () => void
  rest: () => void
  inventory: () => void
  picker: () => void
  title: () => void
}

const useTavern = create<{
  visit?: TavernActions &
    Pick<GameState, 'floor' | 'room' | 'level' | 'kills' | 'goldEarned'> & { mode: TavernMode }
  floors?: { top: number; options: number[]; jump: (n: number) => void; back: () => void }
  victory?: { city: () => void; keep: () => void }
}>(() => ({}))

export function visitTavern(mode: TavernMode, s: GameState, actions: TavernActions) {
  const { floor, room, level, kills, goldEarned } = s
  useTavern.setState({ visit: { mode, floor, room, level, kills, goldEarned, ...actions } })
}
export function showFloors(s: GameState, jump: (n: number) => void, back: () => void) {
  useTavern.setState({
    floors: { top: s.deepestFloor || s.floor, options: floorPickerOptions(s), jump, back },
  })
}
export function showVictory(city: () => void, keep: () => void) {
  useTavern.setState({ victory: { city, keep } })
}
export function Victory() {
  const actions = useTavern((s) => s.victory)
  if (!actions) return null
  return (
    <div id="victory-body">
      <p className="victory-msg">{VICTORY.msg}</p>
      <div className="modal-btns">
        <button className="btn gold" id="vic-city" onClick={actions.city}>
          {VICTORY.toCity}
        </button>
        <button className="btn" id="vic-keep" onClick={actions.keep}>
          {VICTORY.toKeep}
        </button>
      </div>
    </div>
  )
}
export function Floors() {
  const floors = useTavern((s) => s.floors)
  if (!floors) return null
  return (
    <div id="picker-body">
      <p className="asi-hint">
        Можно вернуться на этажи от {TAVERN_PICKER.from} с шагом {TAVERN_PICKER.step}. Самый глубокий
        посещённый этаж — <b>{floors.top}</b>. При переходе враги появятся заново, а тёмные коридоры
        сбросятся.
      </p>
      <div className="picker-grid">
        {floors.options.map((n) => (
          <button key={n} className="btn gold pick-floor" data-floor={n} onClick={() => floors.jump(n)}>
            Этаж {n}
          </button>
        ))}
        {!floors.options.length && <div className="inv-empty">Пока некуда прыгать</div>}
      </div>
      <div className="modal-btns">
        <button className="btn" id="picker-back" onClick={floors.back}>
          🍺 Ещё в таверну
        </button>
      </div>
    </div>
  )
}

const art: Record<string, string> = {
  'Трактирщик Бран': 'tavernkeeper',
  'Кузнец Грум': 'smith',
  'Стражник Тихон': 'guard',
  'Травница Марта': 'herbalist',
  'Ребёнок Толя': 'child',
  Торговец: 'merchant',
}
const speakers = [...new Set(TAVERN_CONGRATS.map((line) => line.who))]
function People({ names, talking, shop }: { names: string[]; talking?: string; shop?: () => void }) {
  return (
    <div className="tavern-npcs">
      {names.map((name) => {
        const merchant = name === 'Торговец' && shop
        return (
          <div
            key={name}
            className={'tavern-npc' + (name === talking ? ' talk' : '')}
            role={merchant ? 'button' : undefined}
            tabIndex={merchant ? 0 : undefined}
            onClick={merchant || undefined}
            onKeyDown={(e) => {
              if (merchant && (e.key === ' ' || e.key === 'Enter')) {
                e.preventDefault()
                merchant()
              }
            }}
          >
            <span
              style={{ display: 'contents' }}
              dangerouslySetInnerHTML={{ __html: Sprites.svg(art[name] ?? 'tavernkeeper', 'tn-sp') }}
            />
            <div className="tn-name">{name}</div>
          </div>
        )
      })}
    </div>
  )
}
function Speech({ who, line }: { who: string; line: string }) {
  return (
    <div className="tv-speech">
      <b>{who}:</b> «{line}»
    </div>
  )
}
function Visit({ visit: v }: { visit: NonNullable<ReturnType<typeof useTavern.getState>['visit']> }) {
  const [index, next] = useState(0)
  if (v.mode === 'intro')
    return (
      <>
        <div className="tv-title">Таверна у ворот подземелья</div>
        <People names={['Трактирщик Бран']} talking="Трактирщик Бран" />
        <Speech {...TAVERN_INTRO} />
        <div className="title-btns">
          <button className="btn gold big" id="tv-go" onClick={v.go}>
            ⚔ Вперёд!
          </button>
        </div>
      </>
    )
  if (v.mode === 'rest')
    return (
      <>
        <div className="tv-title">Таверна · этаж {v.floor}</div>
        <People names={['Трактирщик Бран', 'Торговец']} talking="Трактирщик Бран" shop={v.shop} />
        <Speech
          who="Трактирщик Бран"
          line="Отдыхай, искатель. Очаг тёплый, кружка не пустая, торговец при деле всегда. Вернёшься в подземелье — выберешь этаж сам"
        />
        <div className="title-btns">
          <button className="btn gold big" id="tv-back" onClick={v.picker}>
            ⚔ Вернуться в подземелье
          </button>
          <button className="btn" id="tv-shop" onClick={v.shop}>
            🛒 Торговец
          </button>
          <button className="btn" id="tv-rest" onClick={v.rest}>
            🔥 Привал
          </button>
          <button className="btn" id="tv-inv" onClick={v.inventory}>
            🎒 Инвентарь
          </button>
        </div>
      </>
    )
  const line = TAVERN_CONGRATS[index]
  if (line)
    return (
      <>
        <div className="tv-title">Город встречает героя</div>
        <People names={speakers} talking={line.who} />
        <Speech {...line} />
        <div className="title-btns">
          <button className="btn gold big" id="tv-next" onClick={() => next(index + 1)}>
            {index + 1 < TAVERN_CONGRATS.length ? 'Дальше ▸' : '🏆 Финал'}
          </button>
        </div>
      </>
    )
  return (
    <>
      <div className="tv-title tv-win">🏆 ПОБЕДА</div>
      <People names={Object.keys(art).filter((name) => name !== 'Торговец')} />
      <div className="tv-stats">
        <div className="ds">
          <b>{v.room}</b>
          <span>комнат пройдено</span>
        </div>
        <div className="ds">
          <b>{v.kills}</b>
          <span>тварей упокоено</span>
        </div>
        <div className="ds">
          <b>{v.goldEarned}</b>
          <span>золота добыто</span>
        </div>
        <div className="ds">
          <b>{v.level}</b>
          <span>уровень героя</span>
        </div>
      </div>
      <div className="tv-final">
        Древний белый дракон повержен, сокровищница раскрыта, и имя вашего героя вписано в книгу почёта
        таверны. Поход можно продолжить — склеп всё ещё ждёт — или уйти на славу.
      </div>
      <div className="title-btns">
        <button className="btn gold big" id="tv-title" onClick={v.title}>
          На титульный экран
        </button>
      </div>
    </>
  )
}
export function Tavern() {
  const visit = useTavern((s) => s.visit)
  const visible = useSession((s) => s.screen === 'scr-tavern')
  const visited = !!visit
  const html = useMemo(() => (visited ? Sprites.tavernScene() : ''), [visited])
  return (
    <section id="scr-tavern" className="screen hidden">
      <div className="tavern-bg" dangerouslySetInnerHTML={{ __html: html }} />
      <div className="tavern-box">
        <div id="tavern-body">{visible && visit && <Visit key={visit.mode} visit={visit} />}</div>
      </div>
    </section>
  )
}

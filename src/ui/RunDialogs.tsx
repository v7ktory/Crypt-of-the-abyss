import { create } from 'zustand'
import { useState } from 'react'
import { CLASSES, EPITAPHS } from '../engine/data'
import { REST_CD } from '../engine/character'
import { restCooldown } from '../engine/rest'
import { floorOf, floorData, roomInFloor } from '../engine/dungeon'
import type { GameState, HeroClass } from '../engine/types'
import type { Archive } from '../persistence/schema'

type MenuActions = Record<'resume' | 'stats' | 'rules' | 'exit' | 'reset', () => void>
const useDialogs = create<{
  menu?: MenuActions
  visit: number
  rest?: { missing: number; left: number; confirm: () => void }
  records?: ReturnType<typeof recordView>
  death?: Pick<GameState, 'name' | 'cls' | 'level' | 'room' | 'floor' | 'goldEarned' | 'kills' | 'dmgDealt'>
}>(() => ({ visit: 0 }))

export function showMenu(menu: MenuActions) {
  useDialogs.setState((s) => ({ menu, visit: s.visit + 1 }))
}
export function showRecords(data: Archive) {
  useDialogs.setState({ records: recordView(data) })
}
export function showRest(s: GameState, confirm: () => void) {
  useDialogs.setState({ rest: { missing: s.maxHp - s.hp, left: restCooldown(s), confirm } })
}
export function showDeath({ name, cls, level, room, floor, goldEarned, kills, dmgDealt }: GameState) {
  useDialogs.setState({ death: { name, cls, level, room, floor, goldEarned, kills, dmgDealt } })
}

export function DeathSummary() {
  const d = useDialogs((s) => s.death)
  if (!d) return null
  return (
    <>
      <div id="death-who">
        {d.name} · {CLASSES[d.cls].name} · {d.level} уровень
      </div>
      <div id="death-epitaph">{EPITAPHS[(d.room * 7 + d.kills * 3 + d.level) % EPITAPHS.length]}</div>
      <div id="death-stats">
        {[
          [d.room, 'комнат пройдено'],
          [d.floor, 'этаж в последний путь'],
          [d.kills, 'тварей упокоено'],
          [d.goldEarned, 'золота добыто'],
          [d.dmgDealt, 'урона нанесено'],
          [d.level, 'достигнутый уровень'],
        ].map(([value, label]) => (
          <div key={label} className="ds">
            <b>{value}</b>
            <span>{label}</span>
          </div>
        ))}
      </div>
    </>
  )
}

export function Rest() {
  const rest = useDialogs((s) => s.rest)
  if (!rest) return null
  const { missing, left, confirm } = rest
  return (
    <div id="rest-body">
      <p className="rest-est">
        {missing > 0 ? (
          <>
            Не хватает <b>{missing}</b> хитов.
          </>
        ) : (
          'Хиты полные.'
        )}{' '}
        Привал восстанавливает всё на максимум: хиты, кости хитов, ячейки заклинаний и одноразовые
        способности. Раз в {REST_CD} комнаты, вне боя.
      </p>
      {left > 0 && (
        <p className="asi-hint">
          ⏳ Привал на перезарядке — доступен через <b>{left}</b> {left === 1 ? 'комнату' : 'комнаты'}. Полное
          восстановление в любой момент даёт фонтан — он ещё и сбрасывает перезарядку привала.
        </p>
      )}
      <div className="modal-btns">
        <button className="btn gold" id="rest-go" disabled={left > 0} onClick={confirm}>
          Разбить лагерь
        </button>
      </div>
    </div>
  )
}

function MenuButtons({ actions }: { actions: MenuActions }) {
  const [armed, setArmed] = useState(false)
  return (
    <div className="menu-btns">
      <button className="btn gold" id="menu-resume" onClick={actions.resume}>
        Продолжить
      </button>
      <button className="btn" id="menu-stats" onClick={actions.stats}>
        Статистика
      </button>
      <button className="btn" id="menu-rules" onClick={actions.rules}>
        Правила
      </button>
      <button className="btn" id="menu-save-exit" onClick={actions.exit}>
        Сохранить и выйти в меню
      </button>
      <button className="btn red" id="menu-reset" onClick={() => (armed ? actions.reset() : setArmed(true))}>
        {armed ? 'Точно? Текущий поход будет потерян' : 'Начать заново…'}
      </button>
    </div>
  )
}
export function RunMenu() {
  const actions = useDialogs((s) => s.menu)
  const visit = useDialogs((s) => s.visit)
  return <div id="menu-body">{actions && <MenuButtons key={visit} actions={actions} />}</div>
}

export function recordView({ records, slots }: Archive) {
  let runs = 0,
    deaths = 0,
    deepest = 0
  const rows = (Object.keys(CLASSES) as HeroClass[])
    .filter((id) => records[id] || slots[id])
    .map((id) => {
      const r = records[id],
        live = slots[id]
      const room = r?.bestRoom ?? 0
      runs += r?.runs ?? 0
      deaths += r?.deaths ?? 0
      deepest = Math.max(deepest, room)
      return {
        id,
        hero: r?.bestHero || r?.lastHero || '—',
        level: r?.bestLevel ?? 0,
        room,
        runs: r?.runs ?? 0,
        deaths: r?.deaths ?? 0,
        gold: r?.bestGold ?? 0,
        kills: r?.bestKills ?? 0,
        depth: room
          ? 'комната ' +
            roomInFloor(room) +
            ' (' +
            floorData(floorOf(room)).name +
            ', этаж ' +
            floorOf(room) +
            ')'
          : '—',
        live: live
          ? live.name +
            ', уровень ' +
            live.level +
            ', этаж ' +
            floorOf(live.room) +
            ', комната ' +
            roomInFloor(live.room)
          : '— пуст —',
      }
    })
  const best = rows.reduce(
    (a, b) => (b.level > a.level || (b.level === a.level && b.room > a.room) ? b : a),
    rows[0],
  )
  return { rows, best: best?.id, runs, deaths, deepest }
}
export function Records() {
  const data = useDialogs((s) => s.records)
  if (!data) return null
  const { rows, best, runs, deaths, deepest } = data
  return (
    <div id="stats-body">
      <div className="st-sum">
        {!rows.length ? (
          'Книга рекордов пока пуста.'
        ) : (
          <>
            Экспедиций: {runs} · смертей: {deaths} · глубже всего:{' '}
            {deepest ? 'этаж ' + floorOf(deepest) + ', комната ' + roomInFloor(deepest) : '—'}
          </>
        )}
      </div>
      {rows.map((r) => (
        <div key={r.id} className={'st-row' + (best === r.id ? ' st-best' : '')}>
          <div className="st-top">
            <span className="st-ico">{CLASSES[r.id].ico}</span>
            <b>{CLASSES[r.id].name}</b>
            {best === r.id && <span className="st-crown">👑 лучший герой</span>}
            <span className="st-runs">
              походов: {r.runs} · смертей: {r.deaths}
            </span>
          </div>
          <div className="st-meta">
            Лучший: {r.hero}, уровень {r.level} · глубина: {r.depth} · золота: {r.gold} · убито: {r.kills}
          </div>
          <div className="st-live">Слот: {r.live}</div>
        </div>
      ))}
    </div>
  )
}

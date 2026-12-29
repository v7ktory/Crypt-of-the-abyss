import { SCROLLS, SPELLS } from '../content/spells'
import type { GameEvent, GameState } from './types'
import { ABIL_SHORT, POTIONS } from './data'
import { rollDice, dieStr, modStr } from './dice'
import { healHero, heroMod, lg } from './character'
import { guardStandardAction } from './heroTurn'
import { resolveSpell } from './spells'

export function usePotion(state: GameState, uid: number): GameEvent[] {
  if (state.phase === 'dead') return [{ t: 'err', msg: 'Герой погиб.' }]
  const evs: GameEvent[] = []
  const index = state.inv.findIndex((i) => i.uid === uid && i.kind === 'potion')
  if (index < 0) {
    evs.push({ t: 'err', msg: 'Зелья нет.' })
    return evs
  }
  const p = POTIONS[state.inv[index].id]
  if (state.phase === 'combat') {
    if (!guardStandardAction(state, evs)) return evs
    if (state.bonusUsed) {
      evs.push({ t: 'err', msg: 'Бонусное действие уже использовано (зелье — бонусное действие).' })
      return evs
    }
    state.bonusUsed = true
  }
  state.inv.splice(index, 1)
  const h = rollDice(state, p.heal)
  const sc = (p.perLv || 0) * (state.level - 1) // v=p: усиление за уровень (детерминированно)
  h.total += sc
  const im = heroMod(state, 'int')
  h.total += im
  const flat = /([+-]\d+)$/.exec(p.heal)
  healHero(
    state,
    h.total,
    evs,
    p.name +
      ': ' +
      dieStr(p.heal, h.parts) +
      (flat ? ' ' + modStr(+flat[1], 'основа') : '') +
      (sc ? ' ' + modStr(sc, 'уровень') : '') +
      (im ? ' ' + modStr(im, ABIL_SHORT.int) : '') +
      ' = ' +
      h.total,
  )
  return evs
}

// свиток: в бою читается действием (вне боя — свободно), творит своё заклинание
// без ячеек и без знания класса; сгорает только при успешном прочтении
export function useScroll(state: GameState, uid: number): GameEvent[] {
  const index = state.inv.findIndex((i) => i.uid === uid && i.kind === 'scroll')
  if (index < 0) return [{ t: 'err', msg: 'Свитка нет.' }]
  const sc = SCROLLS[state.inv[index].id]
  if (!sc || !SPELLS[sc.spell]) return [{ t: 'err', msg: 'Заклинание на свитке нечитаемо.' }]
  const evs = resolveSpell(state, sc.spell, { target: state.target }, 'scroll')
  if (!evs.some((e) => e.t === 'err')) {
    state.inv.splice(index, 1)
    lg(state, state.name + ': свиток рассыпается пеплом — заклинание прочитано!', 'sys')
  }
  return evs
}

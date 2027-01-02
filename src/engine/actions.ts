import type { GameEvent, GameState, Options } from './types'
import { WEAPONS } from '../content/weapons'
import { ABIL_SHORT } from './data'
import { ri, rollDice, dieStr, modStr } from './dice'
import { overLv, heroMod, weaponOf, castAbOf, availableSlot, featUnlocked, lg } from './character'
import { heroAttackOnce } from './heroAttack'
import { applyDamageToEnemy } from './damage'
import { afterHeroAction, fleeSuccess, guardStandardAction, pickTarget, retreatError } from './heroTurn'

// Панель проверяет стоимость заранее, атака повторяет проверку после попадания.
export function smiteCost(state: GameState) {
  const w = weaponOf(state)
  const wd = w ? WEAPONS[w.id] : null
  const slot = availableSlot(state, 1)
  let error = ''
  if (state.bonusUsed) error = 'бонусное действие уже использовано.'
  else if (!wd || wd.ranged) error = 'нужно оружие ближнего боя.'
  else if (slot < 0) error = 'все ячейки заклинаний истраты.'
  return { slot, error }
}

// opts: {target, smite}
export function playerAttack(state: GameState, opts: Options): GameEvent[] {
  opts = opts || {}
  const evs: GameEvent[] = []
  if (!guardStandardAction(state, evs)) return evs
  const e = pickTarget(state, opts.target)
  if (!e) {
    evs.push({ t: 'err', msg: 'Нет цели.' })
    return evs
  }
  state.target = e.uid
  const attacks = featUnlocked(state, 'extraattack') ? 2 : 1
  let hitOnce = false
  for (let i = 0; i < attacks; i++) {
    if (!e.alive || state.phase !== 'combat') break
    const r = heroAttackOnce(state, e, evs)
    if (r.hit) hitOnce = true
  }
  if (
    hitOnce &&
    opts.smite &&
    state.cls === 'paladin' &&
    !state.smitedThisTurn &&
    e.alive &&
    state.phase === 'combat'
  ) {
    const { slot: lvl, error } = smiteCost(state)
    if (error) {
      evs.push({ t: 'err', msg: 'Божественная кара не сработала: ' + error })
    } else {
      state.slotsUsed[lvl] += 1
      state.bonusUsed = true
      state.smitedThisTurn = true
      const smiteExpr = 2 * (lvl + 1) + overLv(state) + 'd8' // свыше 5-го — +1d8/уровень
      const dmg = rollDice(state, smiteExpr)
      const smAb = castAbOf(state) // кара — от заклинательной способности класса (унификация 2026-12-12)
      const wm = heroMod(state, smAb)
      const stotal = dmg.parts.reduce((a, b) => a + b, 0) + wm
      evs.push({ t: 'smite', slot: lvl + 1, amt: stotal, target: e.uid })
      lg(
        state,
        state.name +
          ': БОЖЕСТВЕННАЯ КАРА! Ячейка ' +
          (lvl + 1) +
          '-го круга: ' +
          dieStr(smiteExpr, dmg.parts) +
          (wm ? ' ' + modStr(wm, ABIL_SHORT[smAb]) : '') +
          ' = ' +
          stotal +
          ' урона излучением.',
        'crit',
      )
      applyDamageToEnemy(state, e, stotal, 'radiant', evs, {})
    }
  }
  if (state.phase === 'combat' && state.enemies.some((e) => e.alive)) afterHeroAction(state, evs)
  return evs
}

export function flee(state: GameState): GameEvent[] {
  const evs: GameEvent[] = []
  if (!guardStandardAction(state, evs)) return evs
  const error = retreatError(state)
  if (error) return [{ t: 'err', msg: error }]
  const dc = 12
  const roll = ri(state, 1, 20)
  const bonus = heroMod(state, 'dex')
  const total = roll + bonus
  const ok = roll === 20 || total >= dc
  evs.push({ t: 'fleeRoll', roll, bonus, total, dc, ok })
  if (ok) {
    fleeSuccess(
      state,
      evs,
      state.name +
        ' отступает в предыдущий зал (d20=' +
        roll +
        ' + ' +
        bonus +
        ' = ' +
        total +
        ' против СЛ ' +
        dc +
        ').',
    )
  } else {
    lg(
      state,
      state.name +
        ': побег не удался (d20=' +
        roll +
        ' + ' +
        bonus +
        ' = ' +
        total +
        ' против СЛ ' +
        dc +
        ') — ход потерян!',
      'bad',
    )
    afterHeroAction(state, evs)
  }
  return evs
}

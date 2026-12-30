import type { GameEvent, GameState, Enemy } from './types'
import { ABIL_RU, ENEMIES } from './data'
import { ri } from './dice'
import { heroSaveBonus, hasProp, lg } from './character'

// ─── спасброски ───
export function heroSaveRoll(
  state: GameState,
  ab: string,
  dc: number,
  evs: GameEvent[],
  label: string,
  adv?: boolean,
) {
  // v=20261214j (правда лога): поток ri() не тронут — преимущество: 2 d20 (порядок r1, r2),
  // обычный: 1; в лог при преимуществах выводятся оба кубика (в сумму идёт больший)
  const r1 = ri(state, 1, 20)
  const r2 = adv ? ri(state, 1, 20) : 0
  const roll = adv ? Math.max(r1, r2) : r1
  let bonus = heroSaveBonus(state, ab)
  const parts = []
  if (state.fx.bless > 0) {
    const b = ri(state, 1, 4)
    bonus += b
    parts.push('благословение +' + b)
  }
  if (state.fx.biHeld) {
    const die = state.fx.biHeld === 'd8' ? 8 : 6
    const b = ri(state, 1, die)
    bonus += b
    parts.push('вдохновение +' + b)
    state.fx.biHeld = null
  }
  if (state.fx.curse > 0) {
    bonus -= 2
    parts.push('проклятие −2')
  }
  if (hasProp(state, 'ward')) {
    bonus += 1
    parts.push('оберег +1')
  } // свойство брони/аксессуара
  const total = roll + bonus
  const ok = roll === 20 || total >= dc
  evs.push({
    t: 'save',
    ab,
    roll,
    dice: adv ? [r1, r2] : [roll],
    bonus,
    total,
    dc,
    ok,
    label: label || '',
    adv: !!adv,
  })
  lg(
    state,
    'Спасбросок ' +
      ABIL_RU[ab] +
      (label ? ' — ' + label : '') +
      (adv ? ' (преимущество)' : '') +
      ': d20=' +
      (adv ? roll + '/' + (roll === r1 ? r2 : r1) : roll) +
      (parts.length ? ' [' + parts.join(', ') + ']' : '') +
      ' + ' +
      bonus +
      ' = ' +
      total +
      ' против СЛ ' +
      dc +
      ' — ' +
      (ok ? 'успех!' : 'провал!'),
    ok ? 'info' : 'bad',
  )
  return ok
}
export function applyHeroCC(state: GameState, kind: string, evs: GameEvent[]) {
  if (state.fx.ccLock) {
    lg(
      state,
      state.name +
        ': ' +
        (kind === 'charm' ? 'песня' : 'сковывающая сила') +
        ' не берёт — за этот бой обездвиживание уже сработало против вас.',
      'sys',
    )
    return false
  }
  state.fx.ccLock = true
  if (kind === 'charm') state.fx.charm = 1
  else state.fx.paralysis = 1
  return true
}

export const CC_ONLY_SPECIALS: Record<string, number> = { song: 1, gaze: 1, cry: 1, dirtytrick: 1 }

// спасброски врагов: фиксированный модификатор по CR (упрощение)
export function enemySaveRoll(state: GameState, e: Enemy, ab: string, dc: number, evs: GameEvent[]) {
  const table: Record<string, number> = {
    '1/8': 0,
    '1/4': 1,
    '1/2': 1,
    '1': 2,
    '2': 2,
    '3': 3,
    '5': 4,
    '6': 4,
    '9': 5,
  }
  const bonus = table[ENEMIES[e.id].cr] || 0
  const roll = ri(state, 1, 20)
  const total = roll + bonus
  const ok = total >= dc
  // v=20261214j (правда лога): спасброски врагов молчали в хронике — результаты заклинаний
  // героя со спасброском были невидимы (событие esave остаётся как было)
  lg(
    state,
    e.name +
      ': спасбросок ' +
      ABIL_RU[ab] +
      ' d20=' +
      roll +
      (bonus ? ' + ' + bonus : '') +
      ' = ' +
      total +
      ' против СЛ ' +
      dc +
      ' — ' +
      (ok ? 'успех.' : 'провал!'),
    'sys',
  )
  evs.push({ t: 'esave', uid: e.uid, ab, roll, bonus, total, dc, ok })
  return ok
}

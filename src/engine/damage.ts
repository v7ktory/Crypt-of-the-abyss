import { setConcentration } from './effects'
import type { GameEvent, GameState, Enemy, Options } from './types'
import { DMG_RU, ENEMIES } from './data'
import { featUnlocked, hasFeat, lg } from './character'
import { floorData, roomInFloor } from './dungeon'
import { tryTalismanRevive } from './talisman'
import { awaken } from './fury'
import { killEnemy } from './victory'

export function applyDamageToEnemy(
  state: GameState,
  e: Enemy,
  amt: number,
  dtype: string,
  evs: GameEvent[],
  opts: Options,
) {
  opts = opts || {}
  // v=20261216a: по трупам урона нет (страховка двойного убийства — «кара» прошлого
  // хода била по уже мёртвой цели: второй 'die', двойные золото/лут/опыт)
  if (!e.alive) return
  const base = ENEMIES[e.id]
  if (base.immune && base.immune.includes(dtype)) {
    // v=20261215r: hp в событии — промежуточное значение после этого удара (для баров во
    // время проигрывания: плеер играет события, а state к этому моменту уже финален)
    evs.push({ t: 'dmg', before: e.hp, target: e.uid, amt: 0, dtype, note: 'иммунитет', hp: e.hp })
    lg(state, e.name + ' не чувствует этот урон (' + (DMG_RU[dtype] || dtype) + ').', 'info')
    return
  }
  if (base.vuln && base.vuln.includes(dtype)) amt *= 2
  if (base.resist && base.resist.includes(dtype)) amt = Math.ceil(amt / 2)
  e.hp -= amt
  evs.push({
    t: 'dmg',
    before: e.hp + amt,
    target: e.uid,
    amt,
    dtype,
    crit: !!opts.crit,
    saved: !!opts.saved,
    hp: e.hp,
  })
  if (dtype === 'fire' || dtype === 'acid') e.regenHit = true
  if (e.hp <= 0) return killEnemy(state, e, evs, amt)
  const move = amt > 0 && awaken(state, e)
  if (move) {
    evs.push({ t: 'fury', uid: e.uid, move: move.name })
    lg(state, e.name + ' впадает в ярость! Следующий приём — «' + move.name + '».', 'bad')
  }
}

export function applyDamageToHero(
  state: GameState,
  amt: number,
  dtype: string,
  evs: GameEvent[],
  opts: Options,
) {
  if (state.phase === 'dead') return
  opts = opts || {}
  // черта «Стойкий к стихиям»: сопротивление урону огнём и холодом
  if ((dtype === 'fire' || dtype === 'cold') && hasFeat(state, 'elemental_tough') && amt > 0) {
    const before = amt
    amt = Math.ceil(amt / 2)
    lg(state, 'Стойкий к стихиям: ' + before + ' → ' + amt + ' (стихийный урон вдвое слабее).', 'sys')
  }
  // «Огненный щит» (v-g): сопротивление уроном холодом. Со «Стойким к стихиям» НЕ
  // складывается — резист один (если черта взята, срабатывает она; иначе щит)
  if (dtype === 'cold' && state.fx.fireShield > 0 && amt > 0 && !hasFeat(state, 'elemental_tough')) {
    const before = amt
    amt = Math.ceil(amt / 2)
    lg(state, 'Огненный щит: ' + before + ' → ' + amt + ' (пламя гасит холод вдвое).', 'sys')
  }
  if (state.cls === 'rogue' && featUnlocked(state, 'uncanny') && !state.fx.ucUsed && amt > 0 && opts.attack) {
    state.fx.ucUsed = true
    const before = amt
    amt = Math.floor(amt / 2)
    evs.push({ t: 'react', name: 'Невероятный уклон' })
    // v=20261214j (правда лога): цифры как у двух стихийных резистов («было → стало»)
    lg(
      state,
      'Невероятный уклон: ' + state.name + ' смягчает удар — ' + before + ' → ' + amt + ' урона.',
      'sys',
    )
  }
  state.hp -= amt
  state.curseDmg = (state.curseDmg || 0) + amt // учёт боли для «лёгкости» (Кровавое проклятие)
  // v=20261215r: hp — промежуточное значение после этого удара (бар героя во время
  // проигрывания: state к моменту плеера уже финален — несколько атак врага подряд)
  evs.push({
    t: 'dmg',
    before: state.hp + amt,
    target: 'hero',
    amt,
    dtype,
    crit: !!opts.crit,
    saved: !!opts.saved,
    hp: state.hp,
  })
  if (state.hp <= 0) heroDies(state, evs, opts.note || '')
}
export function heroDies(state: GameState, evs: GameEvent[], cause: string) {
  if (state.phase === 'dead') return
  setConcentration(state.fx, null, 0)
  if (tryTalismanRevive(state, evs)) return // Талисман бессмертия: воскрешение вместо смерти
  state.hp = 0
  state.phase = 'dead'
  state.deathCause = cause || 'в бою'
  evs.push({ t: 'dead', cause: cause || '' })
  lg(
    state,
    state.name +
      ' пал(а) на этаже «' +
      floorData(state.floor).name +
      '», комната ' +
      roomInFloor(state.room) +
      '.',
    'bad',
  )
}

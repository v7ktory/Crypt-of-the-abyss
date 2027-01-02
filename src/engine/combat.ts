import { tickRoundEffects } from './effects'
import type { GameEvent, GameState, Turn } from './types'
import { ENEMIES } from './data'
import { ri } from './dice'
import { heroMod, hasProp, adaptACBase, hasFeat, lg } from './character'
import { soloHpFor } from './dungeon'

// ─── инициатива и ходы ───
export function beginCombat(state: GameState, evs: GameEvent[]) {
  state.phase = 'combat'
  state.round = 0
  state.adaptAC = adaptACBase(state)
  state.fx.ccLock = false // обездвиживание: не чаще раза за бой
  state.fx.luckUsed = false // «Удача» (свойство оружия): переброс натуральной 1 — раз за бой
  state.flameBlade = false // «Пламенный клинок» гаснет между боями (v=20261215ab): чистый старт
  // инициатива: d20 + ЛОВ у героя (+5 при черте «Бдительный», +2 «Орлиный глаз»); d20 + init у врагов
  const ph =
    ri(state, 1, 20) +
    heroMod(state, 'dex') +
    (hasFeat(state, 'alert') ? 5 : 0) +
    (hasProp(state, 'hawk') ? 2 : 0)
  const queue: Turn[] = [{ who: 'hero', init: ph }]
  state.enemies.forEach((e) => {
    if (e.alive) queue.push({ who: e.uid, init: ri(state, 1, 20) + e.init })
  })
  // сортировка по убыванию; при равенстве герой идёт первым
  queue.sort((a, b) => b.init - a.init || (a.who === 'hero' ? -1 : b.who === 'hero' ? 1 : 0))
  state.turnQueue = queue
  state.turnIdx = -1
  evs.push({
    t: 'combatStart',
    enemies: state.enemies.map((e) => ({
      uid: e.uid,
      name: e.name,
      hp: e.hp,
      maxHp: e.maxHp,
      ac: e.ac,
      boss: e.boss,
      mini: e.mini,
    })),
    init: queue.map((q) => ({ who: q.who, init: q.init })),
  })
  lg(
    state,
    'Бой! Инициатива: ' +
      queue
        .map((q) =>
          q.who === 'hero'
            ? state.name + ' (' + q.init + ')'
            : (state.enemies.find((e) => e.uid === q.who) || { name: '?' }).name + ' (' + q.init + ')',
        )
        .join(' → '),
    'sys',
  )
  advanceTurn(state, evs)
}
export function currentTurn(state: GameState) {
  if (state.phase !== 'combat') return null
  return state.turnQueue[state.turnIdx] || null
}
export function isHeroTurn(state: GameState) {
  const cur = currentTurn(state)
  return !!cur && cur.who === 'hero'
}
export function aliveEnemies(state: GameState) {
  return state.enemies.filter((e) => e.alive)
}

export function advanceTurn(state: GameState, evs: GameEvent[]) {
  if (state.phase !== 'combat') return
  state.turnIdx += 1
  if (state.turnIdx >= state.turnQueue.length) {
    // новый раунд: эффекты начала раунда
    state.round += 1
    state.turnIdx = 0
    state.enemies.forEach((e) => {
      if (!e.alive) return
      const sp = ENEMIES[e.id].special || []
      sp.forEach((s) => {
        if (s.type === 'regen' && !e.regenHit && e.hp > 0 && e.hp < e.maxHp) {
          // Реген 5-15% макс.хп с F4 (часть C 2026-12-14: «троли на любом уровне +2 — пусть
          // регенят 5-15%, рандомайзером; на первом этаже не меняй»). F1-3 (тролль — босс F3) —
          // старая плоская формула. e.maxHp уже масштабирован этажом (scaleFor); ri тратится
          // только в бою с регенерящимся врагом — сид-поток прочих боёв не сдвигается.
          const amt =
            state.floor >= 4
              ? Math.max(1, Math.round((e.maxHp * ri(state, 5, 15)) / 100))
              : Math.max(1, Math.round(s.amt! * soloHpFor(state, e.boss)))
          const before = e.hp
          e.hp = Math.min(e.maxHp, e.hp + amt)
          evs.push({ t: 'heal', before, target: e.uid, amt, hp: e.hp, note: 'регенерация' })
          lg(state, e.name + ': регенерация +' + amt + ' хитов.', 'info')
        }
      })
      e.regenHit = false
      if (e.breathCd > 0) e.breathCd -= 1
      if (e.gazeCd > 0) e.gazeCd -= 1
      if (e.advOn > 0) e.advOn -= 1
    })
    tickRoundEffects(state.fx)
    evs.push({ t: 'round', n: state.round })
    lg(state, '— Раунд ' + state.round + ' —', 'sys')
  }
  const cur = currentTurn(state)
  if (cur && cur.who === 'hero') {
    // паралич/очарование — пропуск хода героя
    if (state.fx.paralysis > 0 || state.fx.charm > 0) {
      const why = state.fx.paralysis > 0 ? 'Парализован' : 'Очарован'
      if (state.fx.paralysis > 0) state.fx.paralysis -= 1
      if (state.fx.charm > 0) state.fx.charm -= 1
      lg(state, why + ': ' + state.name + ' пропускает ход!', 'bad')
      evs.push({ t: 'skip', name: state.name })
      advanceTurn(state, evs)
      return
    }
    heroTurnStartReset(state)
    state.bonusUsed = false
    state.extraAction = false
    state.sneakUsed = false
    state.smitedThisTurn = false
    state.cast2Offered = false // второе заклинание за очко колдовства: предложение свежее
    state.cast2Spent = false
    evs.push({ t: 'turn', who: 'hero' })
    return
  }
  if (cur) evs.push({ t: 'turn', who: 'enemy', uid: cur.who })
}

// сброс одноразовых реакций в начале хода героя
export function heroTurnStartReset(state: GameState) {
  state.fx.cwUsed = false
  state.fx.ucUsed = false
  state.fx.reactor = null
}

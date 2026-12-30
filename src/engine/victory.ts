import { endCombatEffects } from './effects'
import type { GameEvent, GameState, Enemy } from './types'
import { ROOM_BOSS_IN_FLOOR, VAULT_FLOOR, ENEMIES, LOOT } from './data'
import { ri, rollDice, dieStr } from './dice'
import { hasProp, lg, gainXP, checkVictory, healHero } from './character'
import { itemName, gainLootItem, rollLootItem } from './items'
import { roomInFloor } from './dungeon'
import { aliveEnemies } from './combat'
import { grantTalisman } from './talisman'

export function killEnemy(state: GameState, e: Enemy, evs: GameEvent[], lastDmg: number) {
  // v=20261216a: повторное «убийство» невозможно (двойные 'die'/золото/лут/опыт)
  if (!e.alive) return
  const base = ENEMIES[e.id]
  // Стойкость нежити зомби: при 0 хитов спасбросок ТЕЛ (5 + урон), иначе смерть
  const sp = base.special || []
  if (lastDmg != null && sp.some((s) => s.type === 'fortitude')) {
    const dc = 5 + lastDmg
    const roll = ri(state, 1, 20)
    const ok = roll >= dc
    // fort: 1 — маркер «Стойкости нежити» (v=20261216a): UI возвращает бар врага на 1 хит
    evs.push({ t: 'esave', uid: e.uid, ab: 'con', roll, bonus: 0, total: roll, dc, ok, fort: 1 })
    if (ok) {
      e.hp = 1
      lg(
        state,
        e.name +
          ' падает, но всё ещё дёргается — Стойкость нежити (d20=' +
          roll +
          ' против СЛ ' +
          dc +
          ', остался на 1 хите)!',
        'info',
      )
      evs.push({ t: 'fxnote', target: e.uid, text: 'Стойкость нежити: 1 хит!' })
      return
    }
  }
  e.alive = false
  e.hp = 0
  state.kills += 1
  evs.push({ t: 'die', uid: e.uid, name: e.name })
  lg(state, e.name + ' повержен!', 'good')
  if (!e.shadow) gainXP(state, (e.xp != null ? e.xp : base.xp) * (e.mini ? 2 : 1), evs)
  // v=20261214m: тень — без золота; ri НЕ тратится (сид-поток наградных боёв идентичен v-l)
  if (!e.shadow) {
    const g = ri(state, base.gold[0], base.gold[1]) * (e.mini ? 2 : 1)
    // «Алчность» (свойство оружия): +25% золота с убийств
    const gBonus = hasProp(state, 'greed') ? Math.max(1, Math.round(g * 0.25)) : 0
    const gTotal = g + gBonus
    state.gold += gTotal
    state.goldEarned += gTotal
    evs.push({ t: 'gold', amt: gTotal, note: gBonus ? 'алчность +25%' : undefined })
    lg(state, 'Золото: +' + gTotal + (gBonus ? ' (алчность +25%)' : '') + '.', 'loot')
  }
  if (base.boss && !e.shadow) {
    const bg = LOOT.bossGoldBonus * state.floor
    state.gold += bg
    state.goldEarned += bg
    evs.push({ t: 'gold', amt: bg, note: 'сокровища босса' })
  }
  // Талисман бессмертия: босс роняет его с шансом 5% (e.boss — инстанс-флаг, покрывает и asBoss-тролля)
  if (e.boss && !e.shadow && ri(state, 1, 100) <= LOOT.bossTalismanPct) grantTalisman(state, evs)
  // лут с врага: шанс 5–25% (v=20261214m: тень — без дропа, ri не тратится)
  if (!e.shadow) {
    const chance = ri(state, LOOT.enemyDropPct[0], LOOT.enemyDropPct[1])
    if (ri(state, 1, 100) <= chance) {
      const it = rollLootItem(state, base.tier, false)
      const res = gainLootItem(state, it) // кап зелий: излишек → золото за 10% цены
      if (res.converted) {
        evs.push({ t: 'gold', amt: res.gold, note: 'сумка полна зелий' })
      } else {
        evs.push({ t: 'loot', item: it, from: e.name })
        lg(state, 'Добыча с ' + e.name + ': ' + itemName(it) + '!', 'loot')
      }
    }
  }
  // Эрик Пенисов: при обысках с трупа возвращается украденное золото вдвое больше
  // (пасхалка к секретному боссу 2026-12-12 — карманник платит вдвое)
  if (e.id === 'eric_pinsow' && state.ericStolen > 0) {
    const back = state.ericStolen * 2
    state.gold += back
    state.goldEarned += back
    state.ericStolen = 0
    evs.push({ t: 'gold', amt: back, note: 'возврат кражи Эрика' })
    lg(state, 'Обыск с Эрика: украденное золото вернулось вдвое больше — +' + back + '!', 'loot')
  }
  if (e.id === 'ancient_white_dragon') {
    state.dragonSlain = true
    checkVictory(state, evs)
  }
  if (!aliveEnemies(state).length) {
    const bossE = state.enemies.find((x) => x.boss)
    const hunt =
      bossE && state.floor === VAULT_FLOOR && roomInFloor(state.room) === ROOM_BOSS_IN_FLOOR
        ? { name: bossE.name }
        : null
    endCombatVictory(state, evs, hunt)
  }
}

export function endCombatVictory(state: GameState, evs: GameEvent[], hunt?: { name: string } | null) {
  state.phase = 'explore'
  state.roomCleared = true
  state.enemies = []
  state.turnQueue = []
  state.turnIdx = 0
  endCombatEffects(state)
  if (hasProp(state, 'regen')) {
    const r = rollDice(state, '1d4')
    healHero(state, r.total, evs, 'Исцеление ' + dieStr('1d4', r.parts))
  }
  if (hunt) {
    lg(state, 'Могучий враг повержен, но охота продолжается', 'levelup')
    evs.push({ t: 'boss9slain', name: hunt.name })
  } else {
    evs.push({ t: 'victory', room: state.room })
    lg(state, 'Комната очищена. Дверь впереди открывается.', 'good')
  }
}

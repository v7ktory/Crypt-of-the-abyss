import type { GameEvent, GameState } from './types'
import { ENEMIES, SILENT_ETY, BOSS_TAUNTS, THREE_DOORS } from './data'
import { ri, rfloat } from './dice'
import { lg } from './character'
import { newItem, itemName, gainLootItem } from './items'
import {
  enemyType,
  floorData,
  miniBossForFloor,
  classEnemySwap,
  shouldSummonShadow,
  spawnShadow,
  spawnEnemy,
} from './dungeon'
import { beginCombat } from './combat'
import { slotBetGold, slotPrize } from './altar'

export function enterSection(state: GameState): GameEvent[] {
  const evs: GameEvent[] = []
  if (state.phase !== 'explore' || state.roomType !== 'three_doors') {
    evs.push({ t: 'err', msg: 'Здесь нет такой двери.' })
    return evs
  }
  if (state.section && state.section.active) {
    evs.push({ t: 'err', msg: 'Вы уже в секции.' })
    return evs
  }
  if (state.inv.some((i) => i.kind === 'key')) {
    evs.push({ t: 'err', msg: THREE_DOORS.relock })
    return evs
  }
  state.section = {
    active: true,
    len: ri(state, THREE_DOORS.len[0], THREE_DOORS.len[1]),
    idx: 1,
    keyTaken: false,
  }
  if (rfloat(state) < THREE_DOORS.slotChance) {
    state.section.len += 1
    state.section.slotIdx = ri(state, 1, state.section.len - 2)
  }
  lg(state, THREE_DOORS.enter, 'sys')
  evs.push({ t: 'sectionEnter', len: state.section.len })
  sectionSpawn(state, evs)
  return evs
}
// спавн комнаты секции: idx 1..len−2 — бои (slotIdx — Азартный зал, v=20261215s),
// len−1 — мини-босс, len — сундук с ключом
export function sectionSpawn(state: GameState, evs: GameEvent[]) {
  const sec = state.section!
  const fd = floorData(state.floor)
  state.chestOpened = false
  state.fountainUsed = true
  state.merchant = null
  state.vaultLeft = 0
  if (sec.idx === sec.len) {
    // последняя комната: сундук с ключом и открытая дверь-выход
    state.phase = 'explore'
    state.enemies = []
    state.turnQueue = []
    state.turnIdx = 0
    state.roomType = 'keychest'
    state.roomCleared = true
    evs.push({ t: 'sectionRoom', idx: sec.idx, len: sec.len, type: 'keychest' })
    lg(state, 'Конец коридора: в нише тяжёлый сундук, а за ним — открытая дверь обратно в зал.', 'sys')
    return
  }
  if (sec.slotIdx && sec.idx === sec.slotIdx) {
    state.phase = 'explore'
    state.enemies = []
    state.turnQueue = []
    state.turnIdx = 0
    state.roomType = 'slot'
    state.roomCleared = true
    sec.slotBet = slotBetGold(state)
    evs.push({ t: 'sectionRoom', idx: sec.idx, len: sec.len, type: 'slot', slotBet: sec.slotBet })
    lg(state, 'Коридор выводится в низкий зал — в нише стоит каменный автомат с железными барабанами.', 'sys')
    return
  }
  const miniRoom = sec.idx === sec.len - 1
  state.roomType = miniRoom ? 'miniboss' : 'sectioncombat'
  state.roomCleared = false
  if (miniRoom) {
    const mb = spawnEnemy(state, miniBossForFloor(state.floor), false, true)
    state.enemies = [mb]
    lg(
      state,
      '⚔ Коридор выводится в широкий зал — хранитель секции, ' + mb.name + ', преграждает путь!',
      'bad',
    )
    // ri() безусловно (сид-потоки); v=20261213n: хранителю-немому (например, крысе F1) облачко
    // не полагается — только голосовой сигнал
    const text = BOSS_TAUNTS[ri(state, 0, BOSS_TAUNTS.length - 1)]
    const eb = ENEMIES[mb.id]
    const et = enemyType(mb.id)
    if (SILENT_ETY[et]) evs.push({ t: 'bossVoice', uid: mb.uid, etype: et, id: mb.id, size: eb.size })
    else evs.push({ t: 'bossTaunt', uid: mb.uid, name: mb.name, text: text })
  } else {
    const n = fd.n
    const count = ri(state, n[0], n[1])
    state.enemies = []
    for (let i = 0; i < count; i++) {
      state.enemies.push(
        spawnEnemy(state, classEnemySwap(state, fd.roster[ri(state, 0, fd.roster.length - 1)])),
      )
    }
    // v=20261214m «Тень Бездны»: герой тащит → тень к бою секции (без наград)
    if (shouldSummonShadow(state)) state.enemies.push(spawnShadow(state))
  }
  evs.push({ t: 'sectionRoom', idx: sec.idx, len: sec.len, type: state.roomType })
  beginCombat(state, evs)
}
// «Идти дальше» внутри секции: следующая комната (из последней ведёт только выход)
export function sectionAdvance(state: GameState) {
  const evs: GameEvent[] = []
  if (!state.section || !state.section.active) {
    evs.push({ t: 'err', msg: 'Вы не в секции.' })
    return evs
  }
  if (state.phase === 'combat') {
    evs.push({ t: 'err', msg: 'Пока идёт бой — из секции не уйти.' })
    return evs
  }
  if (state.section.idx >= state.section.len) {
    evs.push({ t: 'err', msg: 'Дальше коридора нет: выход — через дверь в зале.' })
    return evs
  }
  state.section.idx += 1
  lg(state, 'Вы идёте глубже по тёмному коридору…', 'sys')
  sectionSpawn(state, evs)
  return evs
}
// выход из секции: только из последней комнаты через открытую дверь (Door_closeE)
export function sectionExit(state: GameState): GameEvent[] {
  const evs: GameEvent[] = []
  if (!state.section || !state.section.active) {
    evs.push({ t: 'err', msg: 'Вы не в секции.' })
    return evs
  }
  if (state.phase === 'combat') {
    evs.push({ t: 'err', msg: 'Пока идёт бой — из секции не уйти.' })
    return evs
  }
  if (state.section.idx !== state.section.len) {
    evs.push({ t: 'err', msg: 'Выходная дверь — в конце коридора.' })
    return evs
  }
  state.section = null
  state.phase = 'explore'
  state.enemies = []
  state.turnQueue = []
  state.turnIdx = 0
  state.roomType = 'three_doors'
  state.roomCleared = true
  lg(state, THREE_DOORS.exit, 'sys')
  evs.push({ t: 'sectionExit' })
  return evs
}
export function openSectionChest(state: GameState): GameEvent[] {
  const evs: GameEvent[] = []
  if (state.roomType !== 'keychest' || !state.section?.active || state.section.idx !== state.section.len) {
    evs.push({ t: 'err', msg: 'Здесь нет сундука.' })
    return evs
  }
  if (state.phase === 'combat') {
    evs.push({ t: 'err', msg: 'В бою до сундука не дойти.' })
    return evs
  }
  if (state.chestOpened) {
    evs.push({ t: 'err', msg: 'Сундук уже пуст.' })
    return evs
  }
  state.chestOpened = true
  state.section.keyTaken = true
  const it = newItem(state, 'key', 'silverkey', 0)
  state.inv.push(it)
  lg(state, THREE_DOORS.keyGot, 'loot')
  evs.push({ t: 'loot', item: it, from: 'сундук секции' })
  const roll = ri(state, 1, 100)
  if (roll <= THREE_DOORS.chestGoldPct) {
    const g = ri(state, THREE_DOORS.chestGold[0], THREE_DOORS.chestGold[1]) * state.floor
    state.gold += g
    state.goldEarned += g
    evs.push({ t: 'gold', amt: g })
    lg(state, 'В сундуке вместе с ключом: +' + g + ' золота.', 'loot')
  } else {
    const gear = slotPrize(state, roll <= THREE_DOORS.chestGoldPct + 30 ? 'common' : 'rare')
    gainLootItem(state, gear)
    evs.push({ t: 'loot', item: gear, from: 'сундук секции' })
    lg(state, 'В сундуке вместе с ключом: ' + itemName(gear) + '!', 'loot')
  }
  if (ri(state, 1, 100) <= THREE_DOORS.chestPotionPct) {
    const pot = newItem(state, 'potion', 'heal', 0)
    const res = gainLootItem(state, pot)
    if (res.converted) {
      evs.push({ t: 'gold', amt: res.gold, note: 'сумка полна зелий' })
    } else {
      evs.push({ t: 'loot', item: pot, from: 'сундук секции' })
      lg(state, 'В сундуке вместе с ключом: ' + itemName(pot) + '!', 'loot')
    }
  }
  return evs
}

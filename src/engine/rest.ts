import { hasFountain } from './roomRules'
import type { WeaponId } from '../content/weapons'
import type { ArmorId } from '../content/armor'
import { clearAfflictions, setConcentration } from './effects'
import type { GameEvent, GameState } from './types'
import { SORC_PTS_CAP, WEAPONS, ARMORS, LOOT } from './data'
import { ri } from './dice'
import { RECOVER_CFG, REST_CD, weaponOf, armorOf, canWearArmor, lg } from './character'
import { newItem, itemName, gainLootItem, attachProps } from './items'

export const SANTA_WEAPONS: Record<GameState['cls'], WeaponId[]> = {
  fighter: ['battleaxe', 'longsword', 'warhammer', 'greataxe'],
  paladin: ['longsword', 'warhammer', 'battleaxe'],
  rogue: ['rapier', 'shortbow', 'dagger'],
  bard: ['rapier', 'shortbow', 'dagger'],
  sorcerer: ['dagger', 'rapier', 'shortbow'],
}
export const SANTA_ARMORS: Record<GameState['cls'], ArmorId[]> = {
  fighter: ['scale', 'chainmail', 'plate'],
  paladin: ['scale', 'chainmail', 'plate'],
  rogue: ['leather', 'studded', 'scale'],
  bard: ['leather', 'studded', 'scale'],
  sorcerer: ['leather', 'studded'],
}
export function santaGift(state: GameState) {
  if (ri(state, 1, 100) > 3) return null // 3% шанс появления (не менялся)
  const wantWeapon = ri(state, 1, 2) === 1 // оружие или броня
  const curW = weaponOf(state),
    curA = armorOf(state)
  const curPlus = wantWeapon ? (curW ? curW.plus || 0 : 0) : curA ? curA.plus || 0 : 0
  let kind, id
  if (wantWeapon) {
    kind = 'weapon'
    const list = SANTA_WEAPONS[state.cls] || SANTA_WEAPONS.fighter
    id = list
      .slice()
      .sort((a, b) => WEAPONS[b].tier - WEAPONS[a].tier || WEAPONS[b].price - WEAPONS[a].price)[0]
  } else {
    kind = 'armor'
    // Дед Мороз не дарит то, что класс носить не умеет (canWearArmor)
    const list = (SANTA_ARMORS[state.cls] || SANTA_ARMORS.fighter).filter((k) => canWearArmor(state, k))
    if (!list.length) return null
    id = list.slice().sort((a, b) => ARMORS[b].base - ARMORS[a].base)[0]
  }
  const rr = ri(state, 1, 100)
  const rar = rr <= 60 ? 'rare' : rr <= 90 ? null : 'unique'
  const plus = curPlus + 1 + (rar ? LOOT.rarityBonus[rar] || 0 : 0)
  const it = newItem(state, kind, id, plus)
  it.rarity = rar
  if (rar) attachProps(state, it)
  state.inv.push(it)
  lg(
    state,
    '🎅 Из метели входит дружественный Дед Мороз и дарит: ' + itemName(it) + '! «С Новым годом, искатель!»',
    'sys',
  )
  return it
}

export function useFountain(state: GameState): GameEvent[] {
  const evs: GameEvent[] = []
  if (state.phase !== 'explore' || !hasFountain(state)) return [{ t: 'err', msg: 'Здесь нет фонтана.' }]
  if (state.fountainUsed) {
    evs.push({ t: 'err', msg: 'Вода фонтана иссякла.' })
    return evs
  }
  state.fountainUsed = true
  longRest(state, evs, 'Фонтан Бездны')
  if (state.cls === 'rogue' && ri(state, 1, 100) <= 50) {
    const pid = state.level >= 10 ? 'healsup' : state.level >= 5 ? 'healgr' : 'heal'
    const it = newItem(state, 'potion', pid, 0)
    const res = gainLootItem(state, it) // кап зелий: излишек → золото за 10% цены
    if (res.converted) {
      evs.push({ t: 'gold', amt: res.gold, note: 'сумка полна зелий' })
    } else {
      evs.push({ t: 'loot', item: it, from: 'фонтан' })
      lg(state, 'Вода фонтана дарует плуту находку: ' + itemName(it) + '!', 'loot')
    }
  }
  return evs
}
// полное восстановление — общий блок для длинного отдыха и привала
export function restoreAll(state: GameState) {
  state.hp = state.maxHp
  state.slotsUsed = [0, 0, 0]
  state.hdSpent = 0
  state.uses.secondwind = true
  state.uses.actionsurge = true
  state.uses.quicken = true
  state.uses.flameblade = 2 // «Пламенный клинок»: заряды восстановлены (v=20261215ab: 2 за привал)
  state.biLeft = state.biMax
  state.lolLeft = 5 * state.level
  state.recoverLeft = RECOVER_CFG[state.cls].uses
  state.sorcPtsMax = state.level >= 2 ? Math.min(state.level, SORC_PTS_CAP) : 0
  state.sorcPts = state.sorcPtsMax
  state.cast2Offered = false
  state.cast2Spent = false // предложение второго заклинания свежее
  clearAfflictions(state.fx)
  setConcentration(state.fx, null, 0)
}
export function longRest(state: GameState, evs: GameEvent[], note: string) {
  restoreAll(state)
  state.lastRestRoom = -99 // длинный отдых сбрасывает таймер привала
  lg(
    state,
    (note || 'Длинный отдых') + ': хиты, ячейки, кости хитов и способности восстановлены полностью.',
    'heal',
  )
  evs.push({ t: 'longrest' })
}
export function restCooldown(state: GameState) {
  return state.lastRestRoom == null ? 0 : Math.max(0, REST_CD - (state.room - state.lastRestRoom))
}

export function shortRest(state: GameState, spend?: number): GameEvent[] {
  const evs: GameEvent[] = []
  if (state.phase === 'combat') {
    evs.push({ t: 'err', msg: 'Нельзя отдыхать в бою.' })
    return evs
  }
  if (state.phase === 'dead') return evs
  const left = restCooldown(state)
  if (left > 0) {
    evs.push({
      t: 'err',
      msg: 'Привал доступен раз в ' + REST_CD + ' комнаты — ещё ' + left + '.',
    })
    return evs
  }
  restoreAll(state)
  state.lastRestRoom = state.room // таймер привала отсчитывается от этой комнаты
  lg(
    state,
    'Привал: хиты, ячейки, кости хитов и способности восстановлены полностью — раз в ' +
      REST_CD +
      ' комнаты.',
    'heal',
  )
  // 🎅 3% шанс на привале: Дед Мороз дарит предмет под класс (лучше текущего на +1 чар;
  // редкости 60/30/10 — v=20261215ac, подробности в santaGift)
  const gift = santaGift(state)
  if (gift) evs.push({ t: 'santa', item: gift })
  return evs
}

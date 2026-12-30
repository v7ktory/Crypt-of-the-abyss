import { canVisitTavern, VAULT_CHESTS } from './roomRules'
import type { GameEvent, GameState } from './types'
import { ROOMS_PER_FLOOR, ROOM_SANCTUARY_IN_FLOOR, VAULT_FLOOR, TAVERN_PICKER } from './data'
import { lg } from './character'
import { makeMerchant } from './merchant'
import { longRest } from './rest'
import { enterRoom } from './roomEntry'

// «В город»: сохранить игру в сокровищнице (этаж 15, комната 150) и идти на поздравления
export function toCity(state: GameState): GameEvent[] {
  const evs: GameEvent[] = []
  if (!state.won || state.phase !== 'explore') return [{ t: 'err', msg: 'Сначала одержите победу.' }]
  state.room = (VAULT_FLOOR - 1) * ROOMS_PER_FLOOR + ROOM_SANCTUARY_IN_FLOOR // комната 150 (этаж 15)
  state.floor = VAULT_FLOOR
  state.roomType = 'vault'
  state.vaultLeft = 0
  state.vaultChests = VAULT_CHESTS
  state.section = null
  state.fleeStash = null
  state.enemies = []
  state.turnQueue = []
  state.turnIdx = 0
  state.phase = 'explore'
  state.roomCleared = true
  state.merchant = null
  evs.push({ t: 'toCity' })
  lg(state, 'Спуск от подземелья в город. Факелы, голоса, запах свежего хлеба…', 'levelup')
  return evs
}

export function tavernEnter(state: GameState): GameEvent[] {
  const evs: GameEvent[] = []
  if (!canVisitTavern(state)) return [{ t: 'err', msg: 'Сейчас таверна недоступна.' }]
  state.phase = 'explore'
  state.enemies = []
  state.turnQueue = []
  state.turnIdx = 0
  longRest(state, evs, 'Таверна') // полное восстановление + сброс таймера привала
  makeMerchant(state)
  lg(
    state,
    'Таверна: тёплый очаг и полное восстановление. Торговец здесь всегда. «Вернуться в подземелье» — выбрать этаж.',
    'heal',
  )
  evs.push({ t: 'tavern', mode: 'rest' })
  return evs
}
// этажи для пикера: 20, 25, 30, … ≤ deepestFloor (v=20261214d: от 20 — 15-й финальный)
export function floorPickerOptions(state: GameState) {
  const out = []
  const top = state.deepestFloor || state.floor
  for (let n = TAVERN_PICKER.from; n <= top; n += TAVERN_PICKER.step) out.push(n)
  return out
}
// прыжок на этаж (пикер таверны): начало выбранного этажа, монстры восстанавливаются
// (свежий спавн), секция трёх дверей сбрасывается
export function jumpToFloor(state: GameState, n: number): GameEvent[] {
  const evs: GameEvent[] = []
  if (!canVisitTavern(state) || !floorPickerOptions(state).includes(n)) {
    return [{ t: 'err', msg: 'Этот этаж недоступен.' }]
  }
  state.room = (n - 1) * ROOMS_PER_FLOOR
  state.floor = n
  state.section = null
  state.fleeStash = null
  state.enemies = []
  state.turnQueue = []
  state.turnIdx = 0
  state.phase = 'explore'
  state.roomCleared = false
  state.roomType = null
  state.chestOpened = false
  state.fountainUsed = false
  state.merchant = null
  state.vaultLeft = 0
  state.curse = { streak: 0, pending: false }
  state.curseHist = []
  state.curseDmg = 0
  evs.push({ t: 'jump', floor: n })
  evs.push.apply(evs, enterRoom(state))
  return evs
}

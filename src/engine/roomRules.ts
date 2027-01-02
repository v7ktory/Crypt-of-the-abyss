import { ROOMS_PER_FLOOR } from './data'
import type { GameState } from './types'

export function roomInFloor(n: number) {
  return ((n - 1) % ROOMS_PER_FLOOR) + 1
}

export const VAULT_CHESTS = 3

export function hasFountain(state: GameState) {
  return state.roomType === 'fountain' || state.roomType === 'sanctuary' || state.roomType === 'vault'
}

export function tavernFloor(floor: number) {
  return floor >= 20 && floor % 10 === 0
}

export function canVisitTavern(state: GameState) {
  return state.phase === 'explore' && !state.section?.active && tavernFloor(state.floor)
}

const discoveries = [
  { kind: 'barrel', name: 'Старая бочка', action: 'Разбить бочку', min: 1, max: 3 },
  { kind: 'cache', name: 'Тайник под плитой', action: 'Сдвинуть плиту', min: 3, max: 6 },
  { kind: 'tomb', name: 'Древний саркофаг', action: 'Вскрыть саркофаг', min: 7, max: 11 },
] as const

export function discoveryIn(s: GameState) {
  // После отступления предыдущий зал служит только убежищем.
  if (
    s.phase !== 'explore' ||
    !s.roomCleared ||
    s.roomType !== 'combat' ||
    s.room < 1 ||
    s.chestOpened ||
    s.fleeStash ||
    s.section?.active ||
    s.enemies.length
  )
    return
  const slot = roomInFloor(s.room)
  if (slot > 7 || slot % 2 === 0) return
  // Положение находок меняется от этажа к этажу. Просмотр не расходует броски.
  const entry = discoveries[((slot - 1) / 2 + s.floor - 1) % discoveries.length]
  const tier = Math.min(4, Math.floor((s.floor - 1) / 4))
  return {
    ...entry,
    min: entry.min + tier,
    max: entry.max + tier,
    spent: s.searchedRooms?.[s.room],
    trap: entry.kind === 'tomb' ? { dc: 12 + tier, damage: 3 + tier, salvage: 2 + tier } : undefined,
  }
}

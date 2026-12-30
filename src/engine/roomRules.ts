import type { GameState } from './types'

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

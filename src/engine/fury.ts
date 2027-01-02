import { ROOM_BOSS_IN_FLOOR } from './data'
import { roomInFloor } from './dungeon'
import { FURY } from '../content/fury'
import type { Enemy, GameState } from './types'

// Встречаются обычные монстры с boss=true. Страж всегда первый в своём зале.
export function furyMove(state: GameState, enemy: Enemy) {
  if (!enemy.boss || enemy.shadow || enemy.mini || state.enemies[0] !== enemy) return
  // Возврат после побега записан как обычная боевая комната.
  const back =
    state.roomType === 'combat' &&
    (roomInFloor(state.room) === ROOM_BOSS_IN_FLOOR || enemy.id === 'eric_pinsow')
  if (!back && state.roomType !== 'boss' && state.roomType !== 'secret') return
  if (Object.hasOwn(FURY, enemy.id)) return FURY[enemy.id as keyof typeof FURY]
}

export function awaken(state: GameState, enemy: Enemy) {
  if (!enemy.alive || enemy.hp <= 0 || enemy.hp * 2 > enemy.maxHp || enemy.furyCd !== undefined) return
  const move = furyMove(state, enemy)
  if (move) enemy.furyCd = 0
  return move
}

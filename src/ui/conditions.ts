import type { Enemy, GameState } from '../engine/types'
import type { Condition } from '../renderer/condition-art'

export function heroConditions(fx: GameState['fx']): Condition[] {
  const active: Condition[] = []
  if (fx.bless > 0) active.push('blessing')
  if (fx.fireShield > 0) active.push('fireShield')
  if (fx.shieldBuff > 0) active.push('shield')
  if (fx.acSof > 0) active.push('faith')
  if (fx.poison > 0) active.push('poison')
  if (fx.curse > 0) active.push('curse')
  if (fx.charm > 0) active.push('charm')
  if (fx.paralysis > 0) active.push('paralysis')
  return active
}
export function enemyConditions(enemy: Enemy): Condition[] {
  const active: Condition[] = []
  if (enemy.alive && enemy.curse) active.push('blood')
  if (enemy.alive && enemy.paralyzed) active.push('paralysis')
  return active
}

// Паралич и очарование могут уже закончиться в результате той же команды.
// До завершения показа пропуска хода источником служит событие.
export function affliction(name: string): Condition | undefined {
  switch (name) {
    case 'Паралич':
    case 'Скован взглядом':
    case 'Ошеломляющий крик':
    case 'Гадкий трюк':
      return 'paralysis'
    case 'Очарован':
      return 'charm'
    case 'Яд':
      return 'poison'
    case 'Проклятие':
      return 'curse'
  }
}

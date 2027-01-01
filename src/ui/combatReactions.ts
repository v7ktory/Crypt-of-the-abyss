import { SHIELDS } from '../content/armor'
import { ENEMIES } from '../content/bestiary'
import { WEAPONS } from '../content/weapons'
import { hasFeat, oddOf, weaponOf } from '../engine/character'
import type { GameEvent, GameState } from '../engine/types'
import type { Defense, Impact } from '../renderer/reaction-motion'

export type AttackEvent = Extract<GameEvent, { t: 'atk' | 'eatk' }>
type Damage = Extract<GameEvent, { t: 'dmg' | 'heal' }>

const shields = new Set(['bandit', 'skeleton', 'goblin', 'hobgoblin', 'deathknight', 'rustedbaron'])
const armed = new Set([...shields, 'orc', 'firegiant', 'eric_pinsow', 'marilith', 'pitfiend'])
export const defenseLabel = { miss: 'мимо', block: 'блок', parry: 'парирование', dodge: 'уклонение' }

// Только постановка уже состоявшегося промаха. Не приписываем щиту
// критический провал, попадание в двойника или сработавшее Колкое слово.
export function defenseFor(ev: AttackEvent, state: GameState): Defense | undefined {
  if (ev.res !== 'miss') return
  const gap = ev.ac - ev.total
  if (ev.roll === 1 || gap <= 0) return 'miss'
  if (ev.t === 'atk') {
    if (ev.spell) return 'miss'
    const id = state.enemies.find((e) => e.uid === ev.target)?.id
    if (id && gap <= 2 && shields.has(id)) return 'block'
    if (id && gap <= 3 && !ev.ranged && armed.has(id)) return 'parry'
  } else {
    if (ev.deflected || ev.cw >= gap) return 'miss'
    const shield = oddOf(state, 'shield')
    if (shield && gap <= SHIELDS[shield.id].ac + shield.plus) return 'block'
    const weapon = weaponOf(state)
    const melee = !ev.ranged && state.enemies.find((e) => e.uid === ev.uid)?.id !== 'sirena'
    if (melee && gap <= 3 && weapon && !WEAPONS[weapon.id].ranged) return 'parry'
  }
  return 'dodge'
}

export function impactFor(ev: Damage, state: GameState): Impact {
  if (ev.note === 'иммунитет') return 'immune'
  if (ev.amt <= 0) return 'none'
  const enemy = state.enemies.find((e) => e.uid === ev.target)
  const element = ev.dtype
  const resisted = enemy
    ? element && ENEMIES[enemy.id].resist?.includes(element)
    : (element === 'cold' && state.fx.fireShield > 0) ||
      ((element === 'fire' || element === 'cold') && hasFeat(state, 'elemental_tough'))
  if (resisted) return 'resisted'
  if (ev.crit) return 'critical'
  const max = enemy?.maxHp ?? state.maxHp
  return ev.amt >= 12 || ev.amt >= max / 4 ? 'heavy' : 'light'
}

import { Engine } from './rules'
import type { GameState, Enemy } from './types'
// Enumerate the same modifiers as heroAttackOnce, without touching either die.
export function odds(s: GameState, e: Enemy) {
  const bonus = Engine.heroAttackBonus(s) - (s.fx.curse ? 2 : 0) - (s.fx.poison ? 2 : 0)
  const advantage = s.fx.advNext || s.fx.hidden || e.advOn > 0
  const props = s.inv.find((it) => it.uid === s.eq.weapon)?.props
  const luck = props?.includes('luck') && !s.fx.luckUsed
  const crit = props?.includes('keen') ? 19 : 20
  const bless = s.fx.bless ? 4 : 1,
    die = s.fx.biHeld === 'd8' ? 8 : s.fx.biHeld ? 6 : 1
  let result = 0
  for (let b = 1; b <= bless; b++)
    for (let d = 1; d <= die; d++) {
      const threshold = Math.min(crit, Math.max(2, e.ac - bonus - (bless > 1 ? b : 0) - (die > 1 ? d : 0)))
      const single = (21 - threshold) / 20
      result += 1 - (1 - single) ** (advantage ? 2 : 1) + (luck ? single / (advantage ? 400 : 20) : 0)
    }
  return result / (bless * die)
}

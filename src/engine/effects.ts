import { SPELLS } from '../content/spells'
import type { GameState } from './types'

type Effects = GameState['fx']

// В сейвах v1 длительность хранится и у концентрации, и у отдельных бонусов.
// У всех активных бонусов один источник длительности — concLeft.
export function setConcentration(fx: Effects, id: string | null, rounds: number) {
  const spell = id && Object.hasOwn(SPELLS, id) ? SPELLS[id] : undefined
  const remaining = spell?.conc ? Math.max(0, Math.min(rounds, spell.conc)) : 0
  fx.concSpell = remaining ? id : null
  fx.concLeft = remaining
  const eff = spell?.eff
  fx.bless = eff?.bless ? remaining : 0
  fx.favor = eff?.favor ? remaining : 0
  fx.acSof = eff?.acBonus ? remaining : 0
  fx.invis = eff?.invis ? remaining : 0
  fx.fireShield = eff?.fireShield ? remaining : 0
}

export function tickRoundEffects(fx: Effects) {
  if (fx.poison > 0) fx.poison--
  if (fx.curse > 0) fx.curse--
  if (fx.concLeft > 0) setConcentration(fx, fx.concSpell, fx.concLeft - 1)
}

export function clearAfflictions(fx: Effects) {
  fx.poison = 0
  fx.curse = 0
  fx.paralysis = 0
  fx.charm = 0
}

// Победа и отступление завершают эффекты «до конца боя».
// У заклинаний на несколько раундов отдельный срок действия.
export function endCombatEffects(state: GameState) {
  clearAfflictions(state.fx)
  state.fx.shieldBuff = 0
  state.flameBlade = false
  state.fx.reactor = null
}

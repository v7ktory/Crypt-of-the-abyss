import type { HeroClass } from '../engine/types'

// Первый удар задаёт характер класса. Следующий продолжает движение
// с другой стороны. Счётчик живёт столько же, сколько модель на сцене.
export const strikes = {
  fighter: ['sweep', 'rise', 'overhead'],
  paladin: ['overhead', 'thrust', 'sweep'],
  rogue: ['thrust', 'rise', 'sweep'],
  bard: ['thrust', 'sweep', 'rise'],
  sorcerer: ['sweep', 'thrust', 'overhead'],
} as const satisfies Record<HeroClass, readonly string[]>
export type Strike = (typeof strikes)[HeroClass][number]
const sequence = new WeakMap<Element, number>()

export function nextStrike(root: Element | null, cls: HeroClass): Strike {
  const moves = strikes[cls]
  if (!root) return moves[0]
  const index = sequence.get(root) ?? 0
  sequence.set(root, (index + 1) % moves.length)
  return moves[index]
}

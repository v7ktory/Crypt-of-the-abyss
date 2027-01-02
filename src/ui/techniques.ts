import type { GameEvent } from '../engine/types'
import type { SpellId } from '../content/spells'

const skills = [
  'secondwind',
  'actionsurge',
  'flameblade',
  'hide',
  'disengage',
  'layonhands',
  'inspiration',
  'recover',
  'melt',
  'quicken',
] as const
const selfSpells = [
  'healingword',
  'curewounds',
  'bless',
  'shieldoffaith',
  'divinefavor',
  'invisibility',
  'mistystep',
] as const satisfies readonly SpellId[]
const techniques = [...skills, ...selfSpells] as const
export type Invocation = {
  t: 'invoke'
  id: (typeof techniques)[number]
  overlap?: 'heal' | 'fxnote'
}

// События урона и защитных чар уже содержат sid. Для навыков и прочих
// заклинаний сохраняем ID команды только в очереди показа.
export function withInvocation(id: string | undefined, events: GameEvent[]): (GameEvent | Invocation)[] {
  const technique = techniques.find((key) => key === id)
  if (!technique || !events.length || events.some((e) => e.t === 'err')) return events
  const i = events.findIndex((e) => e.t !== 'slot' && e.t !== 'cast2')
  const index = i < 0 ? events.length : i
  const next = events[index]?.t
  const overlap = next === 'heal' || next === 'fxnote' ? next : undefined
  return [...events.slice(0, index), { t: 'invoke', id: technique, overlap }, ...events.slice(index)]
}

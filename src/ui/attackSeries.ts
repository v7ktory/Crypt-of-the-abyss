import type { PresentationEvent } from './roomActions'
import type { ComboStep } from '../renderer/melee'

// Серия ограничена одной командой. Между ударами могут пройти несколько
// порций урона, лечение от вампиризма, реакция или спасбросок.
export function attackSeries(events: readonly PresentationEvent[]) {
  const steps: (ComboStep | undefined)[] = []
  let previous: { index: number; actor: 'hero' | number; target: 'hero' | number } | undefined
  events.forEach((event, index) => {
    if (event.t !== 'atk' && event.t !== 'eatk') {
      if (!['dmg', 'heal', 'react', 'save', 'esave', 'status'].includes(event.t)) previous = undefined
      return
    }
    if (event.ranged || (event.t === 'atk' && event.spell)) {
      previous = undefined
      return
    }
    const actor = event.t === 'atk' ? 'hero' : event.uid
    const target = event.t === 'atk' ? event.target : 'hero'
    if (previous && actor === previous.actor && target === previous.target) {
      const i = previous.index
      const hit = steps[i]?.hit ?? 0
      steps[i] = { hit, more: true }
      steps[index] = { hit: hit + 1, more: false }
    }
    previous = { index, actor, target }
  })
  return steps
}

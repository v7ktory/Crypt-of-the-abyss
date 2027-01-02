import { describe, it, expect } from 'vitest'
import type { GameEvent } from '../../src/engine/types'
import { withInvocation } from '../../src/ui/techniques'

describe('Очередь способностей', () => {
  it('не показывает отказы и не дублирует боевую магию', () => {
    const error: GameEvent[] = [{ t: 'err', msg: 'Нет заряда' }]
    expect(withInvocation('flameblade', error)).toBe(error)
    expect(withInvocation('hide', [])).toEqual([])
    const slot: GameEvent[] = [{ t: 'slot', used: 1 }]
    for (const id of ['shield', 'mirrorimage', 'fireball', 'abysschains', undefined])
      expect(withInvocation(id, slot)).toBe(slot)
  })
  it('совмещает жест с лечением после оплаты второго заклинания, не меняя события', () => {
    const cost: GameEvent[] = [
      { t: 'slot', used: 1 },
      { t: 'cast2', left: 0 },
    ]
    const heal: GameEvent = { t: 'heal', target: 'hero', before: 7, hp: 11, amt: 4, note: 'Свиток' }
    const events = [...cost, heal]
    expect(withInvocation('curewounds', events)).toEqual([
      ...cost,
      { t: 'invoke', id: 'curewounds', overlap: 'heal' },
      heal,
    ])
    expect(events).toEqual([...cost, heal])
    expect(withInvocation('bless', cost)).toEqual([...cost, { t: 'invoke', id: 'bless' }])
  })
  it('определяет жест по команде независимо от подписи', () => {
    const note: GameEvent = { t: 'fxnote', target: 'hero', text: 'Произвольная подпись' }
    expect(withInvocation('quicken', [note])).toEqual([
      { t: 'invoke', id: 'quicken', overlap: 'fxnote' },
      note,
    ])
  })
})

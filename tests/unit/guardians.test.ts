import { expect, test } from 'vitest'
import { FLOORS, ABYSS_BANDS } from '../../src/content/floors'
import { guardians, guardianFor } from '../../src/renderer/bestiary/guardians'
import { presentationOrder, type PresentationEvent } from '../../src/ui/roomActions'

test('у всех стражей этажей и Эрика есть собственные знаки и стойки', () => {
  const ids = new Set([...FLOORS.map((f) => f.boss), ...ABYSS_BANDS.flatMap((b) => b.bosses), 'eric_pinsow'])
  expect(new Set(Object.keys(guardians))).toEqual(ids)
  const profiles = Object.values(guardians)
  expect(new Set(profiles.map((p) => p.glyph)).size).toBe(ids.size)
  expect(new Set(profiles.map((p) => p.stance.join())).size).toBe(ids.size)
})
test('особые эффекты зависят от роли, тени и обычные монстры их не получают', () => {
  const troll = { id: 'troll', boss: false, mini: false }
  expect(guardianFor(troll)).toBeUndefined()
  expect(guardianFor({ ...troll, boss: true })).toBe(guardians.troll)
  expect(guardianFor({ ...troll, boss: true, shadow: 1 })).toBeUndefined()
  expect(guardianFor({ ...troll, id: 'rat', mini: true })).toBeDefined()
})
test('зал хранителя появляется до реплики или рыка без изменения очереди движка', () => {
  const room: PresentationEvent = { t: 'sectionRoom', type: 'miniboss', idx: 3, len: 4 }
  const turn: PresentationEvent = { t: 'turn', who: 'hero', uid: 'hero' }
  const cues: PresentationEvent[] = [
    { t: 'bossTaunt', uid: 2, name: 'Хранитель', text: 'Стой!' },
    { t: 'bossVoice', uid: 2, id: 'rat', size: 1, etype: 'beast' },
  ]
  for (const cue of cues) {
    const events = [cue, room, turn]
    const ordered = presentationOrder(events)
    expect(ordered).toEqual([room, cue, turn])
    expect(events).toEqual([cue, room, turn])
    expect(presentationOrder(ordered)).toBe(ordered)
  }
})

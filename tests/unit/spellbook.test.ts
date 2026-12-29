import { expect, it } from 'vitest'
import { parseRun } from '../../src/persistence/schema'
import { spellOptions } from '../../src/ui/combatOptions'
import { spellbookView } from '../../src/ui/spellbookView'
import fighter from '../fixtures/fighter.json'

it.each(['fighter', 'paladin', 'rogue', 'bard', 'sorcerer'] as const)(
  'книга и быстрые кнопки предлагают одинаковые заклинания для класса %s',
  (cls) => {
    const s = parseRun(structuredClone(fighter))
    s.cls = cls
    for (const level of [1, 3, 5, 8]) {
      s.level = level
      s.slotsUsed = level === 5 ? [4, 3, 1] : [0, 0, 0]
      const before = structuredClone(s)
      const book = spellbookView(s, false)
      const spells = book.circles.flatMap((c) => c.spells)
      expect(spells.filter((sp) => sp.enabled).map((sp) => sp.id)).toEqual(
        spellOptions(s)
          .filter((sp) => !sp.note)
          .map((sp) => sp.id),
      )
      expect(
        spellbookView(s, true)
          .circles.flatMap((c) => c.spells)
          .some((sp) => sp.enabled),
      ).toBe(false)
      expect(s).toEqual(before)
    }
  },
)

it('книга показывает будущие круги, текущие ячейки и усиление лечения барда', () => {
  const s = parseRun(structuredClone(fighter))
  s.cls = 'bard'
  s.slotsUsed = [1, 0, 0]
  const book = spellbookView(s, false)
  expect(book.circles.map((c) => c.locked)).toEqual([false, false, true, true])
  expect(book.circles[1].slots).toEqual({ left: 1, total: 2 })
  s.level = 6
  const healing = spellbookView(s, false).circles[1].spells.find((sp) => sp.id === 'healingword')
  expect(healing?.healing?.dice).toBe('2d4')
  expect(book.circles[1].slots?.total).toBe(2)
})

it('при втором заклинании резервирует очко и блокирует заговоры', () => {
  const s = parseRun(structuredClone(fighter))
  s.cls = 'sorcerer'
  s.cast2On = s.cast2Offered = true
  s.level = 5
  s.sorcPts = 1
  const book = spellbookView(s, false)
  expect(book.available).toBe(0)
  expect(book.circles[0].spells[0].enabled).toBe(false)
  expect(book.circles[1].spells.some((sp) => sp.enabled)).toBe(true)
})

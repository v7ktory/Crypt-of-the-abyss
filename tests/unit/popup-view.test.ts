import { expect, it, vi } from 'vitest'
import { Engine } from '../../src/engine/rules'
import { parseRun } from '../../src/persistence/schema'
import { enemyRows } from '../../src/ui/enemyInfo'
import { abilityRows, itemRows, wagerRows, wagerSlots } from '../../src/ui/popupView'
import { abilityOptions } from '../../src/ui/combatOptions'
import fighter from '../fixtures/fighter.json'

const encounter = () => parseRun(structuredClone(fighter))

it('keeps individual potion UIDs, separates scrolls and never mutates the run when building menus', () => {
  const s = encounter()
  const scroll = Engine.newItem(s, 'scroll', 'scrollcure', 0)
  const second = Engine.newItem(s, 'potion', 'heal', 0)
  s.inv.push(scroll, second)
  const before = structuredClone(s)
  const drink = vi.fn()
  const read = vi.fn()
  const rows = itemRows(s, drink, read)
  expect(rows.map((r) => r.tag)).toEqual(['БОНУС', 'БОНУС', 'ДЕЙСТВИЕ'])
  expect(drink).not.toHaveBeenCalled()
  expect(read).not.toHaveBeenCalled()
  rows[1].activate?.()
  rows[2].activate?.()
  expect(drink).toHaveBeenCalledExactlyOnceWith(second.uid)
  expect(read).toHaveBeenCalledExactlyOnceWith(scroll.uid)
  expect(s).toEqual(before)
  s.bonusUsed = true
  expect(itemRows(s, drink, read).map((r) => r.disabled)).toEqual([true, true, false])
  s.inv = []
  const empty = itemRows(s, drink, read)
  expect(empty).toHaveLength(1)
  expect(empty[0].activate).toBeUndefined()
})

it('shares bonus restrictions with shortcuts and leaves smite on its own button', () => {
  const s = encounter()
  s.bonusUsed = true
  const activate = vi.fn()
  const rows = abilityRows(abilityOptions(s, false), activate)
  expect(rows.find((r) => r.label.includes('Второе дыхание'))?.disabled).toBe(true)
  s.cls = 'paladin'
  expect(abilityRows(abilityOptions(s, false), activate).some((r) => r.label.includes('кара'))).toBe(false)
})

it('offers only equipped slots for a wager and does not place one on open', () => {
  const s = encounter()
  s.eq.armor = null
  const bet = vi.fn()
  const rows = wagerRows(s, bet)
  expect(wagerSlots(s)).toEqual(['weapon', 'shield'])
  expect(rows).toHaveLength(2)
  expect(bet).not.toHaveBeenCalled()
  rows[1].activate?.()
  expect(bet).toHaveBeenCalledExactlyOnceWith('shield')
})

it('reports real attacks or the shadow caster spell, without XP or action buttons for a shadow', () => {
  const enemy = encounter().enemies[0]
  expect(enemyRows(enemy)[0].desc).toContain('Опыт')
  expect(enemyRows(enemy)[1].desc).toContain('Урон')
  const rows = enemyRows({
    ...enemy,
    caster: 1,
    shadow: 1,
    spell: { name: 'Мрак', t: 'cold', save: 'dex', dice: '2d6', dc: 12 },
    curse: { atk: 2, dmg: 3 },
  })
  expect(rows[0].desc).not.toContain('Опыт')
  expect(rows[1]).toMatchObject({ label: '✦ Мрак', tag: '2d6 · СЛ 12' })
  expect(rows[2].desc).toContain('+2 к атаке')
  expect(rows.every((r) => !r.activate)).toBe(true)
})

import { expect, it } from 'vitest'
import { dispatch, type Command } from '../../src/engine/dispatch'
import { Engine } from '../../src/engine/rules'
import { parseRun } from '../../src/persistence/schema'
import { spellNote } from '../../src/ui/combatOptions'
import fighter from '../fixtures/fighter.json'

it('до отказа от второго заклинания обычные действия не меняют поход', () => {
  const s = parseRun(structuredClone(fighter))
  s.cls = 'sorcerer'
  s.level = 5
  s.room = 4
  s.cast2On = s.cast2Offered = true
  s.sorcPts = s.sorcPtsMax = 3
  const commands: Command[] = [
    { type: 'playerAttack', args: [{}] },
    { type: 'useAbility', args: ['quicken'] },
    { type: 'usePotion', args: [s.inv.find((i) => i.kind === 'potion')!.uid] },
    { type: 'flee', args: [] },
  ]
  const before = structuredClone(s)
  for (const command of commands) {
    expect(dispatch(s, command).events).toMatchObject([{ t: 'err' }])
    expect(s).toEqual(before)
  }
  dispatch(s, { type: 'endHeroTurn', args: [] })
  expect(s.cast2Offered).toBe(false)
  expect(s.sorcPts).toBe(3)
  expect(Engine.isHeroTurn(s)).toBe(false)
})

it('свиток у воина сгорает только после успешного лечения и не требует ячеек', () => {
  const s = parseRun(structuredClone(fighter))
  const scroll = Engine.newItem(s, 'scroll', 'scrollcure', 0)
  s.inv.push(scroll, Engine.newItem(s, 'potion', 'heal', 0))
  s.hp = 1
  s.turnIdx = 1
  const read: Command = { type: 'useScroll', args: [scroll.uid] }
  const before = structuredClone(s)
  expect(dispatch(s, read).events).toMatchObject([{ t: 'err' }])
  expect(s).toEqual(before)

  s.turnIdx = 0
  dispatch(s, read)
  expect(s.hp).toBeGreaterThan(1)
  expect(s.inv).toEqual(before.inv.filter((i) => i.uid !== scroll.uid))
  expect(s.slotsUsed).toEqual(before.slotsUsed)
  expect(Engine.isHeroTurn(s)).toBe(false)
})

it('Щит использует последнюю ячейку старшего круга и оставляет основное действие', () => {
  const s = parseRun(structuredClone(fighter))
  s.cls = 'sorcerer'
  s.level = 5
  s.slotsUsed = [4, 3, 1]
  expect(spellNote(s, 'shield')).toBe('')
  const { events } = dispatch(s, { type: 'castSpell', args: ['shield', {}] })
  expect(events).toContainEqual({ t: 'slot', used: 3 })
  expect(s.slotsUsed).toEqual([4, 3, 2])
  expect(spellNote(s, 'shield')).toBe('Ячеек заклинаний нет')
  expect(s.bonusUsed).toBe(true)
  expect(Engine.isHeroTurn(s)).toBe(true)
})

it('Всплеск действий оставляет ход ровно на одну дополнительную атаку', () => {
  const s = parseRun(structuredClone(fighter))
  s.level = 5
  for (const enemy of s.enemies) enemy.hp = enemy.maxHp = 300
  dispatch(s, { type: 'useAbility', args: ['actionsurge'] })
  const attack: Command = { type: 'playerAttack', args: [{}] }
  expect(dispatch(s, attack).events).toContainEqual({ t: 'extraTurn' })
  expect(Engine.isHeroTurn(s)).toBe(true)
  expect(s.extraAction).toBe(false)
  dispatch(s, attack)
  expect(Engine.isHeroTurn(s)).toBe(false)
})

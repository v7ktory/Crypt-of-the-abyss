import { expect, it } from 'vitest'
import { guardHeroTurn, retreatError } from '../../src/engine/heroTurn'
import { odds } from '../../src/engine/odds'
import { parseRun } from '../../src/persistence/schema'
import { combatControls } from '../../src/ui/combatControls'
import fighter from '../fixtures/fighter.json'

const panel = { busy: false, finishingCombat: false, targetUid: null, smiteOn: false }
const encounter = () => parseRun(structuredClone(fighter))

it('previews the selected living target without changing the combat or rolling dice', () => {
  const s = encounter()
  const before = structuredClone(s)
  for (const enemy of s.enemies) {
    const view = combatControls(s, { ...panel, targetUid: enemy.uid })
    expect(view.canAttack).toBe(true)
    expect(view.hint).toContain(enemy.name)
    expect(view.chance).toBe(Math.round(100 * odds(s, enemy)) + '%')
    expect(view.attackLabel).toContain(view.chance)
  }
  expect(s).toEqual(before)
  s.enemies[0].alive = false
  expect(combatControls(s, { ...panel, targetUid: s.enemies[0].uid })).toMatchObject({
    canAttack: false,
    chance: '',
  })
  s.eq.weapon = null
  expect(combatControls(s, panel)).toMatchObject({ canAttack: true, weapon: 'Без оружия' })
})

it('shares retreat restrictions with the engine, including the one-way corridor', () => {
  const s = encounter()
  expect(combatControls(s, panel).canFlee).toBe(false)
  s.room = 3
  expect(combatControls(s, panel).canFlee).toBe(true)
  s.section = { active: true, idx: 1, len: 3, keyTaken: false }
  expect(combatControls(s, panel)).toMatchObject({
    canFlee: false,
    retreat: retreatError(s),
    canAttack: true,
  })
})

it('locks all actions during playback, enemy turns and incapacitation', () => {
  const s = encounter()
  s.cls = 'sorcerer'
  s.room = 2
  const locked = {
    standard: false,
    canAttack: false,
    canCast: false,
    canEndTurn: false,
    canFlee: false,
    chance: '',
  }
  expect(combatControls(s, { ...panel, busy: true })).toMatchObject(locked)
  for (const effect of ['charm', 'paralysis'] as const) {
    s.fx[effect] = 1
    expect(guardHeroTurn(s, [])).toBe(false)
    expect(combatControls(s, panel)).toMatchObject(locked)
    s.fx[effect] = 0
  }
  s.turnIdx = 1
  expect(combatControls(s, panel)).toMatchObject(locked)
  s.phase = 'explore'
  s.turnQueue = []
  s.enemies = []
  expect(combatControls(s, { ...panel, finishingCombat: true })).toMatchObject({
    ...locked,
    hint: 'Конец боя',
  })
})

it('only enables spells and ending the turn during a second cast offer', () => {
  const s = encounter()
  s.cls = 'sorcerer'
  s.room = 2
  s.cast2Offered = true
  const view = combatControls(s, panel)
  expect(view).toMatchObject({
    secondCast: true,
    standard: false,
    canAttack: false,
    canFlee: false,
    canCast: true,
    canEndTurn: true,
    chance: '',
  })
  expect(view.spells.find((sp) => sp.id === 'firebolt')?.note).toBeTruthy()
  expect(combatControls(s, { ...panel, busy: true }).canEndTurn).toBe(false)
})

it('requires a melee weapon, a bonus action and a slot to arm smite', () => {
  const s = encounter()
  s.cls = 'paladin'
  const view = () => combatControls(s, { ...panel, smiteOn: true })
  expect(view()).toMatchObject({ showSmite: true, canSmite: true, smiteActive: true })
  s.bonusUsed = true
  expect(view()).toMatchObject({ canSmite: false, smiteActive: false, canAttack: true })
  s.bonusUsed = false
  s.eq.weapon = null
  expect(view().smiteNote).toContain('оружие ближнего боя')
  s.eq.weapon = 1
  s.slotsUsed = [1, 0, 0]
  expect(view()).toMatchObject({ showSmite: false, canSmite: false, smiteActive: false })
})

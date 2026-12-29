import { expect, it } from 'vitest'
import { CLASSES, FEATS, FEAT_CLASS_BAN } from '../../src/content/classes'
import { SCROLLS, SPELLS } from '../../src/content/spells'
import { ABIL, DMG_RU, MAX_LEVEL } from '../../src/engine/data'
import { Engine } from '../../src/engine/rules'
import { classes, parseRun } from '../../src/persistence/schema'
import fighter from '../fixtures/fighter.json'

it('все классы поддерживают сохранение, а ограничения указывают на существующие черты', () => {
  expect(Object.keys(CLASSES).sort()).toEqual([...classes.options].sort())
  for (const id of Object.keys(FEAT_CLASS_BAN)) expect(Object.hasOwn(FEATS, id), id).toBe(true)
})

it.each(classes.options)('стартовые предметы, умения и круги заклинаний класса %s', (cls) => {
  const run = Engine.newGame({ cls, name: 'Тест', seed: 42, gender: 'm', stats: fighter.stats })
  expect(parseRun(run)).toEqual(run)
  const { features, spells, slots } = CLASSES[cls]
  expect(new Set(features.map((f) => f.id)).size).toBe(features.length)
  const learned = Object.values(spells).flat()
  expect(new Set(learned).size).toBe(learned.length)
  for (const [circle, ids] of Object.entries(spells)) {
    if (+circle > 0) expect(slots[MAX_LEVEL][+circle - 1]).toBeGreaterThan(0)
    for (const id of ids) expect(SPELLS[id].lvl, id).toBe(+circle)
  }
})

it('свитки и книги классов ссылаются на рабочие заклинания', () => {
  const run = parseRun(structuredClone(fighter))
  const offered = new Set([
    ...Object.values(CLASSES).flatMap((c) => Object.values(c.spells).flat()),
    ...Object.values(SCROLLS).map((s) => s.spell),
  ])
  for (const id of offered) {
    const spell = SPELLS[id]
    expect(spell, id).toBeDefined()
    if (spell.save) expect(ABIL, id).toContain(spell.save.ab)
    if (spell.dmg) {
      expect(Object.hasOwn(DMG_RU, spell.dmg.t), id).toBe(true)
      expect(Boolean(spell.attack) !== Boolean(spell.save), id).toBe(true)
      expect(Engine.rollDice(run, spell.dmg.d).parts.length, id).toBeGreaterThan(0)
    }
    if (spell.heal) {
      const preview = Engine.healPreview(run, spell)
      expect(preview?.ab, id).toBeDefined()
      expect(Engine.rollDice(run, preview!.dice).parts.length, id).toBeGreaterThan(0)
    }
  }
})

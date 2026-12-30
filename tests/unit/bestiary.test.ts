import { expect, it } from 'vitest'
import { ARMORS, SHIELDS } from '../../src/content/armor'
import { CLASS_ENEMIES, ENEMIES, ETYPES } from '../../src/content/bestiary'
import { ABYSS_BOSSES, BOSS_NAMES, DUNGEON_BOSSES } from '../../src/content/bosses'
import { CLASSES } from '../../src/content/classes'
import { ABYSS_ENEMIES, CLASS_MONSTERS, DUNGEON_ENEMIES } from '../../src/content/enemies'
import { ABYSS_BANDS, FLOORS } from '../../src/content/floors'
import { WEAPONS } from '../../src/content/weapons'
import { ABIL, DMG_RU, VAULT_FLOOR } from '../../src/engine/data'
import { Engine } from '../../src/engine/rules'
import { classes } from '../../src/persistence/schema'
import fighter from '../fixtures/fighter.json'

it('карточки не затеняют друг друга, у каждого классового врага есть встреча', () => {
  const ids = [DUNGEON_ENEMIES, DUNGEON_BOSSES, ABYSS_ENEMIES, ABYSS_BOSSES, CLASS_MONSTERS].flatMap(
    (group) => Object.keys(group),
  )
  expect(Object.keys(ENEMIES)).toEqual(ids)
  const encounters = Object.values(CLASS_ENEMIES)
  expect(new Set(encounters.map((entry) => entry.id))).toEqual(new Set(Object.keys(CLASS_MONSTERS)))
  for (const entry of encounters) {
    expect(entry.from, entry.id).toBeGreaterThan(0)
    expect(entry.to, entry.id).toBeGreaterThanOrEqual(entry.from)
  }
  for (const id of Object.keys(ETYPES)) expect(Object.hasOwn(ENEMIES, id), id).toBe(true)
})

it('этажи и диапазоны Бездны имеют действующие пулы противников и боссов', () => {
  const bosses = new Set([...Object.keys(DUNGEON_BOSSES), ...Object.keys(ABYSS_BOSSES)])
  expect(FLOORS).toHaveLength(VAULT_FLOOR)
  let next = FLOORS.length + 1
  for (const band of ABYSS_BANDS) {
    expect(band.from).toBe(next)
    expect(band.to).toBeGreaterThanOrEqual(band.from)
    expect(band.bosses.length).toBeGreaterThan(0)
    for (const id of band.bosses) expect(bosses.has(id), id).toBe(true)
    next = band.to + 1
  }
  for (const floor of [...FLOORS, ...ABYSS_BANDS]) {
    expect(floor.roster.length).toBeGreaterThan(0)
    for (const id of floor.roster) expect(Object.hasOwn(ENEMIES, id), id).toBe(true)
    if ('boss' in floor) expect(bosses.has(floor.boss), floor.boss).toBe(true)
  }
  expect(bosses.has(Engine.bossForFloor(next))).toBe(true)
})

function checkDamage(dice: string, type: string, label: string) {
  const run = Engine.newGame({ cls: 'fighter', name: 'Тест', seed: 42, gender: 'm', stats: fighter.stats })
  expect(Object.hasOwn(DMG_RU, type), label).toBe(true)
  expect(dice, label).toMatch(/^[1-9]\d*d[1-9]\d*([+-]\d+)?$/)
  expect(Engine.rollDice(run, dice).parts.length, label).toBeGreaterThan(0)
}

it.each(Object.entries(ENEMIES))('карточка %s содержит корректные атаки, защиту и добычу', (id, m) => {
  expect(m.hp).toBeGreaterThan(0)
  expect(m.ac).toBeGreaterThan(0)
  expect(m.gold[0]).toBeGreaterThanOrEqual(0)
  expect(m.gold[1]).toBeGreaterThanOrEqual(m.gold[0])
  expect(m.etype || ETYPES[id]).toBeTruthy()
  expect(Engine.enemyType(id)).toBe(m.etype || ETYPES[id])
  if (m.nameKind) expect(Object.hasOwn(BOSS_NAMES.epithets, m.nameKind)).toBe(true)
  for (const type of [...(m.resist ?? []), ...(m.vuln ?? []), ...(m.immune ?? [])])
    expect(Object.hasOwn(DMG_RU, type), type).toBe(true)
  expect(m.attacks.length).toBeGreaterThan(0)
  for (const attack of m.attacks) {
    checkDamage(attack.dmg, attack.t, attack.name)
    expect(attack.count ?? 1).toBeGreaterThan(0)
    if (attack.onHit) expect(ABIL).toContain(attack.onHit.save.ab)
    for (const extra of [attack.extra, attack.onHit?.extra])
      if (extra) checkDamage(extra.d, extra.t, attack.name)
  }
  for (const special of m.special ?? []) {
    if (special.type === 'regen') expect(special.amt).toBeGreaterThan(0)
    else if (special.type !== 'fortitude') {
      expect(ABIL).toContain(special.save)
      expect(special.dc).toBeGreaterThan(0)
    }
    if (special.type === 'breath') checkDamage(special.dmg ?? '', special.t ?? '', special.name ?? id)
  }
})

it('характеристики оружия и брони совместимы со стартовыми комплектами', () => {
  for (const [id, w] of Object.entries(WEAPONS)) {
    checkDamage(w.dmg, w.t, id)
    if (w.versatile) checkDamage(w.versatile, w.t, id)
    expect(w.price, id).toBeGreaterThanOrEqual(0)
  }
  for (const [id, a] of Object.entries(ARMORS)) {
    expect(a.base, id).toBeGreaterThan(0)
    if (a.dexmax !== undefined) expect(a.dex, id).toBe(1)
  }
  for (const cls of classes.options) {
    const { start, armors } = CLASSES[cls]
    if (start.armor) expect(armors, cls).toContain(ARMORS[start.armor].cat)
    if (start.shield) {
      expect(SHIELDS[start.shield].ac, cls).toBeGreaterThan(0)
      expect(WEAPONS[start.weapon].twohand, cls).toBeFalsy()
    }
  }
})

it('второе заклинание Бездны доступно обычному врагу только на этажах 6–13 и пока герой жив', () => {
  function cast(floor: number, hp = 1000, boss = false) {
    const s = Engine.newGame({ cls: 'fighter', name: 'Нара', gender: 'f', stats: fighter.stats, seed: 208 })
    s.phase = 'combat'
    s.floor = floor
    s.hp = s.maxHp = hp
    const e = Engine.spawnEnemy(s, 'goblin', boss)
    e.caster = 1
    e.spell = { name: 'Молния', t: 'lightning', save: 'dex', dc: 19, dice: '6d6' }
    s.enemies = [e]
    s.turnQueue = [
      { who: e.uid, init: 20 },
      { who: 'hero', init: 1 },
    ]
    s.turnIdx = 0
    return Engine.enemyTurn(s).filter((event) => event.t === 'spellDmg')
  }
  expect(cast(5)).toHaveLength(1)
  expect(cast(6)).toHaveLength(2)
  expect(cast(13)).toHaveLength(2)
  expect(cast(14)).toHaveLength(1)
  expect(cast(6, 1)).toHaveLength(1)
  expect(cast(6, 1000, true)).toHaveLength(1)
})

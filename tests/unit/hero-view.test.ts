import { expect, it } from 'vitest'
import { Engine } from '../../src/engine/rules'
import { MAX_HARD_LEVEL, xpForLevel } from '../../src/engine/data'
import type { HeroClass } from '../../src/engine/types'
import { healthView, heroEventHp, heroView } from '../../src/ui/heroView'
import { equipmentView } from '../../src/ui/itemView'
import fighter from '../fixtures/fighter.json'

function hero(cls: HeroClass) {
  return Engine.newGame({ cls, name: 'Нара', gender: 'f', seed: 208, stats: fighter.stats })
}

it('показывает промежуточные хиты героя, включая гибель и воскрешение', () => {
  expect(heroEventHp({ t: 'dmg', target: 8, amt: 12, hp: 3 })).toBeUndefined()
  expect(heroEventHp({ t: 'heal', target: 8, amt: 6, hp: 9 })).toBeUndefined()
  expect(heroEventHp({ t: 'dmg', target: 'hero', amt: 20, hp: 0 })).toBe(0)
  expect(heroEventHp({ t: 'revive', hp: 25, room: 1, inCombat: true })).toBe(25)
  expect(heroEventHp({ t: 'heal', target: 'hero', amt: 10, hp: 35 })).toBe(35)
  expect(healthView(30, 100)).toMatchObject({ percent: 30, wounded: true, low: true })
  expect(healthView(31, 100)).toMatchObject({ wounded: false, low: false })
  expect(healthView(-3, 100)).toMatchObject({ current: 0, percent: 0, wounded: false })
})

it('прогресс опыта отсчитывается от предыдущего порога и останавливается на максимуме', () => {
  const s = hero('fighter')
  s.level = 2
  s.xp = (xpForLevel(1) + xpForLevel(2)) / 2
  expect(heroView(s).xp.percent).toBe(50)
  s.level = MAX_HARD_LEVEL
  expect(heroView(s).xp).toMatchObject({ next: null, percent: 100 })
})

it('панель и инвентарь учитывают щит и смену хвата меча', () => {
  const s = hero('fighter')
  const before = heroView(s)
  expect(before.stats.damage).toBe('1d8')
  Engine.unequipItem(s, 'shield')
  const after = heroView(s)
  expect(after.stats.damage).toBe('1d10')
  expect(after.stats.ac).toBe(before.stats.ac - 2)
  expect(equipmentView(s)).toMatchObject(after.stats)
  expect(before.stats.damage).toBe('1d8')
})

it('снимок сохраняет ячейки, состояния и очки чародея до следующей команды', () => {
  const s = hero('sorcerer')
  expect(heroView(s).resources.sorcery).toBeNull()
  s.level = 5
  s.slotsUsed = [1, 2, 2]
  s.sorcPts = 2
  s.sorcPtsMax = 5
  s.fx.poison = 1
  s.fx.quickenReady = true
  s.feats = ['tough']
  const before = structuredClone(s)
  const view = heroView(s)
  expect(s).toEqual(before)
  s.fx.poison = 0
  s.sorcPts = 0
  s.slotsUsed[0]++
  s.feats.length = 0
  expect(view.slots.map((slot) => slot.left)).toEqual([3, 1, 0])
  expect(view.resources.sorcery).toEqual({ points: 2, max: 5, secondCast: true })
  expect(view.statuses.map((chip) => chip.tone)).toEqual(['good', 'bad'])
  expect(view.feats).toBe('Живучий')
})

it('показывает доступные классу ресурсы и спасброски', () => {
  const bard = hero('bard')
  const paladin = hero('paladin')
  const rogue = hero('rogue')
  const warrior = hero('fighter')
  warrior.level = 5
  warrior.uses.flameblade = 1
  rogue.fx.hidden = true
  expect(heroView(warrior).resources.uses).toContain('клинок: 1/2')
  expect(heroView(bard).resources.counts).toContainEqual({
    name: 'Вдохновение',
    value: bard.biLeft + '/' + bard.biMax,
  })
  expect(heroView(paladin).resources.counts).toContainEqual({
    name: 'Возложение рук',
    value: String(paladin.lolLeft),
  })
  expect(heroView(rogue).statuses).toContainEqual({ tone: 'good', text: 'Скрыт' })
  expect(
    heroView(rogue)
      .saves.filter((s) => s.proficient)
      .map((s) => s.label),
  ).toEqual(['ЛОВ', 'ИНТ'])
})

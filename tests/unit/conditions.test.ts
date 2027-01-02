import { describe, it, expect } from 'vitest'
import { Engine } from '../../src/engine/rules'
import { tickRoundEffects, setConcentration, endCombatEffects } from '../../src/engine/effects'
import { heroConditions, enemyConditions, affliction } from '../../src/ui/conditions'
import { heroView } from '../../src/ui/heroView'
import fighter from '../fixtures/fighter.json' with { type: 'json' }

function encounter() {
  const s = Engine.newGame({ cls: 'fighter', name: 'А', stats: fighter.stats, seed: 42, gender: 'f' })
  s.phase = 'combat'
  return s
}
describe('Состояния на сцене', () => {
  it('проклятие и яд истекают независимо, концентрация переживает победу', () => {
    const s = encounter()
    Object.assign(s.fx, { poison: 1, curse: 2, shieldBuff: 1 })
    setConcentration(s.fx, 'flameshield', 5)
    const before = structuredClone(s.fx)
    expect(heroConditions(s.fx)).toEqual(['fireShield', 'shield', 'poison', 'curse'])
    expect(heroView(s).statuses.map((c) => c.text)).toContain('Проклятие −2 к атакам и спасброскам · 2 р.')
    expect(s.fx).toEqual(before)
    tickRoundEffects(s.fx)
    expect(heroConditions(s.fx)).toEqual(['fireShield', 'shield', 'curse'])
    tickRoundEffects(s.fx)
    expect(heroConditions(s.fx)).toEqual(['fireShield', 'shield'])
    endCombatEffects(s)
    expect(heroConditions(s.fx)).toEqual(['fireShield'])
    setConcentration(s.fx, 'shieldoffaith', 2)
    expect(heroConditions(s.fx)).toEqual(['faith'])
    setConcentration(s.fx, 'bless', 1)
    expect(heroConditions(s.fx)).toEqual(['blessing'])
    tickRoundEffects(s.fx)
    expect(heroConditions(s.fx)).toEqual([])
  })
  it('отличает контроль от урона и не превращает каждое сообщение в статус', () => {
    for (const name of ['Паралич', 'Скован взглядом', 'Ошеломляющий крик', 'Гадкий трюк'])
      expect(affliction(name)).toBe('paralysis')
    expect(affliction('Очарован')).toBe('charm')
    expect(affliction('Яд')).toBe('poison')
    expect(affliction('Проклятие')).toBe('curse')
    expect(affliction('Огонь')).toBeUndefined()
  })
  it('снимает оковы после пропуска хода, сохраняя эффект кровавого проклятия', () => {
    const s = encounter()
    const e = Engine.spawnEnemy(s, 'orc')
    e.curse = { atk: 2, dmg: 2 }
    e.paralyzed = 1
    s.enemies = [e]
    s.turnQueue = [
      { who: 'hero', init: 18 },
      { who: e.uid, init: 5 },
    ]
    s.turnIdx = 1
    expect(enemyConditions(e)).toEqual(['blood', 'paralysis'])
    expect(Engine.enemyTurn(s).some((ev) => ev.t === 'eatk')).toBe(false)
    expect(enemyConditions(e)).toEqual(['blood'])
    e.alive = false
    expect(enemyConditions(e)).toEqual([])
  })
})

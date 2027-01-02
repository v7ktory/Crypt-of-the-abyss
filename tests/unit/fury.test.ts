import { expect, it } from 'vitest'
import { createHash } from 'node:crypto'
import { FURY } from '../../src/content/fury'
import { ENEMIES } from '../../src/content/bestiary'
import { Engine } from '../../src/engine/rules'
import { restore } from '../../src/engine/dispatch'
import { applyDamageToEnemy } from '../../src/engine/damage'
import { enemyAttackOnce } from '../../src/engine/enemyAttack'
import { fleeSuccess } from '../../src/engine/heroTurn'
import { furyMove } from '../../src/engine/fury'
import type { GameEvent } from '../../src/engine/types'
import { parseRun } from '../../src/persistence/schema'
import { presentationOrder } from '../../src/ui/roomActions'
import { enemyRows } from '../../src/ui/enemyInfo'
import fighter from '../fixtures/fighter.json'
import { replay } from '../fixtures/trace'
import traces from '../fixtures/legacy.json'

function battle(id = 'ogre') {
  const s = parseRun(structuredClone(fighter))
  s.room = 9
  s.roomType = id === 'eric_pinsow' ? 'secret' : 'boss'
  s.hp = s.maxHp = 1000
  s.enemies = s.enemies.slice(0, 1)
  s.turnQueue = s.turnQueue.slice(0, 2)
  s.turnIdx = 1
  const e = s.enemies[0]
  Object.assign(e, { id, boss: true, hp: 100, maxHp: 100, atkAdd: 100 })
  function hit(n: number, type = 'force') {
    const events: GameEvent[] = []
    applyDamageToEnemy(s, e, n, type, events, {})
    return events
  }
  return { s, e, hit }
}

it('порог после учёта иммунитета и уязвимости, без повторного срабатывания при лечении или новом уроне', () => {
  const { s, e, hit } = battle('troll')
  const seed = s.seed
  e.maxHp = e.hp = 101
  expect(hit(50).map((ev) => ev.t)).toEqual(['dmg'])
  expect(hit(1).map((ev) => ev.t)).toEqual(['dmg', 'fury'])
  expect(e.furyCd).toBe(0)
  e.hp = 70
  expect(hit(21).map((ev) => ev.t)).toEqual(['dmg'])
  expect(s.seed).toBe(seed)
  const ice = battle('ice_devil')
  ice.hit(100, 'cold')
  expect(ice.e.furyCd).toBeUndefined()
  expect(ice.e.hp).toBe(100)
  const exact = battle('fire_elemental')
  exact.hit(25, 'cold')
  expect(exact.e.furyCd).toBe(0)
})

it('смерть, обычные встречи, мини-боссы, тени и свита не запускают фазу', () => {
  const dead = battle()
  expect(dead.hit(101).some((ev) => ev.t === 'fury')).toBe(false)
  const { s, e, hit } = battle()
  s.room = 2
  s.roomType = 'combat'
  hit(55)
  expect(e.furyCd).toBeUndefined()
  s.roomType = 'boss'
  e.shadow = 1
  hit(1)
  delete e.shadow
  e.mini = true
  hit(1)
  e.mini = false
  s.enemies.unshift({ ...e, uid: 77 })
  hit(1)
  expect(e.furyCd).toBeUndefined()
  const seq = battle()
  const events = [...seq.hit(51), ...seq.hit(55)]
  expect(events.some((ev) => ev.t === 'fury')).toBe(true)
  expect(presentationOrder(events).some((ev) => ev.t === 'fury')).toBe(false)
})

it('все 13 приёмов используют оружие босса, усиливают только первый удар и сохраняют очередь', () => {
  for (const [id, move] of Object.entries(FURY)) {
    const { s, e, hit } = battle(id)
    hit(50)
    expect(enemyRows(e, furyMove(s, e))[1].label).toContain(move.name)
    const attack = ENEMIES[id].attacks[move.index]
    const normal = structuredClone(attack)
    const events = Engine.enemyTurn(s)
    const attacks = events.filter((ev) => ev.t === 'eatk')
    expect(attacks, id).toHaveLength(attack.count || 1)
    expect(attacks[0], id).toMatchObject({ attack: move.name, furyIndex: move.index })
    expect(attacks.slice(1).every((ev) => ev.furyIndex === undefined && ev.attack === attack.name)).toBe(true)
    expect(
      events.find((ev) => ev.t === 'dmg' && ev.target === 'hero'),
      id,
    ).toMatchObject({ dtype: move.type })
    expect(Engine.isHeroTurn(s)).toBe(true)
    expect(attack).toEqual(normal)
    expect(e.furyCd).toBe(2)
  }
})

it('скованность откладывает приём, два действия между приёмами, перезарядка переживает сохранение и побег', () => {
  const { s, e, hit } = battle()
  hit(60)
  e.paralyzed = 1
  expect(Engine.enemyTurn(s).some((ev) => ev.t === 'eatk')).toBe(false)
  expect(e.furyCd).toBe(0)
  for (const cd of [2, 1, 0, 2]) {
    s.turnIdx = 1
    const attacks = Engine.enemyTurn(s).filter((ev) => ev.t === 'eatk')
    expect(attacks[0].furyIndex !== undefined).toBe(cd === 2)
    expect(e.furyCd).toBe(cd)
    expect(restore(parseRun(JSON.parse(Engine.serialize(s)))).enemies[0].furyCd).toBe(cd)
  }
  fleeSuccess(s, [], 'Побег')
  const run = restore(parseRun(JSON.parse(Engine.serialize(s))))
  Engine.enterRoom(run)
  expect(furyMove(run, run.enemies[0])).toBe(FURY.ogre)
  expect(run.enemies[0].furyCd).toBe(2)
  const old = battle()
  old.e.hp = 40
  expect(restore(old.s).enemies[0].furyCd).toBe(0)
  expect(() => parseRun({ ...old.s, enemies: [{ ...old.e, furyCd: -1 }] })).toThrow()
})

it('до ярости сохраняются все исходные переходы, после неё бой воспроизводим и слоты читаются', () => {
  let phases = 0
  for (const { cls, seed, room, gender, steps } of traces) {
    const results = replay(Engine, cls, seed, room, gender)
    let changed = false
    results.forEach(({ seed, events, save }, i) => {
      const run = JSON.parse(save)
      if (run.phase !== 'dead') expect(parseRun(run)).toEqual(run)
      if (changed) return
      const fury = events.find((ev: GameEvent) => ev.t === 'fury')
      if (fury) {
        const enemy = run.enemies.find((e: { uid: number }) => e.uid === fury.uid)
        if (enemy) expect(enemy.furyCd).toBe(0)
        expect(seed).toBe(steps[i][0])
        expect(
          events
            .filter((ev: GameEvent) => ev.t !== 'fury')
            .map((ev: GameEvent) => ev.t)
            .join(' '),
        ).toBe(steps[i][1])
        changed = true
        phases++
        return
      }
      const payload = JSON.stringify(events, (key, v) =>
        (key === 'dice' && Array.isArray(v)) || ['before', 'preview', 'deflected'].includes(key)
          ? undefined
          : v,
      )
      expect(
        createHash('sha256')
          .update(save + payload)
          .digest('hex'),
      ).toBe(steps[i][2])
    })
    if (changed) expect(replay(Engine, cls, seed, room, gender)).toEqual(results)
    else expect(results).toHaveLength(steps.length)
  }
  expect(phases).toBe(29)
})

it('усиление урона не даёт дополнительного броска и учитывает защиту от холода', () => {
  const { s, e } = battle('ancient_white_dragon')
  const atk = ENEMIES[e.id].attacks[2]
  function strike(fury: boolean, shield: boolean) {
    const run = structuredClone(s)
    if (shield) run.fx.fireShield = 2
    const events: GameEvent[] = []
    enemyAttackOnce(run, run.enemies[0], atk, events, fury ? FURY.ancient_white_dragon : undefined)
    return { seed: run.seed, loss: s.hp - run.hp }
  }
  const ordinary = strike(false, false)
  const enhanced = strike(true, false)
  expect(enhanced.seed).toBe(ordinary.seed)
  expect(enhanced.loss).toBeGreaterThan(ordinary.loss)
  expect(strike(true, true).loss).toBe(Math.ceil(enhanced.loss / 2))
})

it('маг Бездны возвращается к заклинаниям после приёма ярости', () => {
  const { s, e, hit } = battle()
  e.caster = 1
  e.spell = { name: 'Молния', t: 'lightning', save: 'dex', dc: 15, dice: '2d6' }
  hit(50)
  const first = Engine.enemyTurn(s)
  expect(first.some((ev) => ev.t === 'eatk' && ev.furyIndex === 0)).toBe(true)
  expect(first.some((ev) => ev.t === 'spellDmg')).toBe(false)
  s.turnIdx = 1
  const next = Engine.enemyTurn(s)
  expect(next.some((ev) => ev.t === 'spellDmg')).toBe(true)
  expect(next.some((ev) => ev.t === 'eatk')).toBe(false)
})

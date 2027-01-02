import { it, expect, vi } from 'vitest'
import { gsap } from 'gsap'
import fighter from '../fixtures/fighter.json'
import { Engine } from '../../src/engine/rules'
import { dispatch } from '../../src/engine/dispatch'
import { odds } from '../../src/engine/odds'
import type { GameEvent } from '../../src/engine/types'
import { parseRun } from '../../src/persistence/schema'
import { Playback } from '../../src/renderer/playback'
import { ENEMIES, CLASSES, WEAPONS, MAX_HARD_LEVEL } from '../../src/engine/data'
import { enemyStyle, repertoire, type Kind } from '../../src/renderer/enemy-motion'
import { Sprites } from '../../src/renderer/sprites'
it('all enemy drawings have an articulated attack and all hero variants accept each weapon', () => {
  const keys = new Set(Object.values(ENEMIES).map((e) => e.sprite))
  expect(keys.size).toBe(36)
  for (const key of keys) {
    const svg = Sprites.svg(key, '', {})
    expect(svg, key).toMatch(
      /(data-attack="(claw|bite|reach|swing)"|class="dd-(arm-l|head)")[^>]*transform-origin/,
    )
    expect(svg).not.toMatch(/NaN|undefined/)
  }
  for (const cls of Object.keys(CLASSES))
    for (const gender of ['', '-f'])
      for (const weapon of Object.keys(WEAPONS)) {
        const svg = Sprites.svg(cls + gender + '-cloak', '', { weapon, armor: 'plate', shield: true })
        expect(svg).toContain('ha-model')
        expect(svg).not.toMatch(/NaN|undefined/)
      }
})
it('maps each attack slot to its own motion and uses the right ranged equipment', () => {
  const kinds = new Set()
  for (const [id, enemy] of Object.entries(ENEMIES)) {
    const svg = Sprites.svg(enemy.sprite, 'enemy-sp', { id })
    const kind = svg.match(/data-kind="([^"]+)"/)?.[1] as Kind
    kinds.add(kind)
    expect(repertoire[kind], id).toHaveLength(enemy.attacks.length)
    expect(new Set(repertoire[kind]).size, id).toBe(enemy.attacks.length)
    enemy.attacks.forEach((attack, i) => {
      const style = enemyStyle(kind, i)
      expect(['bow', 'knife', 'bolt'].includes(style), id).toBe(!!attack.ranged)
      if (attack.ranged) expect(svg).toContain('class="be-aim"')
    })
  }
  expect(kinds.size).toBe(Object.keys(ENEMIES).length)
})
it('reports real advantage dice, critical damage and misses, with pure odds previews', () => {
  const results = new Set<string>()
  for (let seed = 1; seed < 150; seed++) {
    const state = parseRun(structuredClone(fighter))
    state.seed = seed
    state.fx.advNext = true
    expect(odds(state, state.enemies[0])).toBeCloseTo(0.91)
    expect(state.seed).toBe(seed)
    const { events } = dispatch(state, { type: 'playerAttack', args: [{}] })
    const atk = events.find((e) => e.t === 'atk')!
    expect(atk.dice?.length).toBe(2)
    expect(Math.max(...atk.dice!)).toBe(atk.roll)
    results.add(atk.res)
    if (atk.roll === 20) expect(atk.res).toBe('crit')
  }
  expect([...results].sort()).toEqual(['crit', 'hit', 'miss'])
})
it('blocks first-room escape and off-turn actions, keeps potion a bonus and rewards a kill once', () => {
  const s = parseRun(structuredClone(fighter))
  expect(Engine.flee(s)[0].t).toBe('err')
  s.turnIdx = 1
  expect(Engine.playerAttack(s, {})[0].t).toBe('err')
  s.turnIdx = 0
  s.hp = 2
  Engine.usePotion(s, 4)
  expect(Engine.isHeroTurn(s) && s.bonusUsed).toBe(true)
  const e = s.enemies[0],
    events: GameEvent[] = []
  Engine.applyDamageToEnemy(s, e, 100, 'force', events, {})
  const saved = Engine.serialize(s)
  Engine.applyDamageToEnemy(s, e, 100, 'force', events, {})
  expect(Engine.serialize(s)).toEqual(saved)
  expect(events.filter((e) => e.t === 'die')).toHaveLength(1)
})
it('emits one damage number per HP change and a reflected natural 20 displays a miss', () => {
  let reflected = false,
    extra = false
  for (let seed = 1; seed < 1400 && !(reflected && extra); seed++) {
    const s = parseRun(structuredClone(fighter))
    s.seed = seed
    s.turnIdx = 1
    s.fx.images = 1
    s.fx.ccLock = true
    s.hp = s.maxHp = 1000
    s.enemies[0].id = 'eric_pinsow'
    const { events } = dispatch(s, { type: 'enemyTurn', args: [] })
    const damage = events.filter((e) => e.t === 'dmg' && e.target === 'hero')
    expect(damage.reduce((total, e) => total + ('amt' in e ? Number(e.amt) : 0), 0)).toEqual(1000 - s.hp)
    if (damage.length >= 2) extra = true
    if (events.some((e) => e.t === 'eatk' && e.roll === 20 && e.res === 'miss')) reflected = true
  }
  expect({ extra, reflected }).toEqual({ extra: true, reflected: true })
})
it('retains infinite bands, class level cap, door restrictions and vault win condition', () => {
  const s = parseRun(structuredClone(fighter))
  expect(MAX_HARD_LEVEL).toEqual(99)
  for (const floor of [1, 15, 16, 25, 45, 95, 115]) expect(ENEMIES[Engine.bossForFloor(floor)]).toBeDefined()
  s.phase = 'explore'
  s.roomType = 'three_doors'
  Engine.enterSection(s)
  expect(s.section?.idx).toBe(1)
  expect(Engine.sectionExit(s)[0].t).toBe('err')
  s.phase = 'explore'
  s.section = null
  s.room = 149
  s.dragonSlain = true
  Engine.enterRoom(s)
  for (let i = 0; i < 3; i++) {
    expect(s.won).toBe(false)
    Engine.openVaultChest(s)
  }
  expect(s.won).toBe(true)
})
it('cancellation drains events in order, rejects overlap and releases locks even on failure', async () => {
  const p = new Playback(),
    order: string[] = []
  const run = p.play([{ t: 'turn' }, { t: 'round' }], async (e) => {
    order.push(e.t)
    await p.wait(10000)
  })
  await expect(p.play([], async () => {})).rejects.toThrow()
  p.cancel()
  await run
  expect(order).toEqual(['turn', 'round'])
  const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
  await p.play([{ t: 'turn' }], async () => {
    throw Error('animation')
  })
  expect(spy).toHaveBeenCalledOnce()
  spy.mockRestore()
  expect(p.busy).toBe(false)
})
it('preserves every enemy state across a turn, including high-floor casters and bosses', () => {
  for (const id of Object.keys(ENEMIES))
    for (const floor of [1, 15, 40]) {
      const state = parseRun(structuredClone(fighter))
      state.floor = floor
      state.room = (floor - 1) * 10 + 9
      state.hp = state.maxHp = 10000
      const enemy = Engine.spawnEnemy(state, id)
      state.enemies = [enemy]
      state.turnQueue = [
        { who: 'hero', init: 20 },
        { who: enemy.uid, init: 1 },
      ]
      state.turnIdx = 1
      const resumed = parseRun(JSON.parse(Engine.serialize(state)))
      expect(Engine.enemyTurn(resumed), id).toEqual(Engine.enemyTurn(state))
      expect(parseRun(JSON.parse(Engine.serialize(resumed))), id).toEqual(state)
    }
})
it('merchant holds, buyback, mixed loot and each class load correctly after trade', () => {
  for (const cls of ['fighter', 'paladin', 'sorcerer', 'bard', 'rogue'] as const) {
    const run = Engine.newGame({ cls, name: 'A', gender: 'f', seed: 1234, stats: fighter.stats })
    run.room = 9
    run.gold = 10000
    Engine.enterRoom(run)
    Engine.merchantHold(run, 1)
    Engine.merchantBuy(run, 0)
    Engine.merchantSell(run, run.inv.at(-1)!.uid)
    expect(parseRun(JSON.parse(Engine.serialize(run)))).toEqual(run)
    Engine.merchantBack(run, 0)
    expect(parseRun(JSON.parse(Engine.serialize(run)))).toEqual(run)
  }
})
it('finishes interrupted timelines at the intended position without reviving cancelled actors', async () => {
  const p = new Playback(),
    target = { x: 0 }
  vi.useFakeTimers()
  // Fake timers alone can still let GSAP wake and draw its first frame.
  const ticker = vi.spyOn(gsap.ticker, 'add').mockImplementation((callback) => callback)
  try {
    const stalled = p.tween(target, 84, 150, () => {})
    await vi.advanceTimersByTimeAsync(4999)
    expect(target.x).toBe(0)
    await vi.advanceTimersByTimeAsync(1)
    await stalled
    expect(target.x).toEqual(84)
    const moving = p.tween(target, 0, 180, () => {})
    await vi.advanceTimersByTimeAsync(20)
    ticker.mock.calls[1][0](0.02, 20, 1, 20)
    await vi.advanceTimersByTimeAsync(1500)
    expect(target.x).toBeGreaterThan(0)
    expect(target.x).toBeLessThan(84)
    await vi.advanceTimersByTimeAsync(3600)
    await moving
    expect(target.x).toBe(0)
    const interrupted = p.tween(target, 84, 180, () => {})
    p.cancel()
    await interrupted
    expect(target.x).toEqual(0)
  } finally {
    ticker.mockRestore()
    vi.useRealTimers()
  }
})

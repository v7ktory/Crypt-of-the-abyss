import { test, expect } from '@playwright/test'
import { build } from 'vite'
import { enemyType } from '../../src/engine/dungeon'
import { ENEMIES } from '../../src/engine/data'
import { Sprites } from '../../src/renderer/sprites'
import { enemyContact, enemyRelease } from '../../src/renderer/enemy-motion'
import fighter from '../fixtures/fighter.json' with { type: 'json' }
import { open, watchErrors } from './helpers'

watchErrors()

// Playback doesn't depend on which attack the AI rolled in a given encounter.
// Seek the browser's real animations instead of sampling frames on a wall clock.
test('bestiary animates every attack and active special, including shared sprite variants', async ({
  page,
}) => {
  const actors = Object.entries(ENEMIES).map(([id, e]) => ({
    id,
    family: enemyType(id),
    art: Sprites.svg(e.sprite, 'enemy-sp', { id }),
    shots: e.attacks.map((a) => !!a.ranged || id === 'sirena'),
    abilities: e.special?.filter((s) => s.name).map((s) => ({ type: s.type, element: s.t })) ?? [],
  }))
  expect(actors.length).toBe(38)
  expect(new Set(actors.map((a) => a.art.replace(/data-kind="[^"]+"/g, ''))).size).toBe(38)
  const result = await build({
    configFile: false,
    logLevel: 'error',
    build: {
      write: false,
      lib: { entry: 'src/renderer/presentation.js', name: 'Bestiary', formats: ['iife'] },
    },
  })
  const bundle = Array.isArray(result) ? result[0] : result
  if (!('output' in bundle)) throw Error('Missing director bundle')
  const code = bundle.output.find((c) => c.type === 'chunk')!.code
  await page.goto('./')
  await expect(page.locator('.slot-choice')).toHaveCount(5)
  await page.addScriptTag({ content: code })
  const errors = await page.evaluate(
    ({ actors, contact, release }) => {
      const scene = document.createElement('section')
      scene.style.cssText = 'position:fixed;left:0;top:0;width:440px;height:340px'
      document.body.append(scene)
      const create = (window as unknown as { Bestiary: typeof import('../../src/renderer/presentation') })
        .Bestiary.createCombatDirector
      const errors: string[] = []
      const action = (el: Element) =>
        el.getAnimations({ subtree: true }).filter((a) => !('animationName' in a))
      for (const { id, family, art, shots, abilities } of actors) {
        scene.innerHTML = '<div id="sc-fx"></div>' + art
        const fx = scene.querySelector('#sc-fx')!
        const actor = scene.querySelector('svg')!
        actor.style.height = '210px'
        const clear = () => {
          for (const a of action(scene)) a.cancel()
          fx.replaceChildren()
        }
        for (const speed of [1, 2.2, 0]) {
          const dir = create({
            scene,
            unit: () => actor,
            point: (id: string) => ({ x: id === 'hero' ? 50 : 380, y: 140 }),
            tempo: () => speed,
          })
          for (const [attackIndex, shot] of shots.entries()) {
            const cue = { t: 'eatk', uid: 1, attackIndex, ranged: shot && id !== 'sirena', res: 'hit' }
            dir.prepare(cue, 'fighter')
            const parts = action(actor)
            if ((speed && parts.length < 2) || (!speed && parts.length)) errors.push(id + ' joints')
            if (fx.querySelectorAll('.v-shot').length !== (shot && speed ? (id === 'sirena' ? 3 : 1) : 0))
              errors.push(id + ' volley')
            if (speed) {
              const sample = (ms: number) => {
                for (const animation of action(scene)) {
                  animation.pause()
                  animation.currentTime = ms / speed
                }
                return [
                  ...actor.querySelectorAll(
                    '.be-body,.dd-arm-l,.dd-head,.dd-tail,.be-jaw,.be-elbow,.be-sabre',
                  ),
                ].map((part) => getComputedStyle(part).transform)
              }
              const wind = sample((shot ? release : contact) * 0.61)
              const hit = sample(shot ? release : contact)
              if (hit.filter((t, i) => t !== wind[i]).length < 2) errors.push(id + ' frozen ' + attackIndex)
              if (shot) {
                const projectile = fx.querySelector('.v-shot')!
                sample(contact - 1)
                const rect = projectile.getBoundingClientRect()
                if (Math.abs(rect.x + rect.width / 2 - 50) > 12) errors.push(id + ' off target')
              }
            }
            dir.strike(cue, 'fighter')
            if (!!fx.querySelector('.v-slash svg path') !== !!speed) errors.push(id + ' impact')
            clear()
            dir.strike({ ...cue, res: 'miss' }, 'fighter', 'block')
            if (fx.querySelector('.v-slash')) errors.push(id + ' blocked hit')
            clear()
          }
          for (const { type, element } of abilities) {
            dir.special(1, type, element)
            if (!!fx.querySelector('.v-breath svg') !== !!speed || !!action(actor).length !== !!speed)
              errors.push(id + ' ' + type)
            clear()
          }
          dir.damage({ target: 1, amt: 10, hp: 0, crit: true }, 'critical', true)
          const body = actor.querySelector('.be-body')!
          const pose = (end: boolean) => {
            const motion = body.getAnimations().find((a) => !('animationName' in a))
            if (!motion) return ''
            motion.pause()
            motion.currentTime = end ? Number(motion.effect!.getTiming().duration) : 0
            return getComputedStyle(body).transform
          }
          const held = pose(true)
          dir.death({ id, uid: 1 }, family)
          if (speed) {
            if (!held || pose(false) !== held || pose(true) === held) errors.push(id + ' discontinuous fall')
            const effect = family === 'undead' || family === 'elemental' ? '.v-wisp' : '.v-dust'
            if (!fx.querySelector(effect)) errors.push(id + ' death effect')
          } else if (action(scene).length || fx.childElementCount) errors.push(id + ' instant death')
          clear()
        }
      }
      scene.remove()
      return errors
    },
    { actors, contact: enemyContact, release: enemyRelease },
  )
  expect(errors).toEqual([])
})

test('ancient dragon breath follows the moving mouth and clears after combat playback', async ({ page }) => {
  const dragon = {
    ...fighter.enemies[0],
    id: 'ancient_white_dragon',
    name: ENEMIES.ancient_white_dragon.name,
    hp: 500,
    maxHp: 500,
    breathCd: 0,
  }
  await open(page, {
    ...fighter,
    enemies: [dragon],
    turnQueue: fighter.turnQueue.slice(0, 2),
    hp: 500,
    maxHp: 500,
  })
  await expect(page.locator('.be-model')).toHaveAttribute('data-kind', 'ancient_white_dragon')
  const fx = page.locator('#sc-fx')
  await fx.evaluate((host) => {
    const observer = new MutationObserver(() => {
      const wave = host.querySelector<HTMLElement>('.v-breath')
      if (!wave) return
      observer.disconnect()
      const first = parseFloat(wave.style.left)
      host.setAttribute('data-cast', 'yes')
      new MutationObserver(() => {
        if (Math.abs(parseFloat(wave.style.left) - first) > 1) host.setAttribute('data-follow', 'yes')
      }).observe(wave, { attributes: true, attributeFilter: ['style'] })
    })
    observer.observe(host, { childList: true })
  })
  await page.click('#btn-attack')
  await expect(fx).toHaveAttribute('data-cast', 'yes', { timeout: 45000 })
  await expect(fx).toHaveAttribute('data-follow', 'yes')
  await expect(page.locator('#btn-attack')).toBeEnabled({ timeout: 20000 })
  await expect(page.locator('.v-breath')).toHaveCount(0)
})

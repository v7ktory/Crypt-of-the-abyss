import { expect, test } from '@playwright/test'
import { build } from 'vite'
import { Sprites } from '../../src/renderer/sprites'
import { hero, watchErrors, skipWhenShown } from './helpers'
import { recordFrames } from './sceneBounds'
import fighter from '../fixtures/fighter.json' with { type: 'json' }

watchErrors()

test('techniques animate both hero models, obey tempo and release their layers', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 240 })
  await page.addStyleTag({ content: 'svg{width:120px;height:168px;overflow:visible}' })
  const result = await build({
    configFile: false,
    logLevel: 'error',
    build: {
      write: false,
      lib: { entry: 'src/renderer/technique-motion.ts', name: 'Techniques', formats: ['iife'] },
    },
  })
  const bundle = Array.isArray(result) ? result[0] : result
  if (!('output' in bundle)) throw Error('Missing motion bundle')
  await page.addScriptTag({ content: bundle.output.find((c) => c.type === 'chunk')!.code })
  const actions = {
    fighter: ['flameblade', 'actionsurge', 'secondwind', 'curewounds'],
    bard: ['inspiration', 'healingword', 'recover', 'cuttingwords', 'invisibility', 'flameshield'],
    paladin: ['layonhands', 'curewounds', 'shieldoffaith', 'bless', 'divinefavor', 'smite'],
    rogue: ['hide', 'disengage'],
    sorcerer: ['quicken', 'recover', 'melt', 'shield', 'mirrorimage', 'mistystep', 'abysschains'],
  }
  const models = Object.entries(actions).flatMap(([cls, ids]) =>
    ['', '-f'].map((suffix) => ({ name: cls + suffix, svg: Sprites.svg(cls + suffix, 'hero-sp'), ids })),
  )
  const errors = await page.evaluate(
    async ({ models, enemy }) => {
      const { invoke } = (
        window as unknown as { Techniques: typeof import('../../src/renderer/technique-motion') }
      ).Techniques
      const errors: string[] = []
      for (const { svg, name, ids } of models) {
        document.body.innerHTML = svg + enemy
        const [hero, target] = document.querySelectorAll('svg')
        for (const id of ids) {
          const issue = (s: string) => errors.push(name + ' ' + id + ' ' + s)
          if (invoke(hero, id, 0, target) || document.getAnimations().length) issue('instant')
          const speed = name.endsWith('-f') ? 2.2 : 1
          const ms = invoke(hero, id, speed, target)
          const actor = ['abysschains', 'smite'].includes(id) ? target : hero
          const layers = actor.querySelectorAll('[data-technique]')
          if (!ms || !layers.length) issue('missing layers')
          if (id === 'mirrorimage' && hero.querySelectorAll('[data-technique] use').length !== 3)
            issue('missing images')
          if (id === 'flameblade' && !hero.querySelector('.ha-wrist [data-technique]'))
            issue('detached flame')
          if (id === 'inspiration' && !hero.querySelector('.ha-strum')?.getAnimations().length)
            issue('no strum')
          const animations = document.getAnimations()
          for (const a of animations) {
            a.pause()
            const timing = a.effect!.getComputedTiming()
            if (Math.abs(Number(timing.endTime) - ms / speed) > 1) issue('tempo')
            a.currentTime = (ms * 0.5) / speed
          }
          if (![...layers].some((g) => Number(getComputedStyle(g.firstElementChild!).opacity) > 0.3))
            issue('invisible')
          for (const a of animations) {
            if (speed === 1) a.finish()
            else a.cancel()
          }
          await new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          )
          if (document.querySelector('[data-technique]')) issue('leftover')
        }
      }
      return errors
    },
    { models, enemy: Sprites.svg('orc', 'enemy-sp', { id: 'orc' }) },
  )
  expect(errors).toEqual([])
})

test('techniques skip during inspiration retains the bonus without moving the arena', async ({ page }) => {
  const run = {
    ...hero('bard'),
    phase: 'combat',
    room: 2,
    roomType: 'combat',
    uidSeq: 6,
    turnQueue: fighter.turnQueue.slice(0, 2),
    enemies: [fighter.enemies[0]],
  }
  await page.addInitScript((data) => localStorage.setItem('dnd-crypt-save-v1', JSON.stringify(data)), run)
  await page.goto('./')
  await page.locator('#scr-title .settings-button').click()
  await page.locator('#settings select:has(option[value="high"])').selectOption('low')
  await page.keyboard.press('Escape')
  await page.locator('.slot-row.filled .slot-choice').click()
  const frames = await recordFrames(page)
  const checkSkip = await skipWhenShown(page, '.hero-sp [data-technique=inspiration]')
  const skill = page.locator('[data-hero-skill=inspiration]')
  await skill.click()
  await checkSkip()
  await expect(page.locator('#btn-attack')).toBeEnabled()
  await expect(skill).toBeDisabled()
  await expect(page.locator('[data-technique]')).toHaveCount(0)
  await expect(page.locator('#log')).toContainText('кость вдохновения')
  expect((await frames.evaluate((stop) => stop())).bounds).toHaveLength(1)
})

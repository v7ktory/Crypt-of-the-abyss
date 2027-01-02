import { expect, test, type Page } from '@playwright/test'
import { build } from 'vite'
import { ENEMIES } from '../../src/content/bestiary'
import { guardians } from '../../src/renderer/bestiary/guardians'
import { Sprites } from '../../src/renderer/sprites'
import { hero, watchErrors, skipWhenShown } from './helpers'
import { recordFrames } from './sceneBounds'
import fighter from '../fixtures/fighter.json' with { type: 'json' }

watchErrors()

test('guardian models animate at both speeds and clean up on finish or cancel', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 240 })
  await page.addStyleTag({ path: 'src/styles/guardians.css' })
  const result = await build({
    configFile: false,
    logLevel: 'error',
    build: {
      write: false,
      lib: { entry: 'src/renderer/guardian-motion.ts', name: 'Guardians', formats: ['iife'] },
    },
  })
  const bundle = Array.isArray(result) ? result[0] : result
  if (!('output' in bundle)) throw Error('Missing motion bundle')
  await page.addScriptTag({ content: bundle.output.find((c) => c.type === 'chunk')!.code })
  const models = [...Object.keys(guardians), 'rat'].map((id) => ({
    id,
    svg: Sprites.svg(ENEMIES[id].sprite, 'enemy-sp', { id }),
  }))
  await page.evaluate(async (models) => {
    const { mountGuardian, enterGuardian, chargeGuardian, breakGuardian } = (
      window as unknown as { Guardians: typeof import('../../src/renderer/guardian-motion') }
    ).Guardians
    for (const { id, svg } of models) {
      const mini = id === 'rat'
      document.body.innerHTML = `<div class="enemy-unit ${mini ? 'mini' : 'boss'}"><div class="e-card"></div><div style="width:120px;position:relative">${svg}</div></div>`
      const root = document.querySelector<SVGSVGElement>('.enemy-sp')!
      mountGuardian(root, { id, boss: !mini, mini })
      const fx = (key: string) => document.querySelector(`[data-guard-fx="${key}"] > g`)
      if (enterGuardian(root, 0) || breakGuardian(root, 0)) throw Error(id + ' instant')
      chargeGuardian(root, 0)
      if (document.querySelector('[data-guard-fx]')) throw Error(id + ' instant layer')
      for (const speed of [1, 2.2]) {
        for (const phase of ['gateway', 'charge', 'fracture']) {
          if (phase === 'gateway') enterGuardian(root, speed)
          if (phase === 'charge') chargeGuardian(root, speed)
          if (phase === 'fracture') breakGuardian(root, speed)
          const art = fx(phase)
          const track = art?.getAnimations()[0]
          if (!track || !art) throw Error(id + ' ' + phase)
          const ms = Number(track.effect!.getTiming().duration)
          if (ms * speed < 700 || ms * speed > 1500) throw Error(id + ' tempo')
          track.pause()
          track.currentTime = ms * 0.37
          if (Number(getComputedStyle(art).opacity) < 0.5) throw Error(id + ' opacity')
          for (const a of document.getAnimations()) {
            if ('animationName' in a) continue
            if (speed === 1) a.finish()
            else a.cancel()
          }
          await new Promise(requestAnimationFrame)
          if (document.querySelector('[data-guard-fx]')) throw Error(id + ' cleanup ' + phase)
        }
      }
    }
  }, models)
})

async function load(page: Page, run: unknown) {
  await page.addInitScript((data) => localStorage.setItem('dnd-crypt-save-v1', JSON.stringify(data)), run)
  await page.goto('./')
  await page.locator('#scr-title .settings-button').click()
  await page.locator('#settings select:has(option[value="high"])').selectOption('low')
  await page.keyboard.press('Escape')
  await page.locator('.slot-row.filled .slot-choice').click()
}

test('skipping the guardian entrance keeps the arena still and the attack available', async ({ page }) => {
  await load(page, { ...hero(), room: 8, hp: 500, maxHp: 500, roomType: 'combat', roomCleared: true })
  const frames = await recordFrames(page)
  const skipped = await skipWhenShown(page, 'body:has(.guard-title) [data-guard-fx="gateway"]')
  await page.click('#btn-advance')
  await skipped(30000)
  await expect(page.locator('[data-guardian="ogre"]')).toBeVisible()
  await expect(page.locator('#btn-attack')).toBeEnabled({ timeout: 30000 })
  await expect(page.locator('[data-guard-fx], .guard-title')).toHaveCount(0)
  expect((await frames.evaluate((stop) => stop())).bounds).toHaveLength(1)
})

test('resuming a guardian fight skips the entrance and plays the final collapse', async ({ page }) => {
  await load(page, {
    ...fighter,
    seed: 36,
    room: 9,
    roomType: 'boss',
    hp: 100,
    maxHp: 100,
    turnQueue: fighter.turnQueue.slice(0, 2),
    enemies: [{ ...fighter.enemies[0], id: 'ogre', boss: true, name: 'Торвальд', ac: 5, hp: 1, maxHp: 20 }],
  })
  await expect(page.locator('[data-guardian="ogre"]')).toBeVisible()
  await expect(page.locator('.guard-title, [data-guard-fx]')).toHaveCount(0)
  const frames = await recordFrames(page)
  const observed = await page.evaluateHandle(() => {
    let fractured = false
    const observer = new MutationObserver((records) => {
      for (const r of records)
        for (const e of r.addedNodes)
          if (e instanceof Element && e.matches('[data-guard-fx="fracture"]')) fractured = true
    })
    observer.observe(document.querySelector('#scene')!, { subtree: true, childList: true })
    return () => {
      observer.disconnect()
      return fractured
    }
  })
  await page.click('#btn-attack')
  await expect(page.locator('#btn-advance')).toBeEnabled({ timeout: 40000 })
  expect(await observed.evaluate((done) => done())).toBe(true)
  await expect(page.locator('.guard-seal')).toHaveCount(0)
  expect((await frames.evaluate((stop) => stop())).bounds).toHaveLength(1)
})

test('ярость можно пропустить, ответный приём и его перезарядка сохраняются', async ({ page }) => {
  test.setTimeout(120000)
  await load(page, {
    ...fighter,
    seed: 1,
    room: 9,
    roomType: 'boss',
    hp: 100,
    maxHp: 100,
    turnQueue: fighter.turnQueue.slice(0, 2),
    enemies: [
      { ...fighter.enemies[0], id: 'ogre', boss: true, name: 'Торвальд', ac: 5, hp: 105, maxHp: 200 },
    ],
  })
  const frames = await recordFrames(page)
  const ogre = page.locator('.enemy-unit.boss')
  await expect(ogre).not.toHaveAttribute('data-fury')
  const skipped = await skipWhenShown(page, '[data-guard-fx="fury"]')
  await page.click('#btn-attack')
  await skipped(65000)
  await expect(ogre).toHaveAttribute('data-fury', '2', { timeout: 30000 })
  await expect(page.locator('#btn-attack')).toBeEnabled()
  await expect(page.locator('.e-hptxt')).toHaveText('98 / 200')
  await expect(page.locator('#log')).toContainText('Раскол земли')
  await expect(page.locator('[data-guard-fx], .fury-title')).toHaveCount(0)
  expect((await frames.evaluate((stop) => stop())).bounds).toHaveLength(1)
  await expect(page.locator('#root')).not.toHaveAttribute('data-saving')
  await page.reload()
  await page.locator('.slot-row.filled .slot-choice').click()
  await expect(ogre).toHaveAttribute('data-fury', '2')
  await expect(ogre.locator('.fury-halo')).toHaveCount(1)
  await expect(page.locator('.fury-title, [data-guard-fx]')).toHaveCount(0)
  await ogre.locator('.e-info').click()
  await expect(page.locator('.pp-item').filter({ hasText: 'Раскол земли' })).toContainText('до приёма · 2')
})

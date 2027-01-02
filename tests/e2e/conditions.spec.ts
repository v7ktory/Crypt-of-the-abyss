import { test, expect } from '@playwright/test'
import { watchErrors, open, skipWhenShown } from './helpers'
import { recordFrames } from './sceneBounds'
import fighter from '../fixtures/fighter.json' with { type: 'json' }

watchErrors()

function encounter(id: string, seed: number) {
  return {
    ...fighter,
    seed,
    room: 2,
    hp: 100,
    maxHp: 100,
    turnQueue: fighter.turnQueue.slice(0, 2),
    enemies: [{ ...fighter.enemies[0], id, hp: 200, maxHp: 200, ac: 5 }],
  }
}

test('conditions follow the attack and expire independently of the fire flash', async ({ page }) => {
  const run = encounter('orc', 1)
  await open(page, {
    ...run,
    flameBlade: true,
    fx: { ...run.fx, poison: 1, curse: 2, shieldBuff: 1 },
    enemies: [{ ...run.enemies[0], paralyzed: 1, curse: { atk: 2, dmg: 2 } }],
  })
  const frames = await recordFrames(page)
  const hero = page.locator('#sc-hero')
  const enemy = page.locator('.enemy-unit')
  await expect(hero.locator('[data-condition]')).toHaveCount(3)
  await expect(enemy.locator('[data-condition]')).toHaveCount(2)
  await expect(enemy.locator('[data-condition=paralysis]')).toBeVisible()
  const capture = await page.evaluateHandle(() => {
    let travelled = false,
      fire = false
    const layer = document.querySelector<SVGSVGElement>('#sc-hero .condition-layer')!
    const observer = new MutationObserver((records) => {
      if (Math.abs(parseFloat(layer.style.translate)) > 40) travelled = true
      for (const r of records)
        for (const e of r.addedNodes)
          if (e instanceof Element && e.classList.contains('cond-scorch')) fire = true
    })
    observer.observe(layer, { attributes: true, attributeFilter: ['style'] })
    observer.observe(document.querySelector('.enemy-unit')!, { subtree: true, childList: true })
    return () => {
      observer.disconnect()
      return { travelled, fire, offset: layer.style.translate }
    }
  })
  await page.click('#btn-attack')
  await expect(page.locator('#btn-attack')).toBeEnabled({ timeout: 50000 })
  expect(await capture.evaluate((stop) => stop())).toEqual({ travelled: true, fire: true, offset: '' })
  expect((await frames.evaluate((stop) => stop())).bounds).toHaveLength(1)
  await expect(page.locator('.cond-scorch,[data-condition=poison],[data-condition=paralysis]')).toHaveCount(0)
  for (const key of ['shield', 'curse'])
    await expect(hero.locator('[data-condition=' + key + ']')).toHaveCount(1)
  await expect(enemy.locator('[data-condition=blood]')).toHaveCount(1)
  await expect(page.locator('.chips')).toContainText('Проклятие −2 к атакам и спасброскам · 1 р.')
  await page.click('#btn-speed')
  await page.click('#btn-speed')
  await expect(page.locator('#scene')).toHaveClass(/no-anim/)
  expect(
    await page
      .locator('.condition-layer')
      .evaluateAll((layers) => layers.flatMap((el) => el.getAnimations({ subtree: true })).length),
  ).toBe(0)
  await page.click('#btn-attack')
  await expect(page.locator('[data-condition=curse]')).toHaveCount(0)
  await expect(hero.locator('[data-condition=shield]')).toHaveCount(1)
})

test('conditions from basilisk gaze appear even when the same command consumes the lost turn', async ({
  page,
}) => {
  await open(page, encounter('basilisk', 3))
  const checkSkip = await skipWhenShown(page, '#sc-hero [data-condition=paralysis]')
  await page.click('#btn-attack')
  await checkSkip(50000)
  await expect(page.locator('#btn-attack')).toBeEnabled({ timeout: 45000 })
  await expect(page.locator('#log')).toContainText('пропускает ход')
  await expect(page.locator('#sc-hero .condition-layer')).toHaveCount(0)
})

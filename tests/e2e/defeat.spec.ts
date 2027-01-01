import { test, expect, type Page } from '@playwright/test'
import { watchErrors } from './helpers'
import { recordFrames } from './sceneBounds'
import fighter from '../fixtures/fighter.json' with { type: 'json' }

watchErrors()

async function encounter(page: Page, id: string, seed: number) {
  const run = {
    ...fighter,
    seed,
    room: 2,
    hp: 100,
    maxHp: 100,
    turnQueue: fighter.turnQueue.slice(0, 2),
    enemies: [{ ...fighter.enemies[0], id, hp: 1, maxHp: 20, ac: 5 }],
  }
  await page.addInitScript((data) => localStorage.setItem('dnd-crypt-save-v1', JSON.stringify(data)), run)
  await page.goto('./')
  await page.locator('#scr-title .settings-button').click()
  await page.locator('#settings select:has(option[value="high"])').selectOption('low')
  await page.keyboard.press('Escape')
  await page.locator('.slot-row.filled .slot-choice').click()
  await expect(page.locator('.enemy-sp')).toBeVisible()
}

async function observe(page: Page, skip = false) {
  return page.evaluateHandle((skip) => {
    const scene = document.querySelector('#scene')!
    const enemy = scene.querySelector('.enemy-sp')!
    const hp = scene.querySelector('.e-hptxt')!
    const labels: string[] = []
    const effects: string[] = []
    let joints = 0
    let critClear = false
    const observer = new MutationObserver((records) => {
      for (const r of records) {
        if (r.target === hp) labels.push(hp.textContent!)
        for (const node of r.addedNodes) {
          if (!(node instanceof Element)) continue
          if (node.matches('.float.crit'))
            critClear =
              node.getBoundingClientRect().bottom <
              scene.querySelector('.e-card')!.getBoundingClientRect().top
          if (!node.matches('.v-critical,.v-dust,.v-wisp')) continue
          effects.push(node.classList[0])
          if (!node.matches('.v-critical')) {
            joints = enemy.querySelectorAll('.be-body,.dd-head').length
            for (const joint of enemy.querySelectorAll('.be-body,.dd-head')) {
              if (!joint.getAnimations().some((a) => !('animationName' in a))) joints--
            }
            if (skip) document.querySelector<HTMLButtonElement>('#skip')!.click()
          }
        }
      }
    })
    observer.observe(scene, { childList: true, subtree: true })
    return () => {
      observer.disconnect()
      return { labels, effects, joints, critClear }
    }
  }, skip)
}

test('критическое добивание последнего противника и пропуск падения', async ({ page }) => {
  await encounter(page, 'orc', 36)
  const frames = await recordFrames(page)
  const events = await observe(page, true)
  await page.click('#btn-attack')
  await expect(page.locator('#btn-advance')).toBeEnabled({ timeout: 40000 })
  const result = await events.evaluate((stop) => stop())
  expect(result).toEqual({
    labels: ['0 / 20'],
    effects: ['v-critical', 'v-dust'],
    joints: 2,
    critClear: true,
  })
  expect((await frames.evaluate((stop) => stop())).bounds).toHaveLength(1)
  await expect(page.locator('.enemy-unit,.v-dust,.v-critical,.v-critical-ring')).toHaveCount(0)
  await expect(page.locator('.hero-sp')).toHaveAttribute('data-offset', '0')
})

test('стойкость нежити возвращает зомби один хит после крита', async ({ page }) => {
  await encounter(page, 'zombie', 36)
  await page.click('#btn-speed')
  const events = await observe(page)
  await page.click('#btn-attack')
  await expect(page.locator('#btn-attack')).toBeEnabled({ timeout: 50000 })
  const result = await events.evaluate((stop) => stop())
  expect(result.labels).toEqual(['0 / 20', '1 / 20'])
  expect(result.effects).toEqual(['v-critical'])
  await expect(page.locator('.enemy-unit .e-hptxt')).toHaveText('1 / 20')
  await expect(page.locator('.enemy-unit.dead-u,.enemy-sp.dying')).toHaveCount(0)
  expect(
    await page
      .locator('.enemy-sp')
      .evaluate(
        (el) =>
          el
            .getAnimations({ subtree: true })
            .filter((a) => !('animationName' in a) && a.effect?.getTiming().fill === 'forwards').length,
      ),
  ).toBe(0)
})

test('последний зомби растворяется только после провала спасброска', async ({ page }) => {
  await encounter(page, 'zombie', 3)
  const events = await observe(page)
  await page.click('#btn-attack')
  await expect(page.locator('#btn-advance')).toBeEnabled({ timeout: 40000 })
  const result = await events.evaluate((stop) => stop())
  expect(result).toMatchObject({ labels: ['0 / 20'], effects: ['v-wisp'], joints: 2 })
  await expect(page.locator('.enemy-unit,.v-wisp')).toHaveCount(0)
})

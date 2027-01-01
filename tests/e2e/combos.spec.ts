import { test, expect } from '@playwright/test'
import { open, watchErrors } from './helpers'
import { recordFrames } from './sceneBounds'
import fighter from '../fixtures/fighter.json' with { type: 'json' }

watchErrors()

function encounter(seed: number) {
  return {
    ...fighter,
    seed,
    level: 5,
    hp: 500,
    maxHp: 500,
    enemies: [{ ...fighter.enemies[0], id: 'marilith', name: 'Марилит', hp: 500, maxHp: 500, atkAdd: 100 }],
    turnQueue: fighter.turnQueue.slice(0, 2),
  }
}

test('двойная атака воина и три удара Марилит требуют по одному сближению', async ({ page }) => {
  await open(page, encounter(36))
  await page.click('#btn-speed')
  const frames = await recordFrames(page)
  const actions = await page.evaluateHandle(() => {
    const labels: string[] = []
    const poses: string[] = []
    const offsets: number[] = []
    const observer = new MutationObserver((records) => {
      for (const r of records)
        for (const n of r.addedNodes) {
          if (!(n instanceof Element) || !n.matches('.rb-res')) continue
          const hero = labels.length < 2
          const model = document.querySelector<SVGElement>(hero ? '.hero-sp' : '.enemy-sp')!
          const joint = model.querySelector(hero ? '.ha-wrist' : '.be-body')!
          labels.push(n.textContent!)
          poses.push(getComputedStyle(joint).transform)
          offsets.push(Number(model.dataset.offset))
        }
    })
    observer.observe(document.querySelector('#sc-fx')!, { subtree: true, childList: true })
    return () => {
      observer.disconnect()
      return { labels, poses, offsets }
    }
  })
  await page.click('#btn-attack')
  await expect(page.locator('#btn-attack')).toBeEnabled({ timeout: 65000 })
  const { labels, poses, offsets } = await actions.evaluate((stop) => stop())
  expect(labels).toHaveLength(5)
  expect(labels[0]).toContain('КРИТ')
  expect(poses[0]).not.toBe(poses[1])
  expect(poses[2]).not.toBe(poses[3])
  expect(offsets[0]).toBeGreaterThan(0)
  expect(offsets[2]).toBeLessThan(0)
  expect(offsets).toEqual([offsets[0], offsets[0], offsets[2], offsets[2], offsets[2]])
  const { bounds, tracks } = await frames.evaluate((stop) => stop())
  expect(bounds).toHaveLength(1)
  for (const path of tracks) {
    const peak = path.indexOf(Math.max(...path))
    expect(path.slice(0, peak + 1)).toEqual(path.slice(0, peak + 1).sort((a, b) => a - b))
    expect(path.slice(peak)).toEqual(path.slice(peak).sort((a, b) => b - a))
    expect(path.at(-1)).toBe(0)
  }
  await expect(page.locator('#sc-fx .roll-badge')).toHaveCount(0)
})

test('пропуск после промаха завершает серию и снимает промежуточную стойку', async ({ page }) => {
  const run = encounter(1)
  run.enemies[0].ac = 99
  await open(page, run)
  await page.evaluate(() => {
    const observer = new MutationObserver(() => {
      if (!document.querySelector('.rb-res.bad')) return
      observer.disconnect()
      document.querySelector<HTMLButtonElement>('#skip')!.click()
    })
    observer.observe(document.querySelector('#sc-fx')!, { subtree: true, childList: true })
  })
  await page.click('#btn-attack')
  await expect(page.locator('#btn-attack')).toBeEnabled({ timeout: 35000 })
  await expect(page.locator('#log p').filter({ hasText: 'Nara атакует Марилит' })).toHaveCount(2)
  await expect(page.locator('.hero-sp')).toHaveAttribute('data-offset', '0')
  await expect(page.locator('.hero-sp')).toHaveCSS('opacity', '1')
  expect(
    await page
      .locator('.hero-sp')
      .evaluate((el) => el.getAnimations({ subtree: true }).filter((a) => !('animationName' in a)).length),
  ).toBe(0)
  await expect(page.locator('.enemy-sp')).not.toHaveAttribute('data-offset')
})

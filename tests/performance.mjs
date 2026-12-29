// Run against a local production preview. Measure page frame intervals, including stalls.
import { chromium } from 'playwright'
import run from './fixtures/fighter.json' with { type: 'json' }
run.enemies.length = 1
run.turnQueue.length = 2
run.enemies[0].id = 'rat'
run.hp = run.maxHp = run.enemies[0].hp = run.enemies[0].maxHp = 5000
const endurance = process.argv.includes('--endurance')
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  page.on('pageerror', console.error)
  await page.addInitScript((data) => localStorage.setItem('dnd-crypt-save-v1', JSON.stringify(data)), run)
  await page.goto('http://127.0.0.1:' + (process.env.PREVIEW_PORT || 4173) + '/Crypt-of-the-abyss/')
  await page.locator('.slot-row.filled .slot-choice').click()
  await page.click('#btn-speed')
  if (endurance) await page.click('#btn-speed')
  await page.waitForTimeout(1000)
  const stats = await page.evaluate(
    async (actions) => {
      const wait = () => new Promise(requestAnimationFrame)
      const el = document.querySelector('#btn-attack')
      const frames = []
      const start = performance.now()
      let prev = start
      for (let i = 0; i < actions; i++) {
        el.click()
        do {
          await wait()
          const now = performance.now()
          frames.push(now - prev)
          prev = now
          if (now - start > 180000) throw Error('action timeout')
        } while (el.disabled)
      }
      frames.sort((a, b) => a - b)
      return {
        actions,
        elapsed: prev - start,
        frames: frames.length,
        avgFps: (1000 * frames.length) / (prev - start),
        medianMs: frames[Math.floor(frames.length / 2)],
        p95Ms: frames[Math.floor(frames.length * 0.95)],
        layer: document.querySelector('.hero-sp').dataset.layer,
        fx: document.querySelector('#sc-fx').childElementCount,
      }
    },
    endurance ? 200 : 20,
  )
  await page.waitForTimeout(2500)
  const settled = await page.evaluate(() => ({
    effects: document.querySelector('#sc-fx').childElementCount,
    journal: document.querySelectorAll('#log p').length,
    canvases: document.querySelectorAll('#scene canvas').length,
    actors: document.querySelectorAll('#scene .hero-sp,#scene .enemy-sp').length,
    ready: !document.querySelector('#btn-attack').disabled,
    warnings: document.querySelectorAll('.warning').length,
  }))
  if (
    !settled.ready ||
    settled.warnings ||
    settled.actors !== 2 ||
    settled.effects ||
    (endurance && stats.fx > 2)
  )
    throw Error(JSON.stringify(settled))
  console.log(browser.version(), stats, settled)
} finally {
  await browser.close()
}

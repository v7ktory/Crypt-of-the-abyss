import { test, expect, type Page } from '@playwright/test'
import fighter from '../fixtures/fighter.json' with { type: 'json' }
import { hero, open, watchErrors } from './helpers'

watchErrors()

function duel(caster = false) {
  const run = hero(caster ? 'sorcerer' : 'fighter')
  Object.assign(run, {
    phase: 'combat',
    room: 2,
    roomType: 'combat',
    uidSeq: 6,
    turnQueue: fighter.turnQueue.slice(0, 2),
    enemies: [{ ...fighter.enemies[0], id: 'orc', name: 'Хранитель сломанных клинков', hp: 500, maxHp: 500 }],
    hp: 500,
    maxHp: 500,
  })
  if (caster) {
    run.name = 'Серебряный Странник'
    run.level = 6
    run.sorcPts = run.sorcPtsMax = 6
  }
  return run
}

// An idle-before/idle-after comparison misses the resize while Skip is visible
// and CSS transforms never trigger ResizeObserver. Measure the painted frames.
async function recordFrames(page: Page) {
  return page.evaluateHandle(async () => {
    await document.fonts.ready
    const scene = document.querySelector('#scene')!
    const nodes = [...scene.querySelectorAll<SVGElement>('.hero-sp,.enemy-sp')]
    const tracks = nodes.map(() => [0])
    const frames = new Set<string>()
    let raf = 0
    function sample() {
      const r = scene.getBoundingClientRect()
      frames.add([r.x, r.y, r.width, r.height].join('/'))
      nodes.forEach((node, i) => {
        const x = Math.abs(Number(node.dataset.offset || 0))
        if (tracks[i].at(-1) !== x) tracks[i].push(x)
      })
      raf = requestAnimationFrame(sample)
    }
    sample()
    return () => {
      cancelAnimationFrame(raf)
      return { bounds: [...frames], tracks }
    }
  })
}

test('combat frame stays fixed while both fighters approach, strike and retreat', async ({ page }) => {
  if (page.viewportSize()!.width > 900) await page.setViewportSize({ width: 1010, height: 740 })
  // The first d20 for this save is a natural 20, which used to zoom the entire room.
  await open(page, { ...duel(), seed: 36 })
  await page.waitForSelector('.enemy-sp')
  const frames = await recordFrames(page)
  await page.click('#btn-attack')
  await expect(page.locator('#skip')).toBeVisible()
  await expect(page.locator('#btn-attack')).toBeEnabled({ timeout: 25000 })
  const { bounds, tracks } = await frames.evaluate((stop) => stop())
  await expect(page.locator('#log')).toContainText('крит ×2')
  expect(bounds).toHaveLength(1)
  expect(tracks).toHaveLength(2)
  for (const path of tracks) {
    const peak = Math.max(...path)
    const top = path.indexOf(peak)
    expect(peak).toBeGreaterThan(15)
    expect(top).toBeGreaterThan(3)
    expect(path.length - top - 1).toBeGreaterThan(3)
    expect(path.at(-1)).toBe(0)
  }
})

test('sidebar skills share charges and bonus restrictions with the menu', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, duel())
  const blade = page.locator('[data-hero-skill=flameblade]')
  await expect(blade.locator('small')).toHaveText('2')
  await blade.click()
  await expect(blade.locator('small')).toHaveText('1')
  await expect(page.locator('[data-hero-skill=secondwind]')).toBeDisabled()
  await expect(page.locator('#btn-attack')).toBeEnabled()
  await page.locator('.hero-book').click()
  await expect(page.locator('.pp-item').filter({ hasText: 'Второе дыхание' })).toBeDisabled()
})

test('sidebar spellbook and quick cast keep the room fixed through a second cast offer', async ({ page }) => {
  await page.setViewportSize({ width: 1120, height: 740 })
  await open(page, duel(true))
  await expect(page.locator('[data-hero-spell]')).toHaveCount(6)
  await expect(page.locator('[data-hero-spell=fireball]')).toBeInViewport({ ratio: 1 })
  await page.locator('.hero-book').last().click()
  await expect(page.locator('#modal-spells')).toBeVisible()
  await page.keyboard.press('Escape')
  const frames = await recordFrames(page)
  await page.click('[data-hero-spell=fireball]')
  await expect(page.locator('#btn-endturn')).toBeEnabled()
  await expect(page.locator('[data-hero-spell=firebolt]')).toBeDisabled()
  await expect(page.locator('[data-hero-skill=recover]')).toBeDisabled()
  await expect(page.locator('[data-hero-spell=burninghands]')).toBeEnabled()
  await page.click('#btn-endturn')
  await expect(page.locator('#btn-attack')).toBeEnabled({ timeout: 25000 })
  await expect(page.locator('[data-hero-spell=firebolt]')).toBeEnabled()
  expect((await frames.evaluate((stop) => stop())).bounds).toHaveLength(1)
})

test('victory keeps the arena still through the last hit and replaces the mobile quick bar', async ({
  page,
}) => {
  const run = duel(true)
  run.seed = 36
  run.enemies[0].hp = 1
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page, run)
  await page.locator('#topbar .settings-button').click()
  await page.locator('#settings select:has(option[value="high"])').selectOption('low')
  await page.keyboard.press('Escape')
  const frames = await recordFrames(page)
  await page.click('#btn-attack')
  await expect(page.locator('#btn-advance')).toBeVisible({ timeout: 25000 })
  await expect(page.locator('#btn-advance')).toBeEnabled()
  await expect(page.locator('#act-quick')).toBeHidden()
  await expect(page.locator('.run-totals')).toBeVisible()
  expect((await frames.evaluate((stop) => stop())).bounds).toHaveLength(1)
})

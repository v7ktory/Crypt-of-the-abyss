import { test, expect, type Page } from '@playwright/test'
import fighter from '../fixtures/fighter.json' with { type: 'json' }
import { hero, open, watchErrors } from './helpers'
import { recordFrames } from './sceneBounds'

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

// Check the controls before Playwright has a chance to scroll them into view.
// A button can be inside the viewport but covered by a sticky panel or an overlay.
async function checkBattlePanel(page: Page) {
  const actions = page.locator('#hero-panel #act-combat')
  await expect(actions).toBeVisible()
  await expect(page.locator('#actionbar')).toBeHidden()
  const { sceneHeight, leftGap, portraitHeight, portraitGap, targets } = await actions.evaluate((row) => {
    const box = (id: string) => document.getElementById(id)!.getBoundingClientRect()
    const panel = box('hero-panel')
    const portrait = box('hero-portrait')
    const scene = box('scene')
    const targets = [...row.querySelectorAll('button')].map((button) => {
      const { x, y, width, height } = button.getBoundingClientRect()
      const center = document.elementFromPoint(x + width / 2, y + height / 2)
      return { id: button.id, height, blocked: !button.disabled && !!height && !button.contains(center) }
    })
    return {
      sceneHeight: scene.height,
      leftGap: scene.left - panel.right,
      portraitHeight: portrait.height,
      portraitGap: row.getBoundingClientRect().top - portrait.bottom,
      targets,
    }
  })
  expect(targets.map((target) => target.id)).toEqual(
    expect.arrayContaining(['btn-attack', 'btn-abilities', 'btn-spells', 'btn-item', 'btn-flee']),
  )
  expect(targets.filter((target) => target.blocked)).toEqual([])
  expect(leftGap).toBeGreaterThanOrEqual(-1)
  expect(portraitHeight).toBeGreaterThan(0)
  expect(portraitGap).toBeGreaterThanOrEqual(-1)
  const { width, height } = page.viewportSize()!
  const scale = Math.min(width / 1920, height / 1080)
  expect(sceneHeight / scale).toBeGreaterThan(1080 * 0.75)
  for (const target of targets) {
    if (target.height) expect(Math.round(target.height / scale), target.id).toBeGreaterThanOrEqual(40)
  }
}

test('combat frame stays fixed while both fighters approach, strike and retreat', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  // The first d20 for this save is a natural 20, which used to zoom the entire room.
  await open(page, { ...duel(), seed: 36 })
  await page.waitForSelector('.enemy-sp')
  await checkBattlePanel(page)
  const frames = await recordFrames(page)
  await page.click('#btn-attack')
  await expect(page.locator('#skip')).toBeVisible()
  // Two complete round trips on software WebGL can take over 25s with tracing.
  await expect(page.locator('#btn-attack')).toBeEnabled({ timeout: 45000 })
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
  await page.setViewportSize({ width: 1920, height: 1080 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, duel())
  await checkBattlePanel(page)
  const blade = page.locator('[data-hero-skill=flameblade]')
  await expect(blade.locator('small')).toHaveText('2')
  const attack = page.locator('#btn-attack')
  const before = await attack.boundingBox()
  await blade.click()
  await expect(blade.locator('small')).toHaveText('1')
  await expect(page.locator('[data-hero-skill=secondwind]')).toBeDisabled()
  await expect(attack).toBeEnabled()
  expect(await attack.boundingBox()).toEqual(before)
  await page.locator('.hero-book').click()
  await expect(page.locator('.pp-item').filter({ hasText: 'Второе дыхание' })).toBeDisabled()
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 1600, height: 900 })
  await checkBattlePanel(page)
  await page.locator('#hero-panel #btn-item').click()
  const menu = page.locator('#pop-panel')
  await expect(menu).toBeVisible()
  await expect(page.locator('#btn-item')).toHaveAttribute('aria-expanded', 'true')
  await page.setViewportSize({ width: 1920, height: 960 })
  await expect(menu).toBeInViewport({ ratio: 0.99 })
  await page.keyboard.press('Escape')
  await expect(page.locator('#btn-item')).toHaveAttribute('aria-expanded', 'false')
})

test('sidebar spellbook and quick cast keep the room fixed through a second cast offer', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 })
  await open(page, duel(true))
  await expect(page.locator('[data-hero-spell]')).toHaveCount(6)
  await expect(page.locator('[data-hero-spell=fireball]')).toBeInViewport({ ratio: 1 })
  await page.locator('.hero-book').last().click()
  await expect(page.locator('#modal-spells')).toBeVisible()
  await page.keyboard.press('Escape')
  const frames = await recordFrames(page)
  const attack = page.locator('#hero-panel #btn-attack')
  const endTurn = page.locator('#hero-panel #act-combat #btn-endturn')
  const attackPosition = await attack.boundingBox()
  await page.click('[data-hero-spell=fireball]')
  await expect(endTurn).toBeVisible()
  await expect(endTurn).toBeEnabled()
  await expect(attack).toBeHidden()
  const endPosition = await endTurn.boundingBox()
  expect(Math.abs(endPosition!.x - attackPosition!.x)).toBeLessThan(2)
  expect(Math.abs(endPosition!.y - attackPosition!.y)).toBeLessThan(2)
  await checkBattlePanel(page)
  await expect(page.locator('[data-hero-spell=firebolt]')).toBeDisabled()
  await expect(page.locator('[data-hero-skill=recover]')).toBeDisabled()
  await expect(page.locator('[data-hero-spell=burninghands]')).toBeEnabled()
  await endTurn.click()
  await expect(attack).toBeEnabled({ timeout: 25000 })
  await expect(attack).toBeVisible()
  await expect(page.locator('[data-hero-spell=firebolt]')).toBeEnabled()
  expect((await frames.evaluate((stop) => stop())).bounds).toHaveLength(1)
  await page.setViewportSize({ width: 1440, height: 900 })
  await checkBattlePanel(page)
  const toggle = page.locator('#cast2-tog')
  await expect(toggle).toBeInViewport({ ratio: 0.95 })
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
})

test('victory keeps the arena still through the last hit and switches the sidebar to exploration', async ({
  page,
}) => {
  const run = duel(true)
  run.seed = 36
  run.enemies[0].hp = 1
  await page.setViewportSize({ width: 1920, height: 1080 })
  await open(page, run)
  await page.locator('#topbar .settings-button').click()
  await page.locator('#settings select:has(option[value="high"])').selectOption('low')
  await page.keyboard.press('Escape')
  await checkBattlePanel(page)
  const frames = await recordFrames(page)
  await page.click('#btn-attack')
  await expect(page.locator('#btn-advance')).toBeVisible({ timeout: 25000 })
  await expect(page.locator('#btn-advance')).toBeEnabled()
  await expect(page.locator('#act-combat')).toBeHidden()
  await expect(page.locator('.run-totals')).toBeVisible()
  expect((await frames.evaluate((stop) => stop())).bounds).toHaveLength(1)
})

test('spellbook remembers the amount but requires fresh consent to spend sorcery points', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, duel(true))
  const book = page.locator('#btn-spells')
  const overchannel = page.locator('#oc-chk')
  const points = page.locator('#oc-n')
  await book.click()
  await page.locator('#oc-minus').click()
  await expect(points).toHaveText('4')
  await overchannel.check()
  await overchannel.focus()
  await page.keyboard.press('Escape')
  await expect(page.locator('#modal-spells')).toBeHidden()
  await book.click()
  await expect(points).toHaveText('4')
  await expect(overchannel).not.toBeChecked()
  await overchannel.check()
  await page.locator('[data-cast=burninghands]').click()
  await expect(page.locator('#btn-endturn')).toBeEnabled()
  await expect(page.locator('.sorcery b')).toHaveText('2/6')
  await book.click()
  await expect(overchannel).not.toBeChecked()
  await expect(points).toHaveText('1')
  await expect(page.locator('#oc-minus')).toBeDisabled()
  await expect(page.locator('#oc-plus')).toBeDisabled()
  await expect(page.locator('[data-cast=firebolt]')).toBeDisabled()
  await expect(page.locator('.sp-circle h4').filter({ hasText: '1-й круг' })).toContainText('3/4')
  await overchannel.check()
  await page.locator('[data-cast=shield]').click()
  await expect(page.locator('#btn-attack')).toBeEnabled()
  await expect(page.locator('.sorcery b')).toHaveText('1/6')
})

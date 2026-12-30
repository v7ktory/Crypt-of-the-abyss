import { expect, test } from '@playwright/test'
import { Engine } from '../../src/engine/rules'
import { parseRun } from '../../src/persistence/schema'
import fighter from '../fixtures/fighter.json' with { type: 'json' }
import { hero, open, watchErrors } from './helpers'
import { recordFrames } from './sceneBounds'

watchErrors()

test('combat items spend the selected potion and keep a scroll available after the bonus', async ({
  page,
}) => {
  const s = parseRun(structuredClone(fighter))
  s.hp = 80
  s.maxHp = 100
  const scroll = Engine.newItem(s, 'scroll', 'scrollcure', 0)
  const extra = Engine.newItem(s, 'potion', 'heal', 0)
  s.inv.push(scroll, extra)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, s)
  const trigger = page.locator('#btn-item')
  const panel = page.locator('#pop-panel')
  const rows = panel.getByRole('button')
  await trigger.click()
  await expect(rows).toHaveCount(3)
  await rows.nth(1).click()
  await expect(panel).toBeHidden()
  await trigger.click()
  await expect(rows).toHaveCount(2)
  await expect(rows.first()).toBeDisabled()
  await expect(rows.last()).toBeEnabled()
  await page.keyboard.press('i')
  await expect(panel).toBeHidden()
  await expect(page.locator('#modal-inv [data-use="4"]')).toBeVisible()
  await expect(page.locator('#modal-inv [data-use="' + extra.uid + '"]')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await trigger.press('Enter')
  await expect(rows.last()).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await trigger.press('Enter')
  await expect(rows.last()).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#log')).toContainText('свиток рассыпается пеплом')
  await trigger.click()
  await expect(rows).toHaveCount(1)
  await expect(rows.first()).toBeEnabled()
})

test('switches between item, skill and enemy panels without changing the combat target', async ({ page }) => {
  const s = parseRun(structuredClone(fighter))
  s.inv = s.inv.filter((i) => i.kind !== 'potion')
  await open(page, s)
  const frames = await recordFrames(page)
  const panel = page.locator('#pop-panel')
  await page.click('#btn-item')
  await expect(panel).toContainText('Зелий и свитков нет')
  await expect(panel.locator('button')).toHaveCount(0)
  await page.click('#btn-abilities')
  await expect(page.locator('#btn-item')).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('#btn-abilities')).toHaveAttribute('aria-expanded', 'true')
  await expect(panel).toContainText('Второе дыхание')
  await page.click('#btn-abilities')
  await expect(panel).toBeHidden()
  const info = page.locator('.enemy-unit[data-uid="6"] .e-info')
  await info.click()
  await expect(panel).toContainText('Кобольд')
  await expect(panel.locator('button')).toHaveCount(0)
  await expect(page.locator('#combat-hint')).toContainText('Гоблин')
  await info.click()
  await expect(panel).toBeHidden()
  await info.click()
  await page.locator('#tb-room').click()
  await expect(panel).toBeHidden()
  expect((await frames.evaluate((stop) => stop())).bounds).toHaveLength(1)
})

test('altar wager stays open from both the sidebar and the dice until selection', async ({ page }) => {
  const s = hero()
  Object.assign(s, {
    room: 3,
    roomType: 'slot',
    phase: 'explore',
    gold: 0,
    section: { active: true, len: 4, idx: 2, keyTaken: false, slotIdx: 2, slotBet: 5 },
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, s)
  const panel = page.locator('#pop-panel')
  const wager = page.getByRole('button', { name: /Ставка предметом/ })
  await wager.click()
  const count = Object.values(s.eq).filter(Boolean).length
  await expect(panel.getByRole('button')).toHaveCount(count)
  await expect(panel).toBeInViewport({ ratio: 0.99 })
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await page.locator('.sm-dice').click()
  await expect(panel).toBeVisible()
  await expect(panel.getByRole('button')).toHaveCount(count)
  await page.setViewportSize({ width: 1366, height: 768 })
  await expect(panel).toBeInViewport({ ratio: 0.99 })
  const log = page.locator('#log')
  const before = await log.innerText()
  await panel.getByRole('button').first().click()
  await expect(panel).toBeHidden()
  await expect.poll(() => log.innerText()).not.toBe(before)
})

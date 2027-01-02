import { test, expect } from '@playwright/test'
import { Engine } from '../../src/engine/rules'
import { open, hero, watchErrors, skipWhenShown } from './helpers'
import { watchRoom } from './sceneBounds'
watchErrors()

test('treasure rises from the chest and leaves an empty prop', async ({ page }, info) => {
  const run = hero()
  run.room = 2
  run.roomType = 'chest'
  await open(page, run)
  const checkBounds = await watchRoom(page)
  await page.locator('#ctx-row button').first().click()
  await expect(page.locator('.treasure-title')).not.toBeEmpty()
  if (process.env.CAPTURE) {
    await page.waitForTimeout(1280)
    await page.screenshot({
      path: info.outputPath('treasure.png'),
      clip: (await page.locator('#scene').boundingBox())!,
    })
  }
  await expect(page.locator('.treasure-show')).toHaveCount(0)
  await expect(page.locator('#sc-prop .opened .inner-lid')).toBeVisible()
  await expect(page.locator('#sc-prop .coffer-lid')).toBeHidden()
  await expect(page.locator('#ctx-row button')).toHaveCount(0)
  await checkBounds()
})

test('treasure skip keeps the chosen vault chest open', async ({ page }) => {
  const run = hero()
  run.room = 149
  run.dragonSlain = true
  Engine.enterRoom(run)
  await open(page, run)
  const checkBounds = await watchRoom(page)
  const chest = page.locator('.vc').last()
  const checkSkip = await skipWhenShown(page, '.treasure-show')
  await chest.locator('.coffer-lock').click()
  await checkSkip()
  await expect(page.locator('.treasure-show')).toHaveCount(0)
  await expect(page.locator('#ctx-row button').first()).toBeEnabled()
  await expect(chest).toHaveClass(/opened/)
  await expect(page.locator('.vc.opened')).toHaveCount(1)
  await checkBounds()
})

test('treasure in the section highlights the silver key and the arena stays fixed on exit', async ({
  page,
}) => {
  const run = hero()
  run.roomType = 'keychest'
  run.section = { active: true, idx: 3, len: 3, keyTaken: false }
  await open(page, run)
  const checkBounds = await watchRoom(page)
  await expect(page.locator('#ctx-row button')).toHaveCount(2)
  await page.locator('#sc-prop .coffer-lock').click()
  await expect(page.locator('.treasure-title')).toContainText(/ключ|key/i)
  await expect(page.locator('.treasure-show')).toHaveCount(0)
  // Only the exit remains. The three-door hall has no contextual actions once we carry the key.
  await expect(page.locator('#ctx-row button')).toHaveCount(1)
  await page.locator('#ctx-row button').click()
  await expect(page.locator('#sc-prop .prop-wrap')).toHaveCount(3)
  await expect(page.locator('#ctx-row button')).toHaveCount(0)
  await checkBounds()
})

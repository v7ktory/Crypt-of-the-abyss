import { test, expect } from '@playwright/test'
import { hero, open, watchErrors } from './helpers'
import { recordFrames, watchRoom } from './sceneBounds'

watchErrors()

test('при спуске меняются ниши, частицы и свет без пересоздания 3D-сцены', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Нужен WebGL2')
  await open(page, { ...hero(), floor: 1, room: 10, roomType: 'sanctuary', hp: 500, maxHp: 500 })
  const scene = page.locator('#scene')
  await expect(scene).toHaveAttribute('data-hall', 'bones')
  await expect(scene.locator('.hall-bat')).toHaveCount(2)
  await expect(scene.locator('.crypt-3d[data-depth="1"] canvas')).toBeVisible()
  const canvas = await scene.locator('.crypt-3d canvas').elementHandle()
  const frames = await recordFrames(page)
  await page.click('#btn-advance')
  await expect(scene.locator('.crypt-3d[data-depth="2"] canvas')).toBeVisible()
  await expect(scene).toHaveAttribute('data-hall', 'roots')
  await expect(scene).toHaveAttribute('data-air', 'spores')
  await expect(scene.locator('.hall-air')).toHaveAttribute('data-chamber', '11/0')
  await expect(scene.locator('.hall-bat')).toHaveCount(0)
  await expect(scene.locator('.hall-niche')).toHaveCount(2)
  expect(await canvas!.evaluate((c) => c.isConnected)).toBe(true)
  expect((await frames.evaluate((stop) => stop())).bounds).toHaveLength(1)
})

test('на низком качестве фонтан доступен и декорации остаются на месте без анимации', async ({ page }) => {
  const run = { ...hero(), floor: 6, room: 52, roomType: 'fountain', hp: 2 }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript((data) => localStorage.setItem('dnd-crypt-save-v1', JSON.stringify(data)), run)
  await page.goto('./')
  await page.locator('#scr-title .settings-button').click()
  await page.locator('#settings select:has(option[value="high"])').selectOption('low')
  await page.keyboard.press('Escape')
  await page.locator('.slot-row.filled .slot-choice').click()
  const scene = page.locator('#scene')
  await expect(scene).toHaveAttribute('data-air', 'snow')
  await expect(scene.locator('.hall-air i').first()).toHaveCSS('animation-name', 'none')
  const west = scene.locator('.hall-niche.west')
  await expect(west).toBeVisible()
  await expect(scene.locator('.hall-niche.east')).toBeVisible()
  const node = await west.elementHandle()
  const bounds = await watchRoom(page)
  await page.locator('#sc-prop .prop-sp:has(.spring)').click()
  await expect(page.locator('.used .spring')).toBeVisible()
  await bounds()
  expect(await node!.evaluate((c) => c.isConnected)).toBe(true)
  await expect(scene.locator('.hall-niche')).toHaveCount(2)
})

import { test, expect, type Page } from '@playwright/test'
import fighter from '../fixtures/fighter.json' with { type: 'json' }
import { Engine } from '../../src/engine/rules'

import { open, hero, watchErrors } from './helpers'
watchErrors()
const snapshot = async (page: Page, label: string) => {
  if (!process.env.CAPTURE) return
  await page.screenshot({ path: test.info().outputPath(label + '.png'), animations: 'disabled' })
}
test('legacy migration, real melee, ordered impact and return', async ({ page }) => {
  await open(page)
  const actor = page.locator('#sc-hero .hero-sp')
  await page.locator('.enemy-unit').last().click()
  await expect(page.locator('.enemy-unit').last()).toHaveClass(/targeted/)
  await page.waitForTimeout(650)
  await snapshot(page, 'combat')
  expect(await actor.getAttribute('data-offset')).toBeNull()
  await page.evaluate(() => {
    const el = document.querySelector<SVGElement>('.hero-sp')!
    new MutationObserver(() => {
      el.dataset.peak = String(Math.max(Number(el.dataset.peak || 0), Math.abs(Number(el.dataset.offset))))
    }).observe(el, { attributes: true, attributeFilter: ['data-offset'] })
  })
  await page.locator('#btn-attack').click()
  await expect.poll(async () => Number(await actor.getAttribute('data-peak'))).toBeGreaterThan(5)
  // WebKit с программным WebGL может всё ещё показывать замах на 12-й секунде.
  // Проверяем конечную позицию после разблокировки управления в конце хода.
  await expect(page.locator('#btn-menu')).toBeEnabled({ timeout: 65000 })
  await expect(actor).toHaveAttribute('data-offset', '0')
  console.log(
    test.info().project.name,
    await actor.getAttribute('data-layer'),
    await actor.getAttribute('data-peak'),
  )
  expect(await actor.getAttribute('data-layer')).toMatch(/pixi|svg/)
  await expect(page.locator('#log')).toContainText('d20')
  await page.click('#btn-inv')
  await expect(page.locator('#inv-body [data-eq]').first()).toBeDisabled()
  await snapshot(page, 'inventory')
  await page.keyboard.press('Escape')
  await expect(page.locator('#modal-inv')).toBeHidden()
  await expect(page.locator('#root')).not.toHaveAttribute('data-saving')
  await page.reload()
  await page.locator('.slot-row.filled .slot-choice').click()
  await expect(page.locator('#log')).toContainText('d20')
})
test('new hero, preview, tavern toast, first encounter and reduced motion', async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('.slot-choice')).toHaveCount(5)
  await snapshot(page, 'menu')
  await page.locator('.slot-choice').first().click()
  await page.click('#btn-gender-f')
  await page.fill('#inp-name', 'Nara')
  await page.click('#btn-preview')
  await expect(page.locator('.ha-preview .ha-wrist').first()).toBeAttached()
  await snapshot(page, 'creation')
  await page.fill('#inp-name', '<img src=x onerror=1>')
  await page.locator('#btn-start-run').evaluate((button) => {
    const now = Date.now,
      rand = Math.random
    try {
      Date.now = () => 208
      Math.random = () => 0
      ;(button as HTMLButtonElement).click()
    } finally {
      Date.now = now
      Math.random = rand
    }
  })
  await expect(page.locator('.town-toast')).toHaveCount(1)
  const angle = await page.locator('.town-grasp').evaluate((el) => {
    for (const node of [el, el.closest('.town-toast')!])
      for (const a of node.getAnimations()) {
        a.pause()
        a.currentTime = 2600
      }
    const m = (el as SVGGraphicsElement).getCTM()!
    return (Math.atan2(m.b, m.a) * 180) / Math.PI
  })
  expect(Math.abs(angle)).toBeLessThan(9)
  await snapshot(page, 'tavern')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.click('#tv-go')
  await expect(page.locator('#btn-attack')).toBeEnabled()
  await expect(page.locator('#scene')).toHaveClass(/no-anim/)
  await page.click('#btn-attack')
  await expect(page.locator('#btn-menu')).toBeEnabled()
  await expect(page.locator('#log img')).toHaveCount(0)
  await expect(page.locator('#log')).toContainText('<img')
  await expect(page.locator('.hero-sp')).not.toHaveAttribute('data-layer', /pixi/)
})
test('Russian settings persist after a reload', async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('#btn-lang')).toHaveCount(0)
  await expect(page.locator('.title-main')).toHaveText('Склеп Бездны')
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru')
  await page.locator('#scr-title .settings-button').click()
  await page.locator('#settings select').nth(1).selectOption('off')
  await page.keyboard.press('Escape')
  await expect(page.locator('#root')).not.toHaveAttribute('data-saving')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru')
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'off')
  await page.locator('.slot-choice').first().click()
  await expect(page.locator('#btn-preview')).toContainText('Показать')
  await page.click('#btn-create-back')
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru')
})
test('merchant, inventory and equipment persistence', async ({ page }) => {
  const run = hero()
  run.room = 9
  Engine.enterRoom(run)
  await open(page, run)
  const trader = page.locator('.trader-sp')
  const h = await page.locator('.hero-sp').evaluate((el) => el.clientHeight)
  expect(Math.abs((await trader.evaluate((el) => el.clientHeight)) / h - 0.92)).toBeLessThan(0.03)
  await trader.click()
  await expect(page.locator('#shop-body [data-buy]').first()).toBeVisible()
  await snapshot(page, 'merchant')
  await page.locator('#modal-shop .modal-close').click()
  await page.click('#btn-inv')
  await page.locator('#inv-body [data-eq="1"]').click()
  await expect(page.locator('#inv-body .ds-weapon')).not.toHaveClass(/filled/)
  await expect(page.locator('#root')).not.toHaveAttribute('data-saving')
  await page.reload()
  await page.locator('.filled .slot-choice').click()
  await page.click('#btn-inv')
  await expect(page.locator('#inv-body .ds-weapon')).not.toHaveClass(/filled/)
})
test('resize and skip leave no stale transform or duplicate turn', async ({ page }) => {
  await open(page)
  await page.click('#btn-attack')
  await page.setViewportSize({ width: 1600, height: 900 })
  if (await page.isVisible('#skip')) await page.locator('#skip').evaluate((b) => (b as HTMLElement).click())
  await expect(page.locator('#btn-menu')).toBeEnabled()
  await expect(page.locator('.hero-sp')).toHaveCSS('opacity', '1')
  await expect(page.locator('#log p').filter({ hasText: 'Nara (Длинный меч)' })).toHaveCount(1)
})
test('JSON import and export use the versioned envelope', async ({ page }) => {
  await page.goto('./')
  await page.click('#scr-title .settings-button')
  const input = page.locator('input[type=file]')
  page.on('dialog', (d) => d.accept())
  await input.setInputFiles({
    name: 'slot.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(fighter)),
  })
  await expect(page.locator('.slot-row.filled')).toContainText('Nara')
  await page.click('#scr-title .settings-button')
  const download = page.waitForEvent('download')
  await page.click('#settings .gold')
  const file = await download
  expect(file.suggestedFilename()).toBe('crypt-backup.json')
})

test('shop buys, sells, restores equipment and keeps the correct item on hold', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const run = hero()
  run.room = 9
  run.gold = 30
  Engine.enterRoom(run)
  run.merchant = {
    stock: [
      { kind: 'potion', id: 'heal', plus: 0, price: 30 },
      { kind: 'weapon', id: 'longsword', plus: 2, price: 190 },
    ],
  }
  const uid = run.eq.weapon!
  const price = Math.floor(Engine.itemValue(run.inv.find((it) => it.uid === uid)!) * 0.4)
  await open(page, run)
  await page.locator('.trader-sp').click()
  const shop = page.locator('#shop-body')
  const gold = shop.locator('.gold-line b')
  const weapon = shop.locator('.ds-weapon')
  await expect(shop.locator('[data-buy="1"]')).toBeDisabled()
  await shop.locator('[data-buy="0"]').click()
  await expect(gold).toHaveText('0')
  await expect(shop.locator('.ii-name').filter({ hasText: 'Зелье лечения' })).toContainText('×2')
  await shop.locator('[data-hold="0"]').click()
  await expect(shop.locator('.held-line')).toContainText('+2')
  await expect(shop.locator('[data-buy]')).toHaveCount(0)
  await weapon.click()
  await expect(weapon).toBeDisabled()
  await shop.locator(`[data-sell="${uid}"]`).click()
  await expect(gold).toHaveText(String(price))
  await shop.locator('[data-back="0"]').click()
  await expect(gold).toHaveText('0')
  await shop.locator(`[data-eq="${uid}"]`).click()
  await expect(weapon).toHaveClass(/filled/)
  await expect(shop.locator(`[data-sell="${uid}"]`)).toHaveCount(0)
  await page.keyboard.press('Escape')
  await page.click('#btn-inv')
  await expect(page.locator('#inv-body .ds-weapon')).toHaveClass(/filled/)
  await expect(page.locator('#inv-body .ii-name').filter({ hasText: 'Зелье лечения' })).toContainText('×2')
})

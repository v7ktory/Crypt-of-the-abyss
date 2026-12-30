import { expect, test } from '@playwright/test'
import { Engine } from '../../src/engine/rules'
import { hero, open, watchErrors } from './helpers'

watchErrors()
test('меню сбрасывает подтверждение удаления и показывает активный поход в книге рекордов', async ({
  page,
}) => {
  const run = hero()
  run.room = 199
  Engine.enterRoom(run)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, run)
  await page.click('#btn-menu')
  await page.click('#menu-reset')
  await expect(page.locator('#menu-reset')).toContainText('Точно?')
  await page.keyboard.press('Escape')
  await page.click('#btn-menu')
  await expect(page.locator('#menu-reset')).toContainText('Начать заново')
  await page.click('#menu-stats')
  await expect(page.locator('.st-row .st-live')).toContainText(run.name)
  await page.keyboard.press('Escape')
  await expect(page.locator('#modal-stats')).toBeHidden()
  await expect(page.locator('#tb-room')).toContainText('Этаж 20')
})

test('из таверны можно вернуться к выбору этажа и продолжить после загрузки', async ({ page }) => {
  const run = hero()
  run.room = 199
  Engine.enterRoom(run)
  run.deepestFloor = 25
  run.maxHp = run.hp = 500
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, run)
  await page.locator('#ctx-row button').filter({ hasText: 'В таверну' }).click()
  await page.click('#tv-back')
  await expect(page.locator('.pick-floor')).toHaveText(['Этаж 20', 'Этаж 25'])
  await page.click('#picker-back')
  await expect(page.locator('#modal-picker')).toBeHidden()
  await page.click('#tv-back')
  await page.click('[data-floor="25"]')
  const room = page.locator('#tb-room')
  await expect(room).toContainText('Этаж 25 · комната 1 ·')
  await expect(page.locator('#root')).not.toHaveAttribute('data-saving')
  await page.reload()
  await page.locator('.slot-row.filled .slot-choice').click()
  await expect(room).toContainText('Этаж 25 · комната 1 ·')
})

test('алтарь и кнопка ставки обновляются при снятии и возвращении последней вещи', async ({ page }) => {
  const run = hero()
  run.room = 3
  run.roomType = 'slot'
  run.section = { active: true, len: 4, idx: 2, keyTaken: false, slotIdx: 2, slotBet: 5 }
  run.gold = 0
  for (const slot of Object.keys(run.eq)) if (slot !== 'weapon') run.eq[slot] = null
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, run)
  const dice = page.locator('.sm-dice')
  const wager = page.getByRole('button', { name: /Ставка предметом/ })
  await expect(wager).toBeVisible()
  await page.click('#btn-inv')
  await page.click('#inv-body [data-slot=weapon]')
  await page.keyboard.press('Escape')
  await expect(wager).toHaveCount(0)
  await expect(page.locator('.sm-bet')).toHaveText('нечем ставиться')
  await expect(dice).not.toHaveAttribute('role', 'button')
  await page.click('#btn-inv')
  await page.click('#inv-body [data-eq="' + run.eq.weapon + '"]')
  await page.keyboard.press('Escape')
  await expect(wager).toBeVisible()
  await dice.click()
  await expect(page.locator('#pop-panel button')).toHaveCount(1)
})

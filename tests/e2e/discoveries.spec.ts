import { test, expect } from '@playwright/test'
import { hero, open, watchErrors, skipWhenShown } from './helpers'
import { watchRoom } from './sceneBounds'
import fighter from '../fixtures/fighter.json' with { type: 'json' }

watchErrors()
function cleared(room: number) {
  const s = hero()
  return {
    ...s,
    room,
    roomCleared: true,
    roomType: 'combat',
    seed: 7,
    stats: { ...s.stats, dex: 8 },
    hp: 10,
    maxHp: 12,
    gold: 20,
  }
}

test('бочка доступна после победы, пропуск и загрузка сохраняют обломки и награду', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Проверка 3D с боем')
  await open(page, {
    ...fighter,
    room: 1,
    seed: 36,
    enemies: [{ ...fighter.enemies[0], ac: 5, hp: 1 }],
    turnQueue: fighter.turnQueue.slice(0, 2),
  })
  await expect(page.locator('.discovery')).toHaveCount(0)
  await page.click('#btn-attack')
  await expect(page.locator('#btn-advance')).toBeEnabled({ timeout: 35000 })
  const arena = await watchRoom(page)
  const skipped = await skipWhenShown(page, '.discovery[data-revealing]')
  await page.click('.find-target')
  await skipped()
  await arena()
  await expect(page.locator('.discovery')).toHaveAttribute('data-spent', 'open')
  await expect(page.locator('.find-burst')).toHaveCount(0)
  const gold = await page.locator('#tb-gold').innerText()
  await expect(page.locator('#log')).toContainText('Старая бочка')
  await expect(page.locator('#root')).not.toHaveAttribute('data-saving')
  await page.reload()
  await page.locator('.slot-row.filled .slot-choice').click()
  await expect(page.locator('.find-target')).toBeDisabled()
  await expect(page.locator('#tb-gold')).toHaveText(gold)
  await expect(page.locator('#ctx-row button')).toHaveCount(0)
})

test('саркофаг предупреждает об игле, снятие позолоты безопасно и исключает повторное вскрытие', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const run = cleared(5)
  await page.addInitScript((data) => localStorage.setItem('dnd-crypt-save-v1', JSON.stringify(data)), run)
  await page.goto('./')
  await page.locator('#scr-title .settings-button').click()
  await page.locator('#settings select:has(option[value="high"])').selectOption('low')
  await page.keyboard.press('Escape')
  await page.locator('.slot-row.filled .slot-choice').click()
  const arena = await watchRoom(page)
  await expect(page.locator('#find-detail')).toContainText('Игла')
  await page.locator('#ctx-row button').filter({ hasText: 'Снять позолоту' }).click()
  await arena()
  await expect(page.locator('.find-target')).toBeDisabled()
  await expect(page.locator('.discovery')).toHaveAttribute('data-spent', 'salvage')
  await expect(page.locator('#tb-gold')).toHaveText('💰 22')
  await expect(page.locator('.hp-txt').first()).toHaveText('10/12')
  await expect(page.locator('#log')).not.toContainText('Игла саркофага')
})

for (const [room, name] of [
  [3, 'Тайник под плитой'],
  [5, 'Древний саркофаг'],
] as const) {
  test(name + ' открывается с клавиатуры без смещения арены', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Объёмная сцена')
    await open(page, cleared(room))
    const arena = await watchRoom(page)
    const needle = await page.evaluateHandle(() => {
      let fired = false
      const watcher = new MutationObserver((records) => {
        for (const record of records)
          for (const n of record.addedNodes)
            if (n instanceof Element && n.matches('.tomb-needle')) fired = true
      })
      watcher.observe(document.querySelector('#sc-fx')!, { childList: true })
      return () => {
        watcher.disconnect()
        return fired
      }
    })
    await page.locator('.find-target').press('Enter')
    await expect(page.locator('.discovery')).toHaveAttribute('data-spent', 'open')
    await arena()
    expect(await needle.evaluate((read) => read())).toBe(room === 5)
    await expect(page.locator('.tomb-needle')).toHaveCount(0)
    await expect(page.locator('#log')).toContainText(name)
    await expect(page.locator('.find-burst')).toHaveCount(0)
    if (room === 5) {
      await expect(page.locator('#log')).toContainText('Игла саркофага')
      await expect(page.locator('.hp-txt').first()).toHaveText('7/12')
    }
  })
}

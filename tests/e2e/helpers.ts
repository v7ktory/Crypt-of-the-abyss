import { test, expect, type Page } from '@playwright/test'
import fighter from '../fixtures/fighter.json' with { type: 'json' }
import { Engine } from '../../src/engine/rules'
import type { HeroClass } from '../../src/engine/types'
const faults = new WeakMap<Page, string[]>()
export function watchErrors() {
  test.beforeEach(({ page }) => {
    const errors: string[] = []
    faults.set(page, errors)
    page.on('pageerror', (err) => errors.push(err.stack ?? err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    page.on('response', (resp) => {
      if (resp.status() >= 400) errors.push(resp.url())
    })
  })
  test.afterEach(({ page }) => expect(faults.get(page)).toEqual([]))
}
export async function open(page: Page, run: unknown = fighter) {
  await page.addInitScript((data) => localStorage.setItem('dnd-crypt-save-v1', JSON.stringify(data)), run)
  await page.goto('./')
  await page.locator('.slot-row.filled .slot-choice').click()
  await expect(page.locator('#scr-game')).toBeVisible()
}
export function hero(cls: HeroClass = 'fighter') {
  return Engine.newGame({ cls, name: 'Nara', stats: fighter.stats, seed: 208, gender: 'f' })
}

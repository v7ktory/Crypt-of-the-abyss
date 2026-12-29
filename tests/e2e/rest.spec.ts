import { test, expect, type Page, type TestInfo } from '@playwright/test'
import { hero, open, watchErrors } from './helpers'
import { watchRoom } from './sceneBounds'
watchErrors()

function injured() {
  const run = hero()
  run.hp = 2
  run.room = 4
  run.roomType = 'fountain'
  run.lastRestRoom = -99
  return run
}

async function camp(page: Page) {
  await page.click('#btn-shortrest')
  await page.click('#rest-go')
}

async function capture(page: Page, info: TestInfo, name: string, delay: number) {
  if (!process.env.CAPTURE) return
  await page.waitForTimeout(delay)
  await page.screenshot({
    path: info.outputPath(name + '.png'),
    clip: (await page.locator('#scene').boundingBox())!,
  })
}

test('camp lights a fire with the equipped hero and starts cooldown', async ({ page }, info) => {
  const run = injured()
  await open(page, run)
  const checkBounds = await watchRoom(page)
  await camp(page)
  await expect(page.locator('.camp-scene .ha-model')).toBeVisible()
  await capture(page, info, 'camp', 1510)
  await expect(page.locator('.rest-scene')).toHaveCount(0)
  await expect(page.locator('.hp-txt').first()).toHaveText(run.maxHp + '/' + run.maxHp)
  await checkBounds()
  await page.click('#btn-shortrest')
  await expect(page.locator('#rest-go')).toBeDisabled()
})

test('fountain flows once, heals and resets camp cooldown', async ({ page }, info) => {
  const run = injured()
  run.lastRestRoom = run.room
  await open(page, run)
  const checkBounds = await watchRoom(page)
  await page.locator('#sc-prop .prop-sp:has(.spring)').click()
  await expect(page.locator('.spring-scene')).toBeVisible()
  await capture(page, info, 'spring', 915)
  await expect(page.locator('.rest-scene')).toHaveCount(0)
  await expect(page.locator('.used .spring')).toBeVisible()
  await expect(page.locator('.used .spring-gem')).toBeHidden()
  await expect(page.locator('.hp-txt').first()).toHaveText(run.maxHp + '/' + run.maxHp)
  await expect(page.locator('#ctx-row button')).toHaveCount(0)
  await checkBounds()
  await page.click('#btn-shortrest')
  await expect(page.locator('#rest-go')).toBeEnabled()
})

// Headless WebKit can take longer than the entire scene to paint the two
// stable frames required by Playwright's pointer click on software rendering.
async function skip(page: Page, selector = '#skip') {
  const button = page.locator(selector)
  await expect(button).toBeVisible()
  if (page.context().browser()?.browserType().name() === 'webkit') await button.dispatchEvent('click')
  else await button.click()
}

test('skip camp and sanctuary fountain without leaving effects', async ({ page }) => {
  const run = injured()
  run.roomType = 'sanctuary'
  await open(page, run)
  const checkBounds = await watchRoom(page)
  await camp(page)
  await skip(page)
  await expect(page.locator('.rest-scene')).toHaveCount(0)
  await page.locator('#ctx-row button').filter({ hasText: '💧' }).click()
  await expect(page.locator('.spring-scene')).toBeVisible()
  await skip(page)
  await expect(page.locator('.rest-scene')).toHaveCount(0)
  await expect(page.locator('.used .spring')).toBeVisible()
  await checkBounds()
})

test('instant rest resolves both actions without a scene', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, injured())
  const checkBounds = await watchRoom(page)
  await page.evaluate(() => {
    const scene = document.querySelector('#scene')!
    new MutationObserver((records) => {
      for (const record of records)
        for (const child of record.addedNodes)
          if (child instanceof Element && child.matches('.rest-scene'))
            scene.setAttribute('data-played', 'yes')
    }).observe(scene, { childList: true })
  })
  await camp(page)
  await page.locator('#sc-prop .prop-sp:has(.spring)').click()
  await expect(page.locator('.used .spring')).toBeVisible()
  await expect(page.locator('#scene')).not.toHaveAttribute('data-played', 'yes')
  await checkBounds()
})

test('tavern camp uses its own visible skip button', async ({ page }) => {
  const run = injured()
  run.floor = 20
  run.room = 291
  await open(page, run)
  await page.locator('#ctx-row button').filter({ hasText: '🍺' }).click()
  await page.click('#tv-rest')
  await page.click('#rest-go')
  await skip(page, '#scr-tavern .camp-scene button')
  await expect(page.locator('.rest-scene')).toHaveCount(0)
  await expect(page.locator('#tv-back')).toBeVisible()
})

test('fast vault fountain leaves all three chests untouched', async ({ page }) => {
  const run = injured()
  run.roomType = 'vault'
  run.vaultLeft = 3
  await open(page, run)
  const checkBounds = await watchRoom(page)
  await page.click('#btn-speed')
  await page.locator('#sc-prop .prop-sp:has(.spring)').click()
  await expect(page.locator('.spring-scene')).toBeVisible()
  await expect(page.locator('#skip')).toHaveCount(0)
  await expect(page.locator('.used .spring')).toBeVisible()
  await expect(page.locator('.vc:not(.opened)')).toHaveCount(3)
  await checkBounds()
})

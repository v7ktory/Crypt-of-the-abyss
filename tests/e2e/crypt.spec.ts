import { expect, test } from '@playwright/test'
import { open, watchErrors } from './helpers'
watchErrors()

test('3D crypt casts moving shadows and restores 2D on demand', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'This project provides WebGL2 through SwiftShader')
  await open(page)
  const room = page.locator('.crypt-3d canvas')
  const shadows = page.locator('#scene .floor-shadow')
  await expect(room).toBeVisible()
  await expect(shadows).toHaveCount(await page.locator('#scene .hero-sp,#scene .enemy-sp').count())
  const hero = page.locator('.hero-sp')
  await hero.evaluate((svg) => {
    const id = svg.querySelector('.ha-model')!.id
    const cast = document.querySelector<SVGUseElement>(`.floor-shadow use[href="#${id}"]`)!.ownerSVGElement!
    const position = () => new DOMMatrix(getComputedStyle(cast).transform).e
    const initial = position()
    new MutationObserver(() => {
      svg.setAttribute('data-shadow-delta', String(Math.abs(position() - initial)))
      if (Math.abs(position() - initial) > 5) svg.setAttribute('data-cast-moved', 'true')
    }).observe(cast, { attributes: true, attributeFilter: ['style'] })
  })
  await page.click('#btn-attack')
  await expect(hero).toHaveAttribute('data-cast-moved', 'true')
  await expect(page.locator('#btn-menu')).toBeEnabled({ timeout: 65000 })
  await expect.poll(async () => Number(await hero.getAttribute('data-shadow-delta'))).toBeLessThan(2)
  await page.locator('#topbar .settings-button').click()
  const quality = page.locator('#settings select:has(option[value="high"])')
  await quality.selectOption('low')
  await expect(room).toBeHidden()
  await expect(shadows).toHaveCount(0)
  await expect(page.locator('#scene .sc-wall')).toBeVisible()
  await quality.selectOption('high')
  await expect(room).toBeVisible()
  await expect(shadows.first()).toBeVisible()
  await expect(page.locator('#scene .sc-wall')).toBeHidden()
})

test('3D crypt returns after WebGL context loss', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Requires WEBGL_lose_context')
  await open(page)
  const scene = page.locator('#scene')
  await expect(scene).toHaveClass(/has-crypt/)
  const gl = await page
    .locator('.crypt-3d canvas')
    .evaluateHandle((canvas) =>
      (canvas as HTMLCanvasElement).getContext('webgl2')!.getExtension('WEBGL_lose_context')!,
    )
  await gl.evaluate((api) => api.loseContext())
  await expect(scene).not.toHaveClass(/has-crypt/)
  await expect(page.locator('#scene .sc-floor')).toBeVisible()
  await gl.evaluate((api) => api.restoreContext())
  await expect(scene).toHaveClass(/has-crypt/)
  await expect(page.locator('#btn-attack')).toBeEnabled()
})

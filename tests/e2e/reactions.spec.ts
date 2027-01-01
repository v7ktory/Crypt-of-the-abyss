import { test, expect, type Page } from '@playwright/test'
import { open, watchErrors } from './helpers'
import { recordFrames } from './sceneBounds'
import fighter from '../fixtures/fighter.json' with { type: 'json' }

watchErrors()

const cases = [
  { seed: 84, id: 'orc', labels: ['парирование', 'блок'], effects: ['parry', 'block'] },
  { seed: 14, id: 'goblin', labels: ['блок', 'уклонение'], effects: ['block', 'dodge'] },
  { seed: 68, id: 'orc', labels: ['парирование', 'КРИТ!'], effects: ['parry', 'hit'] },
]

async function duel(page: Page, seed: number, id: string) {
  await open(page, {
    ...fighter,
    seed,
    hp: 100,
    maxHp: 100,
    turnQueue: fighter.turnQueue.slice(0, 2),
    enemies: [{ ...fighter.enemies[0], id, hp: 100, maxHp: 100, ac: 15 }],
  })
  await page.locator('#topbar .settings-button').click()
  await page.locator('#settings select:has(option[value="high"])').selectOption('low')
  await page.keyboard.press('Escape')
}

test('мгновенный бой сохраняет подписи защиты без анимаций', async ({ page }) => {
  await duel(page, 54, 'orc')
  await page.click('#btn-speed')
  await page.click('#btn-speed')
  const capture = await page.evaluateHandle(() => {
    const labels: string[] = []
    const observer = new MutationObserver((records) => {
      for (const r of records)
        for (const e of r.addedNodes)
          if (e instanceof Element && e.matches('.float.miss,.v-guard,.v-slash')) labels.push(e.textContent!)
    })
    observer.observe(document.querySelector('#sc-fx')!, { childList: true })
    return () => {
      observer.disconnect()
      return labels
    }
  })
  await page.click('#btn-attack')
  await expect(page.locator('#btn-attack')).toBeEnabled()
  expect(await capture.evaluate((stop) => stop())).toEqual(['уклонение', 'парирование'])
})

for (const { seed, id, labels, effects } of cases) {
  test(`защита в бою — ${labels.join(' и ')}`, async ({ page }) => {
    await duel(page, seed, id)
    if (effects.includes('hit')) await page.click('#btn-speed')
    const frames = await recordFrames(page)
    const capture = await page.evaluateHandle(() => {
      const labels: string[] = []
      const effects: string[] = []
      const floats: string[] = []
      let clearOfCard = false
      const joints: string[] = []
      const observer = new MutationObserver((records) => {
        for (const record of records)
          for (const el of record.addedNodes) {
            if (!(el instanceof Element)) continue
            if (el.matches('.rb-res')) labels.push(el.textContent!.split(' — ').at(-1)!)
            if (el.matches('.float.miss')) {
              if (!floats.length)
                clearOfCard =
                  el.getBoundingClientRect().bottom <
                  document.querySelector('.enemy-unit .e-card')!.getBoundingClientRect().top
              floats.push(el.textContent!)
            }
            if (el.matches('.v-slash')) effects.push('hit')
            if (el.matches('.v-guard')) effects.push(el.classList[1])
            if (el.matches('.v-guard,.float.crit')) {
              const target = labels.length === 1 ? '.enemy-sp' : '.hero-sp'
              const part = el.matches('.block')
                ? target === '.hero-sp'
                  ? '.ha-shield'
                  : '.dd-arm-r'
                : el.matches('.parry')
                  ? '.be-elbow'
                  : '.ha-chest'
              const joint = document.querySelector(target + ' ' + part)!
              if (joint.getAnimations().some((a) => !('animationName' in a))) joints.push(part)
            }
          }
      })
      observer.observe(document.querySelector('#sc-fx')!, { subtree: true, childList: true })
      return () => {
        observer.disconnect()
        return { labels, effects, joints, floats, clearOfCard }
      }
    })
    await page.click('#btn-attack')
    await expect(page.locator('#btn-attack')).toBeEnabled({ timeout: 60000 })
    const result = await capture.evaluate((stop) => stop())
    expect(result.labels).toEqual(labels)
    expect(result.effects).toEqual(effects)
    expect(result.clearOfCard).toBe(true)
    expect(result.floats).toEqual(labels.filter((label) => label !== 'КРИТ!'))
    expect(result.joints).toHaveLength(2)
    expect((await frames.evaluate((stop) => stop())).bounds).toHaveLength(1)
    await expect(page.locator('#sc-fx .v-guard')).toHaveCount(0)
    await expect
      .poll(() =>
        page
          .locator('.hero-sp,.enemy-sp')
          .evaluateAll(
            (nodes) =>
              nodes
                .flatMap((node) => node.getAnimations({ subtree: true }))
                .filter((a) => !('animationName' in a)).length,
          ),
      )
      .toBe(0)
  })
}

import { test, expect, type Page } from '@playwright/test'
import fighter from '../fixtures/fighter.json' with { type: 'json' }
import { FEATS } from '../../src/engine/data'
import { Engine } from '../../src/engine/rules'
import type { GameState, HeroClass } from '../../src/engine/types'
import { open, hero, watchErrors } from './helpers'
import { recordFrames } from './sceneBounds'
watchErrors()

async function setDesktopSize(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height })
  await expect
    .poll(() =>
      page.locator('#root').evaluate((node) => {
        const { left, top, right, bottom } = node.getBoundingClientRect()
        return [left, top, right, bottom].map(Math.round)
      }),
    )
    .toEqual([0, 0, width, height])
}

test.describe('extended desktop coverage', () => {
  test('all ten previews repeat without starting a run', async ({ page }) => {
    await page.goto('./')
    await page.locator('.slot-choice').first().click()
    for (const gender of ['m', 'f']) {
      await page.click('#btn-gender-' + gender)
      for (const cls of ['fighter', 'paladin', 'rogue', 'bard', 'sorcerer']) {
        await page.click('[data-class="' + cls + '"]')
        await page.click('#btn-preview')
        await page.click('#btn-preview')
        await expect(page.locator('#cre-figure')).toHaveAttribute(
          'data-key',
          cls + (gender === 'f' ? '-f' : ''),
        )
        expect(
          await page.locator('.ha-preview').evaluate((el) => el.getAnimations({ subtree: true }).length),
        ).toBeGreaterThan(0)
      }
    }
    await page.click('#btn-create-back')
    await expect(page.locator('.slot-row.filled')).toHaveCount(0)
  })
  test('desktop viewport sweep fills the window and keeps both side panels', async ({ page }) => {
    await open(page)
    for (const [width, height] of [
      [1280, 720],
      [1366, 768],
      [1440, 900],
      [1920, 1080],
      [2560, 1440],
      [1920, 940],
      [1536, 730],
      [2560, 1080],
    ]) {
      await setDesktopSize(page, width, height)
      const errors = await page.evaluate(() => {
        const problems: string[] = []
        const scene = document.getElementById('scene')!.getBoundingClientRect()
        const game = document.getElementById('scr-game')!
        const bounds = game.getBoundingClientRect()
        const hero = document.getElementById('hero-panel')!
        const log = document.getElementById('log-panel')!
        const left = hero.getBoundingClientRect()
        const right = log.getBoundingClientRect()
        const scale = Math.min(innerWidth / 1920, innerHeight / 1080)
        if (
          Math.abs(bounds.left) > 1 ||
          Math.abs(bounds.right - innerWidth) > 1 ||
          Math.abs(bounds.top) > 1 ||
          Math.abs(bounds.bottom - innerHeight) > 1
        )
          problems.push('Game does not fill the viewport')
        if (
          hero.offsetWidth !== 350 ||
          log.offsetWidth !== 320 ||
          left.left > 21 * scale ||
          innerWidth - right.right > 21 * scale
        )
          problems.push('Side panels moved away from the window edges')
        for (const gap of [scene.left - left.right, right.left - scene.right]) {
          if (gap < 0 || gap > 21 * scale) problems.push('Arena does not fill the centre column')
        }
        const bottom = bounds.bottom - parseFloat(getComputedStyle(game).paddingBottom)
        if (bottom - scene.bottom > 24 * scale) problems.push('Unused space below the arena')
        for (const panel of document.querySelectorAll('#hero-panel,#log-panel,.turn-line,#ctx-row')) {
          if (panel.getBoundingClientRect().top >= scene.bottom)
            problems.push('Panel below arena: ' + panel.id)
        }
        for (const node of document.querySelectorAll<HTMLElement>(
          '#topbar button,#act-combat button,#scene,.hero-sp,.enemy-sp,#scr-game,#topbar,#act-combat',
        )) {
          const r = node.getBoundingClientRect()
          if (!r.width) continue
          if (
            r.left < -2 ||
            r.right > innerWidth + 2 ||
            r.top < -2 ||
            r.bottom > innerHeight + 2 ||
            node.scrollWidth > node.clientWidth + 3
          )
            problems.push(
              [node.id || node.tagName, r.left, r.right, r.bottom, node.scrollWidth, node.clientWidth].join(
                '/',
              ),
            )
        }
        return problems
      })
      expect.soft(errors, String(width)).toEqual([])
    }
  })
  test('vault victory and return to town', async ({ page }) => {
    const run = hero()
    run.room = 149
    run.dragonSlain = true
    Engine.enterRoom(run)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await open(page, run)
    for (let i = 0; i < 3; i++) await page.locator('#ctx-row button').first().click()
    await expect(page.locator('#modal-victory')).toBeVisible()
    await page.locator('#victory-body button').first().click()
    await expect(page.locator('#tv-next')).toBeVisible()
  })
  test('lethal enemy initiative clears only the fallen class', async ({ page }) => {
    const run = structuredClone(fighter) as GameState
    run.hp = 1
    run.turnIdx = 1
    run.enemies[0].atkAdd = 100
    run.enemies[0].dmgAdd = 100
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.addInitScript((data) => localStorage.setItem('dnd-crypt-save-v1', JSON.stringify(data)), run)
    await page.goto('./')
    await page.locator('.filled .slot-choice').click()
    await expect(page.locator('#scr-death')).toBeVisible()
    await page.click('#btn-death-menu')
    await expect(page.locator('.filled.slot-row')).toHaveCount(0)
  })
})
function encounter(cls: HeroClass) {
  const run = hero(cls)
  Object.assign(run, {
    phase: 'combat',
    room: 1,
    roomType: 'combat',
    uidSeq: 6,
    turnQueue: fighter.turnQueue.slice(0, 2),
    enemies: [{ ...fighter.enemies[0], maxHp: 500, hp: 500 }],
    hp: 500,
    maxHp: 500,
  })
  return run
}
for (const cls of ['fighter', 'paladin', 'bard', 'sorcerer', 'rogue'] as const) {
  test(cls + ' melee and enemy response at fast tempo', async ({ page }) => {
    const run = encounter(cls)
    run.enemies[0].id = 'rat'
    await open(page, run)
    await page.click('#btn-speed')
    await page.waitForTimeout(500)
    await page.evaluate(() => {
      for (const node of document.querySelectorAll<SVGElement>('.hero-sp,.enemy-sp')) {
        new MutationObserver(() => {
          if (Math.abs(Number(node.dataset.offset)) > 5) node.dataset.moved = 'yes'
        }).observe(node, { attributes: true, attributeFilter: ['data-offset'] })
      }
    })
    await page.click('#btn-attack')
    for (const key of ['.hero-sp', '.enemy-sp']) {
      await expect(page.locator(key)).toHaveAttribute('data-moved', 'yes')
      await expect(page.locator(key)).toHaveAttribute('data-offset', '0')
    }
    await expect(page.locator('#btn-attack')).toBeEnabled()
  })
}
test('a shortbow fires a projectile without closing the gap', async ({ page }) => {
  const run = encounter('rogue')
  run.eq.weapon = run.inv.find((it) => it.id === 'shortbow')!.uid
  await open(page, run)
  await page.click('#btn-attack')
  await expect(page.locator('.v-bolt')).toBeAttached()
  await expect(page.locator('.hero-sp')).not.toHaveAttribute('data-layer', /./)
  await page.click('#skip')
  await expect(page.locator('#btn-attack')).toBeEnabled()
})
test('spell projectile, area effect and declining the second cast', async ({ page }) => {
  const run = encounter('sorcerer')
  run.level = 4
  run.sorcPts = run.sorcPtsMax = 4
  await open(page, run)
  await page.click('#btn-spells')
  await page.click('[data-cast=firebolt]')
  await expect(page.locator('.fx-proj')).toBeAttached()
  const reflection = page.locator('.hall-reflection')
  await expect(reflection).toHaveCSS('color', 'rgb(255, 118, 37)')
  await expect(page.locator('#btn-spells')).toBeEnabled()
  await expect(reflection).toHaveCSS('opacity', '0')
  await page.click('#btn-spells')
  await page.click('[data-cast=burninghands]')
  await expect(page.locator('#btn-endturn')).toBeEnabled()
  await page.click('#btn-endturn')
  await expect(page.locator('#btn-attack')).toBeEnabled()
})
test('the floor 20 tavern merchant opens the shop and can hold a purchase', async ({ page }) => {
  const run = hero()
  run.room = 199
  Engine.enterRoom(run)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, run)
  await page.locator('#ctx-row button').filter({ hasText: 'В таверну' }).click()
  await page.locator('.tavern-npc[role=button]').click()
  await expect(page.locator('#shop-body [data-buy]').first()).toBeVisible()
  await page.locator('#shop-body [data-hold]').first().click()
  await expect(page.locator('#shop-body [data-hold]:enabled')).toHaveCount(0)
})
test('instant attacks clear the encounter and rewards survive reload', async ({ page }) => {
  const run = encounter('fighter')
  run.enemies[0].hp = 1
  run.enemies[0].ac = 1
  await open(page, run)
  await page.click('#btn-speed')
  await page.click('#btn-speed')
  for (let i = 0; i < 4 && (await page.isVisible('#btn-attack')); i++) await page.click('#btn-attack')
  await expect(page.locator('#btn-advance')).toBeEnabled()
  const log = await page.locator('#log').innerText()
  await expect(page.locator('#root')).not.toHaveAttribute('data-saving')
  await page.reload()
  await page.locator('.slot-row.filled .slot-choice').click()
  await expect(page.locator('#btn-advance')).toBeEnabled()
  expect(await page.locator('#log').innerText()).toEqual(log)
})
// Exercise the actual director independently of enemy AI choosing an attack.
// Bundle only the public module for this test, leaving the game build untouched.
test('all 36 models articulate and die at 1x and 2.2x and stay still in instant mode', async ({ page }) => {
  const { build } = await import('vite')
  const { Sprites } = await import('../../src/renderer/sprites')
  const { ENEMIES, ETYPES } = await import('../../src/engine/data')
  const sprites = new Map(
    Object.entries(ENEMIES).map(([id, e]) => [
      e.sprite,
      { id, family: e.etype || ETYPES[id], art: Sprites.svg(e.sprite, 'enemy-sp', {}) },
    ]),
  )
  expect(sprites.size).toBe(36)
  const output = await build({
    configFile: false,
    logLevel: 'error',
    build: {
      write: false,
      lib: { entry: 'src/renderer/presentation.js', name: 'Director', formats: ['iife'] },
    },
  })
  const bundle = Array.isArray(output) ? output[0] : output
  if (!('output' in bundle)) throw Error('Missing test bundle')
  const code = bundle.output.find((c) => c.type === 'chunk')!.code
  await page.goto('./')
  await expect(page.locator('.slot-choice')).toHaveCount(5)
  await page.addScriptTag({ content: code })
  const problems = await page.evaluate(
    (models) => {
      const create = (window as unknown as { Director: typeof import('../../src/renderer/presentation') })
        .Director.createCombatDirector
      const scene = document.createElement('section')
      document.body.append(scene)
      const problems: string[] = []
      for (const { id, family, art } of models) {
        scene.innerHTML = '<div id="sc-fx"></div>' + art
        const sp = scene.querySelector('svg')!
        const model = sp.querySelector('.be-model')!
        const part =
          model.querySelector<SVGGraphicsElement>('[data-attack]') ||
          model.querySelector<SVGGraphicsElement>('.dd-arm-l') ||
          model.querySelector<SVGGraphicsElement>('.dd-head')!
        if (!part.getBBox().height || !part.getScreenCTM()) problems.push(id + ' pivot')
        for (const speed of [1, 2.2, 0]) {
          const director = create({
            scene,
            unit: () => sp,
            point: () => ({ x: 50, y: 50 }),
            tempo: () => speed,
          })
          director.prepare({ t: 'eatk', uid: 1 }, 'fighter')
          director.death({ id, uid: 1 }, family)
          for (const [node, base] of [
            [part, 650],
            [sp, 630],
          ] as const) {
            const anim = node.getAnimations().find((a) => !('animationName' in a))
            if (
              !speed
                ? !!anim
                : !anim || Math.abs(Number(anim.effect?.getTiming().duration) - base / speed) > 0.1
            )
              problems.push(id + ' @' + speed + ' ' + base)
          }
          for (const a of scene.getAnimations({ subtree: true })) a.cancel()
        }
      }
      scene.remove()
      return problems
    },
    [...sprites.values()],
  )
  expect(problems).toEqual([])
})
test('a new expedition reaches rewards, resumes and advances without replay', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  await page.locator('.slot-choice').first().click()
  await page.fill('#inp-name', 'Ira')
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
  await page.click('#tv-go')
  await expect(page.locator('#btn-attack')).toBeEnabled()
  for (let n = 0; n < 10 && (await page.isVisible('#btn-attack')); n++) await page.click('#btn-attack')
  await expect(page.locator('#btn-advance')).toBeEnabled()
  const log = await page.locator('#log').innerText()
  await page.click('#btn-menu')
  await page.click('#menu-save-exit')
  await expect(page.locator('#root')).not.toHaveAttribute('data-saving')
  await page.reload()
  await page.locator('.slot-row.filled .slot-choice').click()
  await expect(page.locator('#btn-advance')).toBeEnabled()
  expect(await page.locator('#log').innerText()).toBe(log)
  const transition = await recordFrames(page)
  await page.click('#btn-advance')
  await expect(page.locator('#tb-room')).toContainText('комната 2')
  expect((await transition.evaluate((stop) => stop())).bounds).toHaveLength(1)
})
test('room nine guardian and second wind leave the main action available', async ({ page }) => {
  const run = hero()
  run.room = 8
  run.hp = 400
  run.maxHp = 500
  Engine.enterRoom(run)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, run)
  await expect(page.locator('.enemy-unit.boss')).toBeVisible()
  await page.click('#btn-abilities')
  await page.locator('.pp-item').filter({ hasText: 'Второе дыхание' }).click()
  await expect(page.locator('#log')).toContainText('Второе дыхание')
  await expect(page.locator('#btn-attack')).toBeEnabled()
  await page.click('#btn-abilities')
  await expect(page.locator('.pp-item').filter({ hasText: 'Второе дыхание' })).toBeDisabled()
})

test('Russian sidebar and keyboard share the paladin smite toggle', async ({ page }) => {
  const run = encounter('paladin')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript((data) => localStorage.setItem('dnd-crypt-save-v1', JSON.stringify(data)), run)
  await page.goto('./')
  await page.locator('.slot-row.filled .slot-choice').click()
  const side = page.locator('.hero-actions')
  const smite = side.getByRole('button', { name: 'Божественная кара' })
  await expect(smite).toHaveAttribute('aria-pressed', 'false')
  await smite.press('Enter')
  await expect(smite).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#btn-smite')).toHaveClass(/\bon\b/)
  await expect(side.getByRole('button', { name: 'Щит веры' })).toBeEnabled()
  await page.click('#btn-smite')
  await expect(smite).toHaveAttribute('aria-pressed', 'false')
  expect(
    await side
      .locator('.hero-key')
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('aria-label')).join(' ')),
  ).not.toMatch(/[a-z]/i)
  await setDesktopSize(page, 1600, 900)
  await expect(smite).toBeInViewport({ ratio: 0.999 })
  const label = side.locator('#btn-attack .command-name')
  expect(await label.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
})

test('room actions stay within the hero panel when a fountain, chest and tavern coexist', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const run = { ...hero(), floor: 20, room: 291, roomType: 'vault', vaultLeft: 3, hp: 2 }
  await open(page, run)
  const actions = page.locator('#hero-panel #ctx-row button')
  await expect(actions).toHaveCount(3)
  for (const [width, height] of [
    [1920, 1080],
    [1920, 940],
    [1280, 720],
  ]) {
    await setDesktopSize(page, width, height)
    const frames = await recordFrames(page)
    for (const button of await actions.all()) await expect(button).toBeInViewport({ ratio: 0.98 })
    if (width === 1280) {
      await actions.filter({ hasText: '💧' }).click()
      await expect(actions).toHaveCount(2)
      await actions.filter({ hasText: '📦' }).click()
      await expect(page.locator('.vc.opened')).toHaveCount(1)
    }
    expect((await frames.evaluate((stop) => stop())).bounds).toHaveLength(1)
  }
})

test('exhausted feat choices in a legacy save grant one usable stat reward', async ({ page }) => {
  const run = hero()
  run.level = 40
  run.room = 3
  run.roomType = 'chest'
  run.stats = { ...run.stats, str: 19 }
  run.feats = Object.keys(FEATS).filter((id) => !Engine.featClassLock(run, id))
  run.pendingFeat = true
  await open(page, run)
  const plus = page.locator('#asi-rows [data-ab="str"][data-dir="1"]')
  const confirm = page.locator('#lvl-ok2')
  await plus.click()
  await expect(confirm).toBeDisabled()
  await plus.click()
  await expect(page.locator('#asi-rows .ab-save.spent')).toContainText('20 (+2 хитов')
  await confirm.click()
  await expect(page.locator('#modal-level')).toBeHidden()
  await expect(page.locator('#root')).not.toHaveAttribute('data-saving')
  await page.reload()
  await page.locator('.slot-row.filled .slot-choice').click()
  await expect(page.locator('#scr-game')).toBeVisible()
  await expect(page.locator('#modal-level')).toBeHidden()
  await expect(page.locator('#log')).toContainText('Улучшение характеристик применено.')
})

test('talisman retreat restores the hero and survives reload', async ({ page }) => {
  const run = structuredClone(fighter) as GameState
  run.room = 2
  run.hp = 1
  run.turnIdx = 1
  Object.assign(run.enemies[0], { atkAdd: 100, dmgAdd: 100 })
  Engine.grantTalisman(run, [])
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, run)
  await expect(page.locator('#btn-advance')).toBeEnabled()
  await expect(page.locator('#log')).toContainText('восстаёт из небытия и отступает')
  await expect(page.locator('#root')).not.toHaveAttribute('data-saving')
  await page.reload()
  await page.locator('.filled .slot-choice').click()
  await expect(page.locator('#btn-advance')).toBeEnabled()
  await expect(page.locator('#log')).toContainText('восстаёт из небытия и отступает')
})

test('клинок воина целиком помещается в текстуру атаки PixiJS', async ({ page }) => {
  // Проверяем растровый слой оружия. В исходном SVG клинок был целым даже при обрезке в бою.
  await page.addInitScript(() => {
    const atlases: Blob[] = []
    Object.assign(window, { atlases })
    const create = URL.createObjectURL
    URL.createObjectURL = (blob) => {
      if (blob instanceof Blob && blob.type === 'image/svg+xml') atlases.push(blob)
      return create.call(URL, blob)
    }
  })
  await open(page)
  const margin = await page.locator('#sc-hero .ha-wrist').evaluate(async (wrist) => {
    const blade = [...wrist.querySelectorAll('path')].sort(
      (a, b) => b.getBBox().height - a.getBBox().height,
    )[0]
    const path = blade.getAttribute('d')
    for (const blob of (window as Window & typeof globalThis & { atlases: Blob[] }).atlases) {
      const doc = new DOMParser().parseFromString(await blob.text(), 'image/svg+xml')
      const cell = [...doc.querySelectorAll('path')].find((p) => p.getAttribute('d') === path)?.closest('svg')
      if (!cell) continue
      const img = new Image()
      img.src = URL.createObjectURL(blob)
      await img.decode()
      URL.revokeObjectURL(img.src)
      const canvas = document.createElement('canvas')
      const w = (canvas.width = Number(cell.getAttribute('width')))
      const h = (canvas.height = Number(cell.getAttribute('height')))
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, -Number(cell.getAttribute('x')), -Number(cell.getAttribute('y')))
      const pixels = ctx.getImageData(0, 0, w, h).data
      const first = pixels.findIndex((value, i) => i % 4 === 3 && value > 0)
      return Math.floor(first / (4 * w))
    }
    throw new Error('В атласе нет клинка воина')
  })
  expect(margin).toBeGreaterThan(0)
})

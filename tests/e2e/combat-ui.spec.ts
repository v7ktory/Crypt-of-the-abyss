import { test, expect, type Page } from '@playwright/test'
import { enemyContact } from '../../src/renderer/enemy-motion'
import { xpForLevel } from '../../src/engine/data'
import fighter from '../fixtures/fighter.json' with { type: 'json' }
import { hero, open, watchErrors } from './helpers'
import { recordFrames } from './sceneBounds'

watchErrors()

function duel(caster = false) {
  const run = hero(caster ? 'sorcerer' : 'fighter')
  Object.assign(run, {
    phase: 'combat',
    room: 2,
    roomType: 'combat',
    uidSeq: 6,
    turnQueue: fighter.turnQueue.slice(0, 2),
    enemies: [{ ...fighter.enemies[0], id: 'orc', name: 'Хранитель сломанных клинков', hp: 500, maxHp: 500 }],
    hp: 500,
    maxHp: 500,
  })
  if (caster) {
    run.name = 'Серебряный Странник'
    run.level = 6
    run.sorcPts = run.sorcPtsMax = 6
  }
  return run
}

// Check the controls before Playwright has a chance to scroll them into view.
// A button can be inside the viewport but covered by a sticky panel or an overlay.
async function checkBattlePanel(page: Page) {
  const actions = page.locator('#hero-panel #act-combat')
  await expect(actions).toBeVisible()
  await expect(page.locator('#actionbar')).toBeHidden()
  const { sceneHeight, leftGap, portraitHeight, portraitGap, targets } = await actions.evaluate((row) => {
    const box = (id: string) => document.getElementById(id)!.getBoundingClientRect()
    const panel = box('hero-panel')
    const portrait = box('hero-portrait')
    const scene = box('scene')
    const targets = [...row.querySelectorAll('button')].map((button) => {
      const { x, y, width, height } = button.getBoundingClientRect()
      const center = document.elementFromPoint(x + width / 2, y + height / 2)
      return { id: button.id, height, blocked: !button.disabled && !!height && !button.contains(center) }
    })
    return {
      sceneHeight: scene.height,
      leftGap: scene.left - panel.right,
      portraitHeight: portrait.height,
      portraitGap: row.getBoundingClientRect().top - portrait.bottom,
      targets,
    }
  })
  expect(targets.map((target) => target.id)).toEqual(
    expect.arrayContaining(['btn-attack', 'btn-abilities', 'btn-spells', 'btn-item', 'btn-flee']),
  )
  expect(targets.filter((target) => target.blocked)).toEqual([])
  expect(leftGap).toBeGreaterThanOrEqual(-1)
  expect(portraitHeight).toBeGreaterThan(0)
  expect(portraitGap).toBeGreaterThanOrEqual(-1)
  const { width, height } = page.viewportSize()!
  const scale = Math.min(width / 1920, height / 1080)
  expect(sceneHeight / scale).toBeGreaterThan(1080 * 0.75)
  for (const target of targets) {
    if (target.height) expect(Math.round(target.height / scale), target.id).toBeGreaterThanOrEqual(40)
  }
}

test('combat frame stays fixed while both fighters approach, strike and retreat', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  // The first d20 for this save is a natural 20, which used to zoom the entire room.
  await open(page, { ...duel(), seed: 36 })
  await page.waitForSelector('.enemy-sp')
  await checkBattlePanel(page)
  const frames = await recordFrames(page)
  await page.click('#btn-attack')
  await expect(page.locator('#skip')).toBeVisible()
  await expect(page.locator('#btn-attack')).toBeDisabled()
  await expect(page.locator('#btn-item')).toBeDisabled()
  await expect(page.locator('#btn-attack')).not.toContainText('%')
  // Two complete round trips on software WebGL can take over 25s with tracing.
  await expect(page.locator('#btn-attack')).toBeEnabled({ timeout: 45000 })
  const { bounds, tracks } = await frames.evaluate((stop) => stop())
  await expect(page.locator('#log')).toContainText('крит ×2')
  expect(bounds).toHaveLength(1)
  expect(tracks).toHaveLength(2)
  for (const path of tracks) {
    const peak = Math.max(...path)
    const top = path.indexOf(peak)
    expect(peak).toBeGreaterThan(15)
    expect(top).toBeGreaterThan(3)
    expect(path.length - top - 1).toBeGreaterThan(3)
    expect(path.at(-1)).toBe(0)
  }
})

test('остановка на контакте обоих бойцов, урон до отхода и пропуск в момент удара', async ({ page }) => {
  await open(page, { ...duel(), seed: 36 })
  await page.waitForSelector('.enemy-sp')
  const result = await page.evaluate(async () => {
    const hero = document.querySelector<SVGElement>('.hero-sp')!
    const enemy = document.querySelector<SVGElement>('.enemy-sp')!
    const fx = document.querySelector('#sc-fx')!
    const hits: { time: number; paused: boolean; away: boolean }[] = []
    let damageAtContact = false
    const observer = new MutationObserver((records) => {
      for (const record of records)
        for (const node of record.addedNodes) {
          if (!(node instanceof Element)) continue
          if (node.matches('.float.crit')) damageAtContact = Number(hero.dataset.offset) > 0
          if (!node.matches('.v-slash')) continue
          const hitter = hits.length === 0 ? hero : enemy
          const joint = hitter.querySelector('.ha-wrist,.dd-arm-l')!
          const track = joint.getAnimations().find((a) => !('animationName' in a))
          hits.push({
            time: Number(track?.currentTime),
            paused: track?.playState === 'paused',
            away: Math.abs(Number(hitter.dataset.offset)) > 0,
          })
          if (hits.length === 2) document.querySelector<HTMLButtonElement>('#skip')!.click()
        }
    })
    observer.observe(fx, { childList: true })
    const attack = document.querySelector<HTMLButtonElement>('#btn-attack')!
    attack.click()
    await new Promise<void>((resolve) => {
      function check() {
        if (!attack.disabled && hits.length) resolve()
        else requestAnimationFrame(check)
      }
      requestAnimationFrame(check)
    })
    observer.disconnect()
    const paused = [hero, enemy]
      .flatMap((a) => a.getAnimations({ subtree: true }))
      .filter((a) => a.playState === 'paused')
    return {
      hits,
      damageAtContact,
      paused: paused.length,
      offsets: [hero.dataset.offset, enemy.dataset.offset],
    }
  })
  expect(result.hits).toHaveLength(2)
  for (const hit of result.hits) {
    expect(hit.time).toBeCloseTo(enemyContact, 0)
    expect(hit.paused && hit.away).toBe(true)
  }
  expect(result.damageAtContact).toBe(true)
  expect(result.paused).toBe(0)
  expect(result.offsets).toEqual(['0', '0'])
  await expect(page.locator('#sc-fx .v-slash, .roll-badge')).toHaveCount(0)
})

test('target selection keeps the attack button free of percentages and keyboard actions respect open menus', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  const attack = page.locator('#btn-attack')
  await expect(page.locator('#btn-flee')).toBeDisabled()
  await expect(page.locator('#btn-spells')).toBeDisabled()
  const weapon = page.locator('#attack-weapon')
  await expect(weapon).toBeVisible()
  const label = 'Атака · ' + (await weapon.textContent())
  await expect(attack).not.toContainText('%')
  await expect(attack).toHaveAccessibleName(label)
  await page.locator('.enemy-unit[data-uid="6"]').click()
  await expect(page.locator('#combat-hint')).toContainText('Кобольд')
  await expect(attack).not.toContainText('%')
  await expect(attack).toHaveAccessibleName(label)
  await expect(attack).toHaveAttribute('title', label)

  const log = page.locator('#log')
  const before = await log.innerText()
  await page.click('#btn-item')
  await page.locator('#btn-item').blur()
  await page.keyboard.press('Space')
  await expect(page.locator('#pop-panel')).toBeVisible()
  expect(await log.innerText()).toBe(before)
  await page.keyboard.press('Escape')
  await page.keyboard.press('Enter')
  await expect.poll(() => log.innerText()).not.toBe(before)
})

test('sidebar skills share charges and bonus restrictions with the menu', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, duel())
  await checkBattlePanel(page)
  const blade = page.locator('[data-hero-skill=flameblade]')
  await expect(blade.locator('small')).toHaveText('2')
  const attack = page.locator('#btn-attack')
  const before = await attack.boundingBox()
  await blade.click()
  await expect(blade.locator('small')).toHaveText('1')
  await expect(page.locator('[data-hero-skill=secondwind]')).toBeDisabled()
  await expect(attack).toBeEnabled()
  expect(await attack.boundingBox()).toEqual(before)
  await page.locator('.hero-book').click()
  await expect(page.locator('.pp-item').filter({ hasText: 'Второе дыхание' })).toBeDisabled()
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 1600, height: 900 })
  await checkBattlePanel(page)
  await page.locator('#hero-panel #btn-item').click()
  const menu = page.locator('#pop-panel')
  await expect(menu).toBeVisible()
  await expect(page.locator('#btn-item')).toHaveAttribute('aria-expanded', 'true')
  await page.setViewportSize({ width: 1920, height: 960 })
  await expect(menu).toBeInViewport({ ratio: 0.99 })
  await page.keyboard.press('Escape')
  await expect(page.locator('#btn-item')).toHaveAttribute('aria-expanded', 'false')
})

test('sidebar spellbook and quick cast keep the room fixed through a second cast offer', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 })
  await open(page, duel(true))
  await expect(page.locator('[data-hero-spell]')).toHaveCount(6)
  await expect(page.locator('[data-hero-spell=fireball]')).toBeInViewport({ ratio: 1 })
  await page.locator('.hero-book').last().click()
  await expect(page.locator('#modal-spells')).toBeVisible()
  await page.keyboard.press('Escape')
  const frames = await recordFrames(page)
  const attack = page.locator('#hero-panel #btn-attack')
  const endTurn = page.locator('#hero-panel #act-combat #btn-endturn')
  const attackPosition = await attack.boundingBox()
  await page.click('[data-hero-spell=fireball]')
  await expect(endTurn).toBeVisible()
  await expect(endTurn).toBeEnabled()
  await expect(attack).toBeHidden()
  await expect(attack).toBeDisabled()
  for (const id of ['abilities', 'item', 'flee']) await expect(page.locator('#btn-' + id)).toBeDisabled()
  await expect(page.locator('#btn-spells')).toBeEnabled()
  await page.locator('[data-hero-spell=fireball]').blur()
  await page.keyboard.press('Space')
  await expect(endTurn).toBeEnabled()
  await expect(page.locator('#combat-hint')).toContainText('Второе заклинание')
  const endPosition = await endTurn.boundingBox()
  expect(Math.abs(endPosition!.x - attackPosition!.x)).toBeLessThan(2)
  expect(Math.abs(endPosition!.y - attackPosition!.y)).toBeLessThan(2)
  await checkBattlePanel(page)
  await expect(page.locator('[data-hero-spell=firebolt]')).toBeDisabled()
  await expect(page.locator('[data-hero-skill=recover]')).toBeDisabled()
  await expect(page.locator('[data-hero-spell=burninghands]')).toBeEnabled()
  await endTurn.click()
  await expect(attack).toBeEnabled({ timeout: 25000 })
  await expect(attack).toBeVisible()
  await expect(page.locator('[data-hero-spell=firebolt]')).toBeEnabled()
  expect((await frames.evaluate((stop) => stop())).bounds).toHaveLength(1)
  await page.setViewportSize({ width: 1440, height: 900 })
  await checkBattlePanel(page)
  const toggle = page.locator('#cast2-tog')
  await expect(toggle).toBeInViewport({ ratio: 0.95 })
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
})

test('victory keeps the arena still through the last hit and switches the sidebar to exploration', async ({
  page,
}) => {
  const run = duel(true)
  run.seed = 36
  run.enemies[0].hp = 1
  await page.setViewportSize({ width: 1920, height: 1080 })
  await open(page, run)
  await page.locator('#topbar .settings-button').click()
  await page.locator('#settings select:has(option[value="high"])').selectOption('low')
  await page.keyboard.press('Escape')
  await checkBattlePanel(page)
  const frames = await recordFrames(page)
  await page.click('#btn-attack')
  await expect(page.locator('#btn-advance')).toBeVisible({ timeout: 25000 })
  await expect(page.locator('#btn-advance')).toBeEnabled()
  await expect(page.locator('#act-combat')).toBeHidden()
  await expect(page.locator('.run-totals')).toBeVisible()
  expect((await frames.evaluate((stop) => stop())).bounds).toHaveLength(1)
})

test('spellbook remembers the amount but requires fresh consent to spend sorcery points', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, duel(true))
  const book = page.locator('#btn-spells')
  const overchannel = page.locator('#oc-chk')
  const points = page.locator('#oc-n')
  await book.click()
  await page.locator('#oc-minus').click()
  await expect(points).toHaveText('4')
  await overchannel.check()
  await overchannel.focus()
  await page.keyboard.press('Escape')
  await expect(page.locator('#modal-spells')).toBeHidden()
  await book.click()
  await expect(points).toHaveText('4')
  await expect(overchannel).not.toBeChecked()
  await overchannel.check()
  await page.locator('[data-cast=burninghands]').click()
  await expect(page.locator('#btn-endturn')).toBeEnabled()
  await expect(page.locator('.sorcery b')).toHaveText('2/6')
  await book.click()
  await expect(overchannel).not.toBeChecked()
  await expect(points).toHaveText('1')
  await expect(page.locator('#oc-minus')).toBeDisabled()
  await expect(page.locator('#oc-plus')).toBeDisabled()
  await expect(page.locator('[data-cast=firebolt]')).toBeDisabled()
  await expect(page.locator('.sp-circle h4').filter({ hasText: '1-й круг' })).toContainText('3/4')
  await overchannel.check()
  await page.locator('[data-cast=shield]').click()
  await expect(page.locator('#btn-attack')).toBeEnabled()
  await expect(page.locator('.sorcery b')).toHaveText('1/6')
})

test('level rewards stay in order after one kill grants five levels', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const run = duel()
  run.seed = 36
  Object.assign(run.enemies[0], { hp: 1, xp: xpForLevel(5) })
  await open(page, run)
  await page.click('#btn-attack')
  const title = page.locator('#level-title')
  const ok = page.locator('#lvl-ok2')
  const reset = page.locator('#lvl-reset')
  const add = (ab: string) => page.locator(`#asi-rows [data-ab="${ab}"][data-dir="1"]`)
  await expect(title).toContainText('Уровень 2!')
  const names = page.locator('#asi-rows .ab-name')
  await expect(names).toHaveCount(6)
  expect(
    await names.evaluateAll((nodes) =>
      nodes.filter((n) => n.scrollWidth > n.clientWidth).map((n) => n.textContent),
    ),
  ).toEqual([])
  await add('str').click()
  await page.locator('#asi-rows [data-ab=str][data-dir="-1"]').click()
  await expect(page.locator('.asi-row .spent')).toHaveCount(0)
  await add('str').click()
  await add('dex').click()
  await expect(add('wis')).toBeDisabled()
  await ok.click()
  await expect(title).toContainText('Уровень 3!')
  await expect(page.locator('#asi-rows')).toHaveCount(0)
  await ok.click()
  await expect(title).toContainText('Уровень 4!')
  await expect(page.locator('[data-feat=keen_caster]')).toBeDisabled()
  const tough = page.locator('[data-feat=tough]')
  await tough.click()
  await reset.click()
  await expect(tough).toHaveAttribute('aria-pressed', 'false')
  await expect(ok).toBeDisabled()
  await page.keyboard.press('Escape')
  await expect(title).toBeVisible()
  await tough.press('Enter')
  await ok.click()
  await expect(title).toContainText('Уровень 5!')
  await ok.click()
  await expect(title).toContainText('Уровень 6!')
  await expect(ok).toBeDisabled()
  await expect(
    page
      .locator('.asi-row')
      .filter({ has: page.locator('[data-ab=str]') })
      .locator('.ab-val'),
  ).toHaveText(String(run.stats.str + 1))
  await add('wis').click()
  await reset.click()
  await add('wis').click()
  await add('wis').click()
  await ok.click()
  await expect(page.locator('#modal-level')).toBeHidden()
  await expect(page.locator('#log')).toContainText('Черта выбрана: Живучий')
})

test('level rewards resume after reload without granting the same feat twice', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const run = hero()
  run.level = 6
  run.room = 3
  run.roomType = 'chest'
  run.pendingFeat = true
  run.asiLeft = 1
  await open(page, run)
  await page.locator('[data-feat=tough]').click()
  await page.locator('#lvl-ok2').click()
  await expect(page.locator('#asi-rows')).toBeVisible()
  await expect(page.locator('#root')).not.toHaveAttribute('data-saving')
  await page.reload()
  await page.locator('.slot-row.filled .slot-choice').click()
  await expect(page.locator('#asi-rows')).toBeVisible()
  await expect(page.locator('#feat-grid')).toHaveCount(0)
  await expect(page.locator('#hero-values')).toContainText('Живучий')
  await page.locator('#modal-level').click({ position: { x: 10, y: 10 } })
  await expect(page.locator('#modal-level')).toBeVisible()
  await page.locator('#asi-rows [data-ab=dex][data-dir="1"]').dblclick()
  await page.locator('#lvl-ok2').click()
  await expect(page.locator('#modal-level')).toBeHidden()
  await expect(page.locator('#log p').filter({ hasText: 'Черта выбрана: Живучий' })).toHaveCount(1)
})

test('hero profile shows each hit without replacing the portrait or moving the arena', async ({ page }) => {
  const run = duel()
  run.hp = 39
  run.maxHp = 100
  Object.assign(run.enemies[0], { id: 'harpy', name: 'Гарпия', songUsed: true, atkAdd: 100, dmgAdd: 5 })
  await open(page, run)
  const meter = page.getByRole('meter', { name: 'Здоровье' })
  await expect(meter).toHaveAttribute('aria-valuenow', '39')
  const frames = await recordFrames(page)
  const track = await meter.evaluateHandle((el) => {
    const portrait = document.querySelector('#hero-portrait svg')!
    const values: string[] = []
    const observer = new MutationObserver(() => {
      values.push(el.getAttribute('aria-valuenow')!)
    })
    observer.observe(el, { attributes: true, attributeFilter: ['aria-valuenow'] })
    return () => {
      observer.disconnect()
      return { values, preserved: el.isConnected && portrait.isConnected }
    }
  })
  await page.click('#btn-attack')
  await expect(meter).toHaveAttribute('aria-valuenow', '30', { timeout: 45000 })
  await expect(page.locator('#btn-attack')).toBeEnabled({ timeout: 20000 })
  expect(await track.evaluate((stop) => stop())).toEqual({ values: ['35', '30'], preserved: true })
  await expect(page.locator('#hero-values .hp-txt')).toHaveText('30/100')
  await expect(page.locator('#hero-portrait')).toHaveClass(/ha-injured/)
  await expect(page.locator('#scene')).toHaveClass(/wounded/)
  expect((await frames.evaluate((stop) => stop())).bounds).toHaveLength(1)
})

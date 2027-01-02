import { breakGuardian, chargeGuardian, guardianOf } from './guardian-motion'
import { signature } from './bestiary/guardian-art'
import { fallStyle, settle, stagger, fallMs } from './defeat-motion'
import { recoil } from './reaction-motion'
import { gameRect, gameMatrix } from '../app/desktop'
import { accent, emitter, follow, impact, projectile, wave } from './bestiary/effects'
import { enemyAttack, enemyCast, enemyStyle, enemyContact, enemyRelease } from './enemy-motion'
import { HeroMotion } from './hero-motion'
;('use strict')

export function createCombatDirector({ scene, unit, point, tempo }) {
  const host = scene.querySelector('#sc-fx')
  const colors = {
    fire: '#ff722d',
    cold: '#86edff',
    lightning: '#a1acff',
    thunder: '#a1acff',
    poison: '#b3e65a',
    radiant: '#ffe58e',
    necrotic: '#8b49fb',
    psychic: '#ed8aea',
    acid: '#ade465',
  }
  const forms = {
    fighter: ['#ffcc7b', -50, 72, 'M-65 41Q-61 -52 61 -30Q-45 -30 -65 41'],
    paladin: ['#ffef9a', -72, 94, 'M0 -76L9 -8L50 0L9 8L0 76L-9 8L-50 0L-9 -8Z'],
    rogue: ['#ad98ff', -26, 55, 'M-78 30L64 -42L-58 31ZM-68 42L76 -30L-52 43Z'],
    bard: ['#ef8abe', -15, 42, 'M-28 38V-35L27 -51V17a14 11 0 1 1 -6 -10V-32L-22 -19V38a14 11 0 1 1 -6 -10Z'],
    sorcerer: ['#69edff', -34, 30, 'M0 -72L10 -10L72 0L10 10L0 72L-10 10L-72 0L-10 -10Z'],
  }
  function animate(el, frames, ms, remove = false, easing = 'ease-out') {
    if (!el || !tempo() || !el.animate) {
      if (remove) el?.remove()
      return
    }
    const a = el.animate(frames, { duration: ms / tempo(), easing, fill: remove ? 'forwards' : 'none' })
    if (remove) a.onfinish = a.oncancel = () => el.remove()
  }
  function layer(cls, p, color) {
    const d = document.createElement('div')
    d.className = cls
    d.style.cssText = `left:${p.x}px;top:${p.y}px;color:${color}`
    host.append(d)
    return d
  }
  // лоток d20 сверху сцены: выпавшая кость + discarded-кубы преимущества
  function dice(ev) {
    if (!tempo() || !ev.roll) return
    // При серии предыдущий кубик ещё не успел погаснуть.
    host.querySelector('.dice-tray')?.remove()
    const tray = layer(
      'dice-tray' + (ev.foe ? ' foe' : ''),
      { x: scene.clientWidth / 2, y: 12 },
      ev.foe ? '#e8503c' : '#e8c46a',
    )
    let selected = false
    for (const n of ev.dice || [ev.roll]) {
      const active = !selected && n === ev.roll
      selected ||= active
      const die = document.createElement('div')
      die.className = 'v-die' + (!active ? ' discard' : n === 20 ? ' nat20' : n === 1 ? ' nat1' : '')
      die.innerHTML = `<svg viewBox="0 0 80 84"><path d="M40 2L76 23V62L40 82L4 62V23Z" stroke-width="2"/>
        <path d="M4 23L40 16L76 23L63 57L40 82L17 57L4 23M40 2V16L17 57H63L40 16M4 62L17 57M63 57L76 62" fill="none"/></svg><b>${Number(n)}</b>`
      tray.append(die)
      animate(
        die,
        [
          { transform: 'translateY(-28px) rotate(-210deg) scale(.5)' },
          { transform: 'translateY(6px) rotate(15deg)' },
          { transform: 'none' },
        ],
        310,
      )
    }
    const lbl = ev.save
      ? ev.res === 'hit'
        ? ['Успех!', 0, 0]
        : ev.res === 'miss'
          ? ['Провал!', 1, 0]
          : null
      : ev.roll === 1
        ? ['Критический провал!', 1, 0]
        : ev.res === 'crit'
          ? ['Критический успех!', 0, 1]
          : ev.res === 'hit'
            ? ['Успех!', 0, 0]
            : ev.res === 'miss'
              ? ['Провал!', 1, 0]
              : null
    if (lbl) {
      const tag = document.createElement('div')
      tag.className = 'dice-res ' + (lbl[1] ? 'fail' : 'ok') + (lbl[2] ? ' critg' : '')
      tag.textContent = lbl[0]
      tray.append(tag)
    }
    animate(tray, [{ opacity: 1 }, { opacity: 1, offset: 0.78 }, { opacity: 0 }], 1500, true)
  }
  function glow(p, color, size = 1) {
    const light = layer('v-light', p, color)
    animate(
      light,
      [
        { opacity: 0, scale: 0.4 },
        { opacity: 0.6, offset: 0.23 },
        { opacity: 0, scale: 1.6 * size },
      ],
      390,
      true,
    )
  }
  function scatter(p, color, count, rise = false) {
    for (let i = 0; i < count; i++) {
      const spark = layer('v-shard', p, color)
      const a = (2 * Math.PI * i) / count,
        x = Math.cos(a) * (30 + i * 3),
        y = rise ? -60 - i * 4 : Math.sin(a) * (44 + i * 3)
      animate(
        spark,
        [{ opacity: 1 }, { transform: `translate(${x}px,${y}px) rotate(${i * 84}deg)`, opacity: 0 }],
        310 + i * 16,
        true,
      )
    }
  }
  function launch(uid, style) {
    const start = point(uid),
      end = point('hero')
    const node = unit(uid)
    const bounds = node && gameRect(node)
    start.x -= (bounds?.width || 0) * 0.24
    start.y -= (bounds?.height || 0) * 0.06
    const dx = end.x - start.x,
      dy = end.y - start.y
    const angle = Math.atan2(dy, dx)
    const release = enemyRelease / enemyContact
    for (const n of style === 'shards' ? [-1, 0, 1] : [0]) {
      const shot = layer('v-shot', start, style === 'shards' ? '#81dcec' : '#f8ae55')
      shot.innerHTML = projectile(style)
      shot.firstElementChild.style.rotate = angle + 'rad'
      const launch = 'translate(0px,' + n * 28 + 'px) rotate(0deg)'
      animate(
        shot,
        [
          { opacity: 0, transform: launch },
          { opacity: 0, transform: launch, offset: release - 0.045 },
          { opacity: 1, transform: launch, offset: release },
          {
            opacity: 1,
            transform: `translate(${dx}px,${dy + n * 9}px) rotate(${style === 'knife' ? 720 : 0}deg)`,
          },
        ],
        enemyContact,
        true,
        'linear',
      )
    }
  }
  function special(uid, type, element) {
    if (!tempo()) return
    const { model, kind } = monster({ uid })
    if (!model) return
    chargeGuardian(unit(uid), tempo())
    enemyCast(model, type, tempo())
    const source = emitter(model, kind, type, scene)
    const origin = source() || point(uid)
    const color =
      colors[element] ||
      {
        song: '#ff9dd2',
        cry: '#ffc587',
        gaze: '#d5f660',
        dirtytrick: kind === 'glabrezu' ? '#ce7efd' : '#ecc591',
      }[type] ||
      '#b295fc'
    glow(origin, color, 0.7)
    if (type === 'abyss') return // The spellDmg event already supplies the projectile.
    const cone = layer('v-breath', origin, color)
    follow(cone, source, point('hero'))
    cone.innerHTML = wave(type, kind)
    const suck = kind === 'glabrezu' || kind === 'deathknight'
    animate(
      cone,
      [
        { opacity: 0, transform: 'scale(.02,.15)' },
        { opacity: 0, transform: 'scale(.02,.15)', offset: 0.31 },
        { opacity: 0.96, transform: 'scale(1,1)', offset: 0.57 },
        { opacity: 0.87, transform: 'scale(1,.84)', offset: 0.72 },
        { opacity: 0, transform: suck ? 'scale(.05,.4)' : 'scale(1,1.26)' },
      ],
      760,
      true,
      'linear',
    )
  }
  function monster(ev) {
    const model = unit(ev.uid)?.querySelector('.be-model')
    const kind = model?.dataset.kind
    return { model, kind, style: enemyStyle(kind, ev.attackIndex ?? (ev.ranged ? 1 : 0)) }
  }
  // Ближняя атака героя начинается после сближения (ui.js).
  function prepare(ev, cls) {
    if (!tempo()) return
    const from = ev.t === 'atk' ? 'hero' : ev.uid
    const sp = unit(from)
    if (from === 'hero') {
      if (ev.ranged || ev.spell) HeroMotion.attack(sp, cls, tempo(), ev)
    } else {
      const { model, kind, style } = monster(ev)
      if (model) enemyAttack(model, kind, style, tempo(), ev.step)
      if (ev.ranged || style === 'shards') {
        launch(ev.uid, style)
        return
      }
    }
    if (from === 'hero' && cls === 'rogue')
      animate(sp, [{ opacity: 1 }, { opacity: 0.2 }, { opacity: 1 }], 420)
    if (ev.ranged && !ev.spell) {
      const start = point(from),
        end = point(ev.target || 'hero')
      const dx = end.x - start.x,
        dy = end.y - start.y
      const bolt = layer('v-bolt', start, '#ffdda4')
      bolt.style.rotate = Math.atan2(dy, dx) + 'rad'
      animate(
        bolt,
        [
          { translate: '0px 0px', opacity: 0 },
          { opacity: 1, offset: 0.35 },
          { translate: `${dx}px ${dy}px` },
        ],
        360,
        true,
      )
    }
  }
  function guard(target, defense, p) {
    if (!defense || defense === 'miss') return
    const hero = target === 'hero'
    const block = defense === 'block'
    const dodge = defense === 'dodge'
    const color = dodge ? '#c1e6ff' : block ? '#99dcff' : '#ffe094'
    if (!dodge) {
      // Берём положение щита или лезвия после установки кадра контакта.
      const [part, x, y] = hero
        ? block ? ['.ha-shield', 73, 147] : ['.ha-wrist', 7, -39]
        : block ? ['.dd-arm-r', 36, 138] : ['.be-elbow', 66, 202]
      const joint = unit(target)?.querySelector(part)
      const matrix = joint && gameMatrix(joint)
      if (matrix) {
        const pos = new DOMPoint(x, y).matrixTransform(matrix)
        const box = gameRect(scene)
        p = { x: pos.x - box.left, y: pos.y - box.top }
      }
      scatter(p, color, block ? 7 : 10)
    }
    const mark = layer('v-guard ' + defense, p, color)
    const shape = dodge
      ? '<path d="M-56 -12Q-10 -25 50 -15Q-10 -20 -56 -12M-36 4L58 -3L-6 7ZM-46 17Q18 6 36 14Z"/>'
      : block
        ? '<circle r="33" stroke="currentColor" stroke-width="3" fill="none"/><path d="M-45 0L-8 -7L0 -47L7 -7L45 0L7 7L0 47L-8 7Z"/>'
        : '<path d="M-60 40L-9 0L-31 -45L0 -9L60 -40L9 0L31 45L0 9Z"/><circle fill="white" r="6"/>'
    mark.innerHTML = `<svg viewBox="-60 -60 120 120" fill="currentColor">${shape}</svg>`
    animate(
      mark,
      [
        { opacity: 0.8, scale: dodge ? 1 : 0.3 },
        { opacity: 1, scale: 1, offset: 0.24 },
        { opacity: 0, scale: 1.26, transform: dodge ? `translateX(${hero ? -32 : 32}px)` : 'none' },
      ],
      dodge ? 205 : 285,
      true,
    )
  }
  // Локальный разлом в точке контакта. Два слоя вместо второй вспышки
  // на всю сцену и отдельной анимации для каждой из 19 искр.
  function critical(p, heroHit, reverse) {
    const color = heroHit ? '#ff9067' : '#ffda73'
    const flare = layer('v-critical', p, color)
    flare.style.rotate = reverse ? '34deg' : '-34deg'
    flare.innerHTML = `<svg viewBox="-128 -80 256 160" fill="currentColor">
      <path d="M-126 4L-30 -6L-56 -33L-12 -13L-3 -72L6 -18L50 -38L22 -6L124 -4L30 8L58 29L12 14L3 68L-4 19L-50 38L-20 7Z"/>
      <path fill="#fff9dd" d="M-123 4L-8 -4L-3 -39L4 -6L124 -4L8 4L3 39L-4 6Z"/>
      <path d="M-88 -10L-27 -17L-34 -11ZM61 13L106 8L20 21ZM-70 18L-29 12L-48 18ZM12 -30L33 -60L23 -35Z"/>
    </svg>`
    animate(
      flare,
      [{ scale: 0.32 }, { scale: 1.06, offset: 0.22 }, { scale: '1.46 .05', opacity: 0 }],
      340, true,
    )
    const ring = layer('v-critical-ring', p, color)
    animate(ring, [{scale: 0.25}, {opacity: 0.93, offset: 0.22}, {scale: 1.45, opacity: 0}], 410, true)
  }
  function strike(ev, cls, defense) {
    if (!tempo()) return
    const target = ev.t === 'atk' ? ev.target : 'hero',
      p = point(target)
    const foe = target === 'hero' ? monster(ev) : null
    const profile = foe && guardianOf(unit(ev.uid))
    const fury = ev.furyIndex !== undefined
    const [color, , , shape] = foe ? [fury ? '#ff5836' : profile?.tone ?? accent(foe.kind)] : forms[cls]
    if (ev.res === 'miss') {
      guard(target, defense, p)
      return
    }
    const reverse = ev.strike === 'rise' || (ev.step?.hit ?? 0) % 2 === 1
    if (!ev.spell) {
      const cut = layer('v-slash', p, color)
      const angle = reverse ? -58 : ev.strike === 'overhead' ? 78 : ev.strike === 'thrust' ? 32 : 0
      if (ev.strike === 'thrust') cut.style.transform = 'scale(1.22, .58)'
      if (profile) {
        cut.classList.add('guard-strike')
        cut.style.width = fury ? '285px' : '235px'
        cut.innerHTML = `<svg viewBox="-80 -80 160 160" fill="currentColor">${signature(profile, foe.style)}</svg>`
      } else {
        cut.innerHTML = foe
          ? impact(foe.style)
          : `<svg viewBox="-80 -80 160 160"><path d="${shape}" fill="currentColor"/></svg>`
      }
      animate(
        cut,
        [
          { opacity: 0.3, scale: 0.45, rotate: (angle + (reverse ? 30 : foe ? -12 : -55)) + 'deg' },
          { opacity: 1, scale: 1.1, rotate: angle + 'deg', offset: 0.35 },
          { opacity: 0, scale: 1.22, rotate: (angle + (reverse ? -12 : 12)) + 'deg' },
        ],
        300,
        true,
      )
      if (ev.res !== 'crit') glow(p, color)
      scatter(p, color, fury ? 14 : 7)
    }
    if (ev.res === 'crit') critical(p, target === 'hero', reverse)
  }
  function damage(ev, impact, down) {
    if (!tempo() || impact === 'none') return
    const p = point(ev.target)
    if (impact === 'immune' || impact === 'resisted') {
      const ward = layer('v-ward', p, '#9cdfec')
      animate(ward, [{ opacity: 1, scale: 0.46 }, { opacity: 0, scale: 1.2 }], 305, true)
    } else if (colors[ev.dtype]) glow(p, colors[ev.dtype])
    if (down) stagger(unit(ev.target), tempo(), ev.crit)
    else recoil(unit(ev.target), impact, tempo())
  }
  function death(ev, family) {
    if (!tempo()) return
    const model = unit(ev.uid)
    if (!model) return
    const p = point(ev.uid)
    const ending = breakGuardian(model, tempo())
    const duration = ending?.ms ?? fallMs
    const style = ending
      ? { stone: 'heavy', ash: 'embers', soul: 'spirit', frost: 'frost', mist: 'mist' }[ending.end]
      : fallStyle(family, ev.shadow || ev.id === 'specter')
    const spirit = style === 'spirit' || style === 'shadow' || style === 'mist'
    const color = ending?.tone ?? (spirit ? '#8df9ff' : style === 'embers' ? '#ffa047' : '#dbb07b')
    const height = model.clientHeight || 180
    settle(model, tempo(), style, duration)
    scatter(p, color, ev.boss ? 18 : 9, spirit || style === 'embers')
    if (ev.boss && !ending) {
      const seal = layer('v-critical-ring boss-fall', p, color)
      animate(seal, [{ scale: .35 }, { opacity: 1, offset: .24 }, { scale: 2, opacity: 0 }], duration, true)
    }
    if (spirit || style === 'embers') {
      const trail = layer('v-wisp', p, color)
      animate(trail, [
        {opacity:0, scale:'.4 .3'},
        {opacity:.68, offset:.35},
        {opacity:0, scale:'.78 1.4', transform:'translateY(-42%)'},
      ], duration, true)
    } else {
      const dust = layer('v-dust', {x:p.x - height*.19, y:p.y + height*.46}, color)
      dust.style.width = Math.round(height * (style === 'heavy' ? 1.38 : 1.05)) + 'px'
      animate(dust, [
        {opacity:0,scale:'.1 .1'},
        {opacity:0,scale:'.1 .1',offset:.49},
        {opacity:.84,scale:'.62 .72',offset:.61},
        {opacity:0,scale:'1.21 1',transform:'translateY(-36%)'},
      ], duration, true, 'linear')
    }
    return duration
  }
  return { dice, prepare, strike, damage, death, glow, special }
}

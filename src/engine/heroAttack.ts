import type { GameEvent, GameState, Enemy } from './types'
import { ABIL_SHORT, DMG_RU, WEAPONS, ENEMIES } from './data'
import { ri, rollDice, dieStr, modStr } from './dice'
import {
  heroMod,
  weaponOf,
  heroAtkAbility,
  heroAttackBonus,
  heroDmgExpr,
  sneakDice,
  hasFeat,
  lg,
  healHero,
} from './character'
import { enemyType } from './dungeon'
import { applyDamageToEnemy, applyDamageToHero } from './damage'

// ─── атака героя ───
export function heroAttackOnce(state: GameState, e: Enemy, evs: GameEvent[]) {
  const w = weaponOf(state)
  const wd = w ? WEAPONS[w.id] : null
  const wp = (w && w.props) || []
  let bonus = heroAttackBonus(state)
  const parts = []
  if (state.fx.bless > 0) {
    const b = ri(state, 1, 4)
    bonus += b
    parts.push('благословение +' + b)
  }
  if (state.fx.biHeld) {
    const die = state.fx.biHeld === 'd8' ? 8 : 6
    const b = ri(state, 1, die)
    bonus += b
    parts.push('вдохновение +' + b)
    state.fx.biHeld = null
  }
  if (state.fx.curse > 0) {
    bonus -= 2
    parts.push('проклятие −2')
  }
  if (state.fx.poison > 0) {
    bonus -= 2
    parts.push('яд −2')
  }
  const adv = !!(state.fx.advNext || state.fx.hidden || e.advOn > 0)
  const r1 = ri(state, 1, 20),
    r2 = ri(state, 1, 20)
  let roll = adv ? Math.max(r1, r2) : r1
  let diceTxt = adv ? roll + '/' + (roll === r1 ? r2 : r1) + ' (преимущество)' : String(r1)
  // «Удача» (свойство оружия): раз за бой — переброс натуральной 1
  if (roll === 1 && wp.includes('luck') && !state.fx.luckUsed) {
    state.fx.luckUsed = true
    roll = ri(state, 1, 20)
    diceTxt = '1 → ' + roll
    lg(state, 'Удача: судьба даёт второй шанс — d20=1 → ' + roll + '.', 'sys')
  }
  const total = roll + bonus
  // «Острота» (свойство оружия): критическое попадание на 19–20
  const crit = roll === 20 || (wp.includes('keen') && roll === 19)
  const miss = roll === 1
  const hit = !miss && (crit || total >= e.ac)
  const res = miss ? 'miss' : crit ? 'crit' : hit ? 'hit' : 'miss'
  state.fx.advNext = false
  state.fx.hidden = false
  evs.push({
    t: 'atk',
    who: 'hero',
    target: e.uid,
    roll,
    dice: adv ? [r1, r2, ...(roll !== r1 && roll !== r2 ? [roll] : [])] : [roll],
    bonus,
    parts,
    total,
    ac: e.ac,
    res,
    weapon: wd && w ? wd.name + (w.plus ? ' +' + w.plus : '') : 'Кулаки',
    ranged: !!(wd && wd.ranged),
  })
  if (res === 'miss') {
    lg(
      state,
      state.name +
        ' атакует ' +
        e.name +
        ': d20=' +
        diceTxt +
        ' + ' +
        bonus +
        ' = ' +
        total +
        ' против КД ' +
        e.ac +
        ' — мимо!',
      'miss',
    )
    return { hit: false }
  }
  // урон: кубики оружия (крит удваивает кубики) + мод + бонусы; в хронике — полный расчёт
  const expr = heroDmgExpr(state)
  let dmg = rollDice(state, expr.d)
  if (crit) {
    const x2 = rollDice(state, expr.d)
    dmg.parts = dmg.parts.concat(x2.parts)
  }
  const ab = heroAtkAbility(state)
  const abMod = heroMod(state, ab)
  let total2 = dmg.parts.reduce((a, b) => a + b, 0) + abMod
  const segs = [dieStr(expr.d, dmg.parts) + (crit ? ' (крит ×2)' : '')]
  if (abMod) segs.push(modStr(abMod, ABIL_SHORT[ab]))
  if (w && w.plus) {
    total2 += w.plus
    segs.push(modStr(w.plus, 'магия'))
  }
  if (state.fx.favor > 0) {
    const f = ri(state, 1, 4)
    total2 += f
    segs.push(modStr(f, 'благодать d4'))
  }
  if (hasFeat(state, 'weapon_master')) {
    total2 += 2
    segs.push(modStr(2, 'мастер оружия'))
  } // черта «Мастер оружия»
  // засада плута: первое попадание финесовым/дальним оружием за ход
  const sd = sneakDice(state)
  if (sd && wd && (wd.finesse || wd.ranged) && !state.sneakUsed) {
    state.sneakUsed = true
    const s = rollDice(state, sd)
    total2 += s.total
    segs.push('+ ' + s.total + ' (засада ' + dieStr(sd, s.parts) + ')')
  }
  let flameD = 0,
    frostD = 0
  if (wp.includes('flame')) {
    const f = rollDice(state, '1d4')
    flameD = f.total
    total2 += flameD
    segs.push('+ ' + f.total + ' (Пламя ' + dieStr('1d4', f.parts) + ')')
  }
  if (wp.includes('frost')) {
    const f = rollDice(state, '1d4')
    frostD = f.total
    total2 += frostD
    segs.push('+ ' + f.total + ' (Иней ' + dieStr('1d4', f.parts) + ')')
  }
  const et = enemyType(e.id)
  if (wp.includes('demon') && (et === 'demon' || et === 'devil')) {
    const s2 = rollDice(state, '2d6')
    total2 += s2.total
    segs.push('+ ' + s2.total + ' (Истребитель демонов ' + dieStr('2d6', s2.parts) + ')')
  }
  if (wp.includes('undead') && et === 'undead') {
    const s2 = rollDice(state, '2d6')
    total2 += s2.total
    segs.push('+ ' + s2.total + ' (Истребитель нежити ' + dieStr('2d6', s2.parts) + ')')
  }
  if (wp.includes('dragon') && et === 'dragon') {
    const s2 = rollDice(state, '2d6')
    total2 += s2.total
    segs.push('+ ' + s2.total + ' (Истребитель драконов ' + dieStr('2d6', s2.parts) + ')')
  }
  // «Пламенный клинок» (v=20261215ab, воин): пылающее оружие — доп. огневые кубики при каждом
  // попадании. «+1 кубик за каждые два уровня» — та же идиома, что у «Медитации» (mdDice v=p):
  // 1 + floor((L-1)/2) (L1-2: 1d4, L3-4: 2d4, ..., L20: 10d4); кубики стихии отдельно —
  // крит их не удваивает; тип 'fire': сопротивление/иммунитет + сброс регена троллей (regenHit)
  let fbD = 0
  if (state.cls === 'fighter' && state.flameBlade) {
    const fbE = 1 + Math.floor((state.level - 1) / 2) + 'd4'
    const fb = rollDice(state, fbE)
    fbD = fb.total
    total2 += fbD
    segs.push('+ ' + fbD + ' (Пламенный клинок ' + dieStr(fbE, fb.parts) + ')')
  }
  lg(
    state,
    state.name +
      (wd ? ' (' + wd.name + ')' : '') +
      ' → ' +
      e.name +
      ': d20=' +
      diceTxt +
      ' + ' +
      bonus +
      ' = ' +
      total +
      ' vs КД ' +
      e.ac +
      (crit ? ' — КРИТИЧЕСКОЕ попадание!' : ' — попадание!') +
      ' Урон: ' +
      segs.join(' ') +
      ' = ' +
      total2 +
      ' ' +
      (DMG_RU[expr.t] || expr.t),
    crit ? 'crit' : 'dmg',
  )
  state.dmgDealt += total2
  // применение: основная часть (тип оружия) + стихийные кубики отдельно
  applyDamageToEnemy(state, e, Math.max(0, total2 - flameD - frostD - fbD), expr.t, evs, {
    crit,
    fromWeapon: true,
  })
  if (flameD > 0 && e.alive) applyDamageToEnemy(state, e, flameD, 'fire', evs, {})
  if (fbD > 0 && e.alive) applyDamageToEnemy(state, e, fbD, 'fire', evs, {}) // «Пламенный клинок» (v=20261215ab)
  if (frostD > 0 && e.alive) applyDamageToEnemy(state, e, frostD, 'cold', evs, {})
  // «Вампиризм» (свойство оружия): лечение 10% нанесённого урона
  if (wp.includes('vampir')) {
    const v = Math.max(1, Math.floor(total2 * 0.1))
    healHero(state, v, evs, 'Вампиризм')
  }
  // «Адский ответ» Рыцаря смерти (забестиарий 2026-12-13): атакующий в ближнем бою
  // получает 1d6+2 огнём (плоское значение — розжиг клинка, без сольной поправки)
  if (ENEMIES[e.id].hellfire && !(wd && wd.ranged) && state.phase === 'combat' && e.alive) {
    const hf = ri(state, 1, 6) + 2
    lg(
      state,
      'Адский ответ: клинок ' +
        e.name +
        ' жжёт обратно — ' +
        state.name +
        ' получает ' +
        hf +
        ' урона огнём!',
      'bad',
    )
    // v=20261214g: ручной push 'dmg' убран — applyDamageToHero пушит единое событие сам
    // (двойной push = двойной флоат, семейство v=20261214f)
    applyDamageToHero(state, hf, 'fire', evs, { note: 'Адский ответ' })
  }
  return { hit: true, crit }
}

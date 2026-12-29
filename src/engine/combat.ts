import type { GameEvent, GameState, Enemy, Options, Turn } from './types'
import {
  ABIL_RU,
  ABIL_SHORT,
  DMG_RU,
  ROOM_BOSS_IN_FLOOR,
  VAULT_FLOOR,
  WEAPONS,
  ENEMIES,
  ETYPES,
  LOOT,
} from './data'
import { ri, rollDice, dieStr, modStr } from './dice'
import {
  heroMod,
  heroSaveBonus,
  weaponOf,
  hasProp,
  adaptACBase,
  heroAtkAbility,
  heroAttackBonus,
  heroDmgExpr,
  sneakDice,
  featUnlocked,
  hasFeat,
  lg,
  gainXP,
} from './character'
import { newItem, itemName, gainLootItem, rollLootItem } from './items'
import { soloHpFor, floorOf, floorData, roomInFloor } from './dungeon'
import { checkVictory } from './character'
import { healHero } from './character'

// ─── инициатива и ходы ───
export function beginCombat(state: GameState, evs: GameEvent[]) {
  state.phase = 'combat'
  state.round = 0
  state.adaptAC = adaptACBase(state)
  state.fx.ccLock = false // обездвиживание: не чаще раза за бой
  state.fx.luckUsed = false // «Удача» (свойство оружия): переброс натуральной 1 — раз за бой
  state.flameBlade = false // «Пламенный клинок» гаснет между боями (v=20261215ab): чистый старт
  // инициатива: d20 + ЛОВ у героя (+5 при черте «Бдительный», +2 «Орлиный глаз»); d20 + init у врагов
  const ph =
    ri(state, 1, 20) +
    heroMod(state, 'dex') +
    (hasFeat(state, 'alert') ? 5 : 0) +
    (hasProp(state, 'hawk') ? 2 : 0)
  const queue: Turn[] = [{ who: 'hero', init: ph }]
  state.enemies.forEach((e) => {
    if (e.alive) queue.push({ who: e.uid, init: ri(state, 1, 20) + e.init })
  })
  // сортировка по убыванию; при равенстве герой идёт первым
  queue.sort((a, b) => b.init - a.init || (a.who === 'hero' ? -1 : b.who === 'hero' ? 1 : 0))
  state.turnQueue = queue
  state.turnIdx = -1
  evs.push({
    t: 'combatStart',
    enemies: state.enemies.map((e) => ({
      uid: e.uid,
      name: e.name,
      hp: e.hp,
      maxHp: e.maxHp,
      ac: e.ac,
      boss: e.boss,
      mini: e.mini,
    })),
    init: queue.map((q) => ({ who: q.who, init: q.init })),
  })
  lg(
    state,
    'Бой! Инициатива: ' +
      queue
        .map((q) =>
          q.who === 'hero'
            ? state.name + ' (' + q.init + ')'
            : (state.enemies.find((e) => e.uid === q.who) || { name: '?' }).name + ' (' + q.init + ')',
        )
        .join(' → '),
    'sys',
  )
  advanceTurn(state, evs)
}
export function currentTurn(state: GameState) {
  if (state.phase !== 'combat') return null
  return state.turnQueue[state.turnIdx] || null
}
export function isHeroTurn(state: GameState) {
  const cur = currentTurn(state)
  return !!cur && cur.who === 'hero'
}
export function aliveEnemies(state: GameState) {
  return state.enemies.filter((e) => e.alive)
}

export function advanceTurn(state: GameState, evs: GameEvent[]) {
  if (state.phase !== 'combat') return
  state.turnIdx += 1
  if (state.turnIdx >= state.turnQueue.length) {
    // новый раунд: эффекты начала раунда
    state.round += 1
    state.turnIdx = 0
    state.enemies.forEach((e) => {
      if (!e.alive) return
      const sp = ENEMIES[e.id].special || []
      sp.forEach((s) => {
        if (s.type === 'regen' && !e.regenHit && e.hp > 0 && e.hp < e.maxHp) {
          // Реген 5-15% макс.хп с F4 (часть C 2026-12-14: «троли на любом уровне +2 — пусть
          // регенят 5-15%, рандомайзером; на первом этаже не меняй»). F1-3 (тролль — босс F3) —
          // старая плоская формула. e.maxHp уже масштабирован этажом (scaleFor); ri тратится
          // только в бою с регенерящимся врагом — сид-поток прочих боёв не сдвигается.
          const amt =
            state.floor >= 4
              ? Math.max(1, Math.round((e.maxHp * ri(state, 5, 15)) / 100))
              : Math.max(1, Math.round(s.amt! * soloHpFor(state, e.boss)))
          const before = e.hp
          e.hp = Math.min(e.maxHp, e.hp + amt)
          evs.push({ t: 'heal', before, target: e.uid, amt, hp: e.hp, note: 'регенерация' })
          lg(state, e.name + ': регенерация +' + amt + ' хитов.', 'info')
        }
      })
      e.regenHit = false
      if (e.breathCd > 0) e.breathCd -= 1
      if (e.gazeCd > 0) e.gazeCd -= 1
      if (e.advOn > 0) e.advOn -= 1
      if (e.disadNext > 0) e.disadNext -= 1
    })
    const fx = state.fx
    ;(['bless', 'favor', 'acSof', 'invis', 'fireShield'] as const).forEach((k) => {
      if (fx[k] > 0) fx[k] -= 1
    })
    ;(['poison', 'curse'] as const).forEach((k) => {
      if (fx[k] > 0) fx[k] -= 1
    })
    if (fx.concLeft > 0) {
      fx.concLeft -= 1
      if (fx.concLeft <= 0) fx.concSpell = null
    }
    evs.push({ t: 'round', n: state.round })
    lg(state, '— Раунд ' + state.round + ' —', 'sys')
  }
  const cur = currentTurn(state)
  if (cur && cur.who === 'hero') {
    // паралич/очарование — пропуск хода героя
    if (state.fx.paralysis > 0 || state.fx.charm > 0) {
      const why = state.fx.paralysis > 0 ? 'Парализован' : 'Очарован'
      if (state.fx.paralysis > 0) state.fx.paralysis -= 1
      if (state.fx.charm > 0) state.fx.charm -= 1
      lg(state, why + ': ' + state.name + ' пропускает ход!', 'bad')
      evs.push({ t: 'skip', name: state.name })
      advanceTurn(state, evs)
      return
    }
    heroTurnStartReset(state)
    state.bonusUsed = false
    state.extraAction = false
    state.sneakUsed = false
    state.smitedThisTurn = false
    state.cast2Offered = false // второе заклинание за очко колдовства: предложение свежее
    state.cast2Spent = false
    evs.push({ t: 'turn', who: 'hero' })
    return
  }
  if (cur) evs.push({ t: 'turn', who: 'enemy', uid: cur.who })
}

// сброс одноразовых реакций в начале хода героя
export function heroTurnStartReset(state: GameState) {
  state.fx.cwUsed = false
  state.fx.ucUsed = false
  state.fx.reactor = null
}

// ─── спасброски ───
export function heroSaveRoll(
  state: GameState,
  ab: string,
  dc: number,
  evs: GameEvent[],
  label: string,
  adv?: boolean,
) {
  // v=20261214j (правда лога): поток ri() не тронут — преимущество: 2 d20 (порядок r1, r2),
  // обычный: 1; в лог при преимуществах выводятся оба кубика (в сумму идёт больший)
  const r1 = ri(state, 1, 20)
  const r2 = adv ? ri(state, 1, 20) : 0
  const roll = adv ? Math.max(r1, r2) : r1
  let bonus = heroSaveBonus(state, ab)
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
  if (hasProp(state, 'ward')) {
    bonus += 1
    parts.push('оберег +1')
  } // свойство брони/аксессуара
  const total = roll + bonus
  const ok = roll === 20 || total >= dc
  evs.push({
    t: 'save',
    ab,
    roll,
    dice: adv ? [r1, r2] : [roll],
    bonus,
    total,
    dc,
    ok,
    label: label || '',
    adv: !!adv,
  })
  lg(
    state,
    'Спасбросок ' +
      ABIL_RU[ab] +
      (label ? ' — ' + label : '') +
      (adv ? ' (преимущество)' : '') +
      ': d20=' +
      (adv ? roll + '/' + (roll === r1 ? r2 : r1) : roll) +
      (parts.length ? ' [' + parts.join(', ') + ']' : '') +
      ' + ' +
      bonus +
      ' = ' +
      total +
      ' против СЛ ' +
      dc +
      ' — ' +
      (ok ? 'успех!' : 'провал!'),
    ok ? 'info' : 'bad',
  )
  return ok
}
export function applyHeroCC(state: GameState, kind: string, evs: GameEvent[]) {
  if (state.fx.ccLock) {
    lg(
      state,
      state.name +
        ': ' +
        (kind === 'charm' ? 'песня' : 'сковывающая сила') +
        ' не берёт — за этот бой обездвиживание уже сработало против вас.',
      'sys',
    )
    return false
  }
  state.fx.ccLock = true
  if (kind === 'charm') state.fx.charm = 1
  else state.fx.paralysis = 1
  return true
}

export const CC_ONLY_SPECIALS: Record<string, number> = { song: 1, gaze: 1, cry: 1, dirtytrick: 1 }

// спасброски врагов: фиксированный модификатор по CR (упрощение)
export function enemySaveRoll(state: GameState, e: Enemy, ab: string, dc: number, evs: GameEvent[]) {
  const table: Record<string, number> = {
    '1/8': 0,
    '1/4': 1,
    '1/2': 1,
    '1': 2,
    '2': 2,
    '3': 3,
    '5': 4,
    '6': 4,
    '9': 5,
  }
  const bonus = table[ENEMIES[e.id].cr] || 0
  const roll = ri(state, 1, 20)
  const total = roll + bonus
  const ok = total >= dc
  // v=20261214j (правда лога): спасброски врагов молчали в хронике — результаты заклинаний
  // героя со спасброском были невидимы (событие esave остаётся как было)
  lg(
    state,
    e.name +
      ': спасбросок ' +
      ABIL_RU[ab] +
      ' d20=' +
      roll +
      (bonus ? ' + ' + bonus : '') +
      ' = ' +
      total +
      ' против СЛ ' +
      dc +
      ' — ' +
      (ok ? 'успех.' : 'провал!'),
    'sys',
  )
  evs.push({ t: 'esave', uid: e.uid, ab, roll, bonus, total, dc, ok })
  return ok
}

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
  const et = ENEMIES[e.id].etype || ETYPES[e.id] || 'beast'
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

export function applyDamageToEnemy(
  state: GameState,
  e: Enemy,
  amt: number,
  dtype: string,
  evs: GameEvent[],
  opts: Options,
) {
  opts = opts || {}
  // v=20261216a: по трупам урона нет (страховка двойного убийства — «кара» прошлого
  // хода била по уже мёртвой цели: второй 'die', двойные золото/лут/опыт)
  if (!e.alive) return
  const base = ENEMIES[e.id]
  if (base.immune && base.immune.includes(dtype)) {
    // v=20261215r: hp в событии — промежуточное значение после этого удара (для баров во
    // время проигрывания: плеер играет события, а state к этому моменту уже финален)
    evs.push({ t: 'dmg', before: e.hp, target: e.uid, amt: 0, dtype, note: 'иммунитет', hp: e.hp })
    lg(state, e.name + ' не чувствует этот урон (' + (DMG_RU[dtype] || dtype) + ').', 'info')
    return
  }
  if (base.vuln && base.vuln.includes(dtype)) amt *= 2
  if (base.resist && base.resist.includes(dtype)) amt = Math.ceil(amt / 2)
  e.hp -= amt
  evs.push({
    t: 'dmg',
    before: e.hp + amt,
    target: e.uid,
    amt,
    dtype,
    crit: !!opts.crit,
    saved: !!opts.saved,
    hp: e.hp,
  })
  if (dtype === 'fire' || dtype === 'acid') e.regenHit = true
  if (e.hp <= 0) killEnemy(state, e, evs, amt)
}

export function grantTalisman(state: GameState, evs: GameEvent[]) {
  if (state.inv.some((i) => i.kind === 'talisman')) {
    lg(state, 'Второй Талисман бессмертия рассыпался прахом — в сумке уже есть свой.', 'sys')
    evs.push({ t: 'fxnote', target: 'hero', text: 'Дубль талисмана сгорел' })
    return
  }
  const it = newItem(state, 'talisman', 'immortal', 0)
  state.inv.push(it)
  lg(state, 'Босс оставил Талисман бессмертия! При гибели он воскресит героя — лишь раз.', 'loot')
  evs.push({ t: 'loot', item: it, from: 'босс' })
}
export function tryTalismanRevive(state: GameState, evs: GameEvent[]) {
  const idx = state.inv.findIndex((i) => i.kind === 'talisman')
  if (idx < 0) return false
  state.inv.splice(idx, 1) // талисман сгорает
  state.hp = state.maxHp
  state.fx.paralysis = 0
  state.fx.charm = 0
  state.fx.poison = 0
  state.fx.curse = 0
  if (state.section && state.section.active) {
    state.enemies = []
    state.turnQueue = []
    state.turnIdx = 0
    state.fx.shieldBuff = 0
    state.chestOpened = true
    state.fountainUsed = true
    state.merchant = null
    if (state.section.idx > 1) {
      state.section.idx -= 1
      state.phase = 'explore'
      state.roomCleared = true
      lg(
        state,
        '☥ Талисман бессмертия вспыхивает золотом — ' +
          state.name +
          ' отступает в предыдущую комнату коридора. Талисман рассыпается прахом.',
        'levelup',
      )
    } else {
      state.section = null
      state.phase = 'explore'
      state.roomType = 'three_doors'
      state.roomCleared = true
      lg(
        state,
        '☥ Талисман бессмертия вспыхивает золотом — ' +
          state.name +
          ' возвращается в зал трёх дверей. Талисман рассыпается прахом.',
        'levelup',
      )
    }
    evs.push({ t: 'revive', room: state.room })
    return true
  }
  const deathRoom = state.room
  if (deathRoom <= 1) {
    lg(
      state,
      '☥ Талисман бессмертия вспыхивает золотом — ' +
        state.name +
        ' восстаёт из небытия прямо посреди боя! Твари остаются и продолжают атаковать. Талисман рассыпается прахом.',
      'levelup',
    )
  } else {
    if (state.enemies.some((e) => e.alive)) state.fleeStash = { room: deathRoom, enemies: state.enemies }
    state.room -= 1
    state.floor = floorOf(state.room)
    state.phase = 'explore'
    state.roomCleared = true
    state.enemies = []
    state.turnQueue = []
    state.turnIdx = 0
    state.fx.shieldBuff = 0
    state.roomType = 'combat' // нейтральное убежище: без лута, фонтана и торговца (как при побеге)
    state.roomCursed = false // убежище не проклято (проклятая комната — в stash)
    state.chestOpened = true
    state.fountainUsed = true
    state.merchant = null
    lg(
      state,
      '☥ Талисман бессмертия вспыхивает золотом — ' +
        state.name +
        ' восстаёт из небытия и отступает в предыдущий зал. Талисман рассыпается прахом.',
      'levelup',
    )
  }
  evs.push({ t: 'revive', room: state.room })
  return true
}

export function killEnemy(state: GameState, e: Enemy, evs: GameEvent[], lastDmg: number) {
  // v=20261216a: повторное «убийство» невозможно (двойные 'die'/золото/лут/опыт)
  if (!e.alive) return
  const base = ENEMIES[e.id]
  // Стойкость нежити зомби: при 0 хитов спасбросок ТЕЛ (5 + урон), иначе смерть
  const sp = base.special || []
  if (lastDmg != null && sp.some((s) => s.type === 'fortitude')) {
    const dc = 5 + lastDmg
    const roll = ri(state, 1, 20)
    const ok = roll >= dc
    // fort: 1 — маркер «Стойкости нежити» (v=20261216a): UI возвращает бар врага на 1 хит
    evs.push({ t: 'esave', uid: e.uid, ab: 'con', roll, bonus: 0, total: roll, dc, ok, fort: 1 })
    if (ok) {
      e.hp = 1
      lg(
        state,
        e.name +
          ' падает, но всё ещё дёргается — Стойкость нежити (d20=' +
          roll +
          ' против СЛ ' +
          dc +
          ', остался на 1 хите)!',
        'info',
      )
      evs.push({ t: 'fxnote', target: e.uid, text: 'Стойкость нежити: 1 хит!' })
      return
    }
  }
  e.alive = false
  e.hp = 0
  state.kills += 1
  evs.push({ t: 'die', uid: e.uid, name: e.name })
  lg(state, e.name + ' повержен!', 'good')
  if (!e.shadow) gainXP(state, (e.xp != null ? e.xp : base.xp) * (e.mini ? 2 : 1), evs)
  // v=20261214m: тень — без золота; ri НЕ тратится (сид-поток наградных боёв идентичен v-l)
  if (!e.shadow) {
    const g = ri(state, base.gold[0], base.gold[1]) * (e.mini ? 2 : 1)
    // «Алчность» (свойство оружия): +25% золота с убийств
    const gBonus = hasProp(state, 'greed') ? Math.max(1, Math.round(g * 0.25)) : 0
    const gTotal = g + gBonus
    state.gold += gTotal
    state.goldEarned += gTotal
    evs.push({ t: 'gold', amt: gTotal, note: gBonus ? 'алчность +25%' : undefined })
    lg(state, 'Золото: +' + gTotal + (gBonus ? ' (алчность +25%)' : '') + '.', 'loot')
  }
  if (base.boss && !e.shadow) {
    const bg = LOOT.bossGoldBonus * state.floor
    state.gold += bg
    state.goldEarned += bg
    evs.push({ t: 'gold', amt: bg, note: 'сокровища босса' })
  }
  // Талисман бессмертия: босс роняет его с шансом 5% (e.boss — инстанс-флаг, покрывает и asBoss-тролля)
  if (e.boss && !e.shadow && ri(state, 1, 100) <= LOOT.bossTalismanPct) grantTalisman(state, evs)
  // лут с врага: шанс 5–25% (v=20261214m: тень — без дропа, ri не тратится)
  if (!e.shadow) {
    const chance = ri(state, LOOT.enemyDropPct[0], LOOT.enemyDropPct[1])
    if (ri(state, 1, 100) <= chance) {
      const it = rollLootItem(state, base.tier, false)
      const res = gainLootItem(state, it) // кап зелий: излишек → золото за 10% цены
      if (res.converted) {
        evs.push({ t: 'gold', amt: res.gold, note: 'сумка полна зелий' })
      } else {
        evs.push({ t: 'loot', item: it, from: e.name })
        lg(state, 'Добыча с ' + e.name + ': ' + itemName(it) + '!', 'loot')
      }
    }
  }
  // Эрик Пенисов: при обысках с трупа возвращается украденное золото вдвое больше
  // (пасхалка к секретному боссу 2026-12-12 — карманник платит вдвое)
  if (e.id === 'eric_pinsow' && state.ericStolen > 0) {
    const back = state.ericStolen * 2
    state.gold += back
    state.goldEarned += back
    state.ericStolen = 0
    evs.push({ t: 'gold', amt: back, note: 'возврат кражи Эрика' })
    lg(state, 'Обыск с Эрика: украденное золото вернулось вдвое больше — +' + back + '!', 'loot')
  }
  if (e.id === 'ancient_white_dragon') {
    state.dragonSlain = true
    checkVictory(state, evs)
  }
  if (!aliveEnemies(state).length) {
    const bossE = state.enemies.find((x) => x.boss)
    const hunt =
      bossE && state.floor === VAULT_FLOOR && roomInFloor(state.room) === ROOM_BOSS_IN_FLOOR
        ? { name: bossE.name }
        : null
    endCombatVictory(state, evs, hunt)
  }
}

export function endCombatVictory(state: GameState, evs: GameEvent[], hunt?: { name: string } | null) {
  state.phase = 'explore'
  state.roomCleared = true
  state.enemies = []
  state.turnQueue = []
  state.turnIdx = 0
  state.fx.shieldBuff = 0 // «Щит» действует до конца боя
  state.flameBlade = false // «Пламенный клинок» гаснет с концом боя (v=20261215ab)
  state.fx.poison = 0
  state.fx.curse = 0
  state.fx.paralysis = 0
  state.fx.charm = 0
  if (hasProp(state, 'regen')) {
    const r = rollDice(state, '1d4')
    healHero(state, r.total, evs, 'Исцеление ' + dieStr('1d4', r.parts))
  }
  if (hunt) {
    lg(state, 'Могучий враг повержен, но охота продолжается', 'levelup')
    evs.push({ t: 'boss9slain', name: hunt.name })
  } else {
    evs.push({ t: 'victory', room: state.room })
    lg(state, 'Комната очищена. Дверь впереди открывается.', 'good')
  }
}

export function applyDamageToHero(
  state: GameState,
  amt: number,
  dtype: string,
  evs: GameEvent[],
  opts: Options,
) {
  opts = opts || {}
  // черта «Стойкий к стихиям»: сопротивление урону огнём и холодом
  if ((dtype === 'fire' || dtype === 'cold') && hasFeat(state, 'elemental_tough') && amt > 0) {
    const before = amt
    amt = Math.ceil(amt / 2)
    lg(state, 'Стойкий к стихиям: ' + before + ' → ' + amt + ' (стихийный урон вдвое слабее).', 'sys')
  }
  // «Огненный щит» (v-g): сопротивление уроном холодом. Со «Стойким к стихиям» НЕ
  // складывается — резист один (если черта взята, срабатывает она; иначе щит)
  if (dtype === 'cold' && state.fx.fireShield > 0 && amt > 0 && !hasFeat(state, 'elemental_tough')) {
    const before = amt
    amt = Math.ceil(amt / 2)
    lg(state, 'Огненный щит: ' + before + ' → ' + amt + ' (пламя гасит холод вдвое).', 'sys')
  }
  if (state.cls === 'rogue' && featUnlocked(state, 'uncanny') && !state.fx.ucUsed && amt > 0 && opts.attack) {
    state.fx.ucUsed = true
    const before = amt
    amt = Math.floor(amt / 2)
    evs.push({ t: 'react', name: 'Невероятный уклон' })
    // v=20261214j (правда лога): цифры как у двух стихийных резистов («было → стало»)
    lg(
      state,
      'Невероятный уклон: ' + state.name + ' смягчает удар — ' + before + ' → ' + amt + ' урона.',
      'sys',
    )
  }
  state.hp -= amt
  state.curseDmg = (state.curseDmg || 0) + amt // учёт боли для «лёгкости» (Кровавое проклятие)
  // v=20261215r: hp — промежуточное значение после этого удара (бар героя во время
  // проигрывания: state к моменту плеера уже финален — несколько атак врага подряд)
  evs.push({
    t: 'dmg',
    before: state.hp + amt,
    target: 'hero',
    amt,
    dtype,
    crit: !!opts.crit,
    saved: !!opts.saved,
    hp: state.hp,
  })
  if (state.hp <= 0) heroDies(state, evs, opts.note || '')
}
export function heroDies(state: GameState, evs: GameEvent[], cause: string) {
  if (tryTalismanRevive(state, evs)) return // Талисман бессмертия: воскрешение вместо смерти
  state.hp = 0
  state.phase = 'dead'
  state.deathCause = cause || 'в бою'
  evs.push({ t: 'dead', cause: cause || '' })
  lg(
    state,
    state.name +
      ' пал(а) на этаже «' +
      floorData(state.floor).name +
      '», комната ' +
      roomInFloor(state.room) +
      '.',
    'bad',
  )
}

import { healHero } from './character'
import type { GameEvent, GameState, Options, Spell } from './types'
import { ABIL_SHORT, DMG_RU, SPELLS, WEAPONS, POTIONS, SCROLLS } from './data'
import { ri, rollDice, dieStr, modStr } from './dice'
import {
  overLv,
  scaleDie,
  slotTable,
  RECOVER_CFG,
  heroMod,
  weaponOf,
  castAbOf,
  spellAtkBonus,
  spellDC,
  maxSlotCircle,
  slotsLeft,
  featUnlocked,
  knownSpells,
  lg,
} from './character'
import { floorOf } from './dungeon'
import {
  isHeroTurn,
  aliveEnemies,
  advanceTurn,
  enemySaveRoll,
  heroAttackOnce,
  applyDamageToEnemy,
} from './combat'

// ─── действия героя в бою ───
export function guardHeroTurn(state: GameState, evs: GameEvent[]) {
  if (state.phase !== 'combat') {
    evs.push({ t: 'err', msg: 'Сейчас не бой.' })
    return false
  }
  if (!isHeroTurn(state)) {
    evs.push({ t: 'err', msg: 'Сейчас не ваш ход.' })
    return false
  }
  if (state.fx.paralysis > 0 || state.fx.charm > 0) {
    evs.push({ t: 'err', msg: 'Вы не можете действовать.' })
    return false
  }
  return true
}
export function guardCast2Offer(state: GameState, evs: GameEvent[]) {
  if (!state.cast2Offered) return false
  evs.push({
    t: 'err',
    msg: 'Предложение второго заклинания висит: сотворите второе заклинание (1 очко колдовства) или завершите ход — отказ не тратит очко.',
  })
  return true
}
export function pickTarget(state: GameState, uid: number | null | undefined) {
  if (uid == null) {
    const cur = state.enemies.find((e) => e.uid === state.target && e.alive)
    if (cur) return cur
    return aliveEnemies(state)[0] || null
  }
  return state.enemies.find((e) => e.uid === uid && e.alive) || null
}
// после действия героя: «Всплеск действий» оставляет ход, иначе — передача хода
export function afterHeroAction(state: GameState, evs: GameEvent[]) {
  if (state.extraAction) {
    state.extraAction = false
    lg(state, 'Всплеск действий: дополнительное действие!', 'sys')
    evs.push({ t: 'extraTurn' })
    return
  }
  advanceTurn(state, evs)
}

// opts: {target, smite}
export function playerAttack(state: GameState, opts: Options): GameEvent[] {
  opts = opts || {}
  const evs: GameEvent[] = []
  if (!guardHeroTurn(state, evs)) return evs
  if (guardCast2Offer(state, evs)) return evs // оффер второго заклинания — атака недоступна (v=20261215c)
  const e = pickTarget(state, opts.target)
  if (!e) {
    evs.push({ t: 'err', msg: 'Нет цели.' })
    return evs
  }
  state.target = e.uid
  const attacks = featUnlocked(state, 'extraattack') ? 2 : 1
  let hitOnce = false
  for (let i = 0; i < attacks; i++) {
    if (!e.alive || state.phase !== 'combat') break
    const r = heroAttackOnce(state, e, evs)
    if (r.hit) hitOnce = true
  }
  if (
    hitOnce &&
    opts.smite &&
    state.cls === 'paladin' &&
    !state.smitedThisTurn &&
    e.alive &&
    state.phase === 'combat'
  ) {
    const w = weaponOf(state)
    const wd = w ? WEAPONS[w.id] : null
    const left = slotsLeft(state)
    const lvl = left.findIndex((x) => x > 0)
    if (state.bonusUsed) {
      evs.push({ t: 'err', msg: 'Божественная кара не сработала: бонусное действие уже использовано.' })
    } else if (!wd || wd.ranged) {
      evs.push({ t: 'err', msg: 'Божественная кара не сработала: нужно оружие ближнего боя.' })
    } else if (lvl < 0) {
      evs.push({ t: 'err', msg: 'Божественная кара не сработала: все ячейки заклинаний истраты.' })
    } else {
      state.slotsUsed[lvl] += 1
      state.bonusUsed = true
      state.smitedThisTurn = true
      const smiteExpr = 2 * (lvl + 1) + overLv(state) + 'd8' // свыше 5-го — +1d8/уровень
      const dmg = rollDice(state, smiteExpr)
      const smAb = castAbOf(state) // кара — от заклинательной способности класса (унификация 2026-12-12)
      const wm = heroMod(state, smAb)
      const stotal = dmg.parts.reduce((a, b) => a + b, 0) + wm
      evs.push({ t: 'smite', slot: lvl + 1, amt: stotal, target: e.uid })
      lg(
        state,
        state.name +
          ': БОЖЕСТВЕННАЯ КАРА! Ячейка ' +
          (lvl + 1) +
          '-го круга: ' +
          dieStr(smiteExpr, dmg.parts) +
          (wm ? ' ' + modStr(wm, ABIL_SHORT[smAb]) : '') +
          ' = ' +
          stotal +
          ' урона излучением.',
        'crit',
      )
      const alive = e.alive
      applyDamageToEnemy(state, e, stotal, 'radiant', evs, {})
      if (alive && !aliveEnemies(state).length) {
        /* победа уже в applyDamage */
      }
    }
  }
  if (state.phase === 'combat' && aliveEnemies(state).length) afterHeroAction(state, evs)
  return evs
}

// умения класса. opts: {amount} для возложения рук
export function useAbility(state: GameState, id: string, opts: Options = {}): GameEvent[] {
  opts = opts || {}
  const evs: GameEvent[] = []
  if (!guardHeroTurn(state, evs)) return evs
  if (guardCast2Offer(state, evs)) return evs // оффер висит — умения недоступны (v=20261215c)
  const L = state.level
  switch (id) {
    case 'secondwind': {
      if (state.cls !== 'fighter' || !featUnlocked(state, 'secondwind')) return evs
      if (!state.uses.secondwind) {
        evs.push({ t: 'err', msg: 'Второе дыхание уже использовано до привала.' })
        return evs
      }
      if (state.bonusUsed) {
        evs.push({ t: 'err', msg: 'Бонусное действие уже использовано.' })
        return evs
      }
      state.uses.secondwind = false
      state.bonusUsed = true
      const h = rollDice(state, '1d10')
      healHero(state, h.total + L, evs, 'Второе дыхание')
      // v=20261214p: бонусное действие НЕ заканчивает ход (как зелья v=p и бонус-заклинания
      // v=g) — afterHeroAction убран, основное действие остаётся (можно атаковать)
      break
    }
    case 'flameblade': {
      if (state.cls !== 'fighter' || !featUnlocked(state, 'flameblade')) return evs
      if (!state.uses.flameblade) {
        evs.push({ t: 'err', msg: 'Пламенный клинок: заряды кончились до привала.' })
        return evs
      }
      if (state.bonusUsed) {
        evs.push({ t: 'err', msg: 'Бонусное действие уже использовано.' })
        return evs
      }
      if (state.flameBlade) {
        evs.push({ t: 'err', msg: 'Оружие уже пылает.' })
        return evs
      }
      state.uses.flameblade -= 1
      state.bonusUsed = true
      state.flameBlade = true
      const fbDice = 1 + Math.floor((L - 1) / 2)
      lg(
        state,
        state.name +
          ' воспламеняет оружие — Пламенный клинок: +' +
          fbDice +
          'd4 огнём за попадание до конца боя!',
        'sys',
      )
      evs.push({ t: 'fxnote', target: 'hero', text: 'Пламенный клинок: +' + fbDice + 'd4' })
      break
    }
    case 'actionsurge': {
      if (state.cls !== 'fighter' || !featUnlocked(state, 'actionsurge')) return evs
      if (!state.uses.actionsurge) {
        evs.push({ t: 'err', msg: 'Всплеск действий уже использован до привала.' })
        return evs
      }
      state.uses.actionsurge = false
      state.extraAction = true
      lg(
        state,
        state.name + ' использует Всплеск действий — в этом ходу доступно ещё одно БЕСПЛАТНОЕ действие!',
        'sys',
      )
      evs.push({ t: 'fxnote', target: 'hero', text: 'Всплеск действий' })
      break // ход не переходит: первое действие после всплеска тоже бесплатно
    }
    case 'hide': {
      // v=20261215q: гейт по id фичи 'hide' (в data.js «ловкие действия» — две фичи,
      // зонтик 'cunning' удалён; иначе featUnlocked не находил бы фичу и умение молча гасло)
      if (state.cls !== 'rogue' || !featUnlocked(state, 'hide')) return evs
      if (state.bonusUsed) {
        evs.push({ t: 'err', msg: 'Бонусное действие уже использовано.' })
        return evs
      }
      state.bonusUsed = true
      state.fx.hidden = true
      lg(state, state.name + ' растворяется в тенях — следующая атака с преимуществом.', 'sys')
      evs.push({ t: 'fxnote', target: 'hero', text: 'Спрятался: преимущество' })
      // v=20261214p: бонусное действие НЕ заканчивает ход — преимущество сработает на атаку
      // этого же хода (afterHeroAction убран)
      break
    }
    case 'disengage': {
      // v=20261215q: гейт по id фичи 'disengage' (см. case 'hide' выше)
      if (state.cls !== 'rogue' || !featUnlocked(state, 'disengage')) return evs
      if (state.bonusUsed) {
        evs.push({ t: 'err', msg: 'Бонусное действие уже использовано.' })
        return evs
      }
      state.bonusUsed = true
      state.fx.reactor = 'disengage'
      lg(state, state.name + ' отступает — следующая атака врага по нему с помехой.', 'sys')
      evs.push({ t: 'fxnote', target: 'hero', text: 'Отступил: помеха врагам' })
      // v=20261214p: бонусное действие НЕ заканчивает ход (afterHeroAction убран)
      break
    }
    case 'layonhands': {
      if (state.cls !== 'paladin') return evs
      if (state.lolLeft <= 0) {
        evs.push({ t: 'err', msg: 'Запас Возложения рук пуст — нужен длинный отдых.' })
        return evs
      }
      const amt = opts.amount === undefined ? state.lolLeft : opts.amount
      if (!Number.isSafeInteger(amt) || amt < 1 || amt > state.lolLeft)
        return [{ t: 'err', msg: 'Укажите целое число хитов в пределах запаса Возложения рук.' }]
      state.lolLeft -= amt
      healHero(state, amt, evs, 'Возложение рук')
      afterHeroAction(state, evs)
      break
    }
    case 'inspiration': {
      if (state.cls !== 'bard' || !featUnlocked(state, 'inspiration')) return evs
      if (state.biLeft <= 0) {
        evs.push({ t: 'err', msg: 'Использования вдохновения кончились (восполняются длинным отдыхом).' })
        return evs
      }
      if (state.bonusUsed) {
        evs.push({ t: 'err', msg: 'Бонусное действие уже использовано.' })
        return evs
      }
      state.biLeft -= 1
      state.bonusUsed = true
      state.fx.biHeld = state.level >= 5 ? 'd8' : 'd6'
      lg(
        state,
        state.name + ' бросает кость вдохновения (' + state.fx.biHeld + ') на следующий бросок.',
        'sys',
      )
      evs.push({ t: 'fxnote', target: 'hero', text: 'Вдохновение: ' + state.fx.biHeld })
      if (featUnlocked(state, 'inspiringsong')) {
        const isH = rollDice(state, '1d4')
        healHero(state, isH.total + state.level + heroMod(state, 'cha'), evs, 'Вдохновляющая мелодия')
      }
      // v=20261214p: бонусное действие НЕ заканчивает ход — кость вдохновения сработает на
      // атаку/спасбросок этого же хода (afterHeroAction убран)
      break
    }
    case 'quicken': {
      if (state.cls !== 'sorcerer' || !featUnlocked(state, 'quicken')) return evs
      if (!state.uses.quicken) {
        evs.push({ t: 'err', msg: 'Ускоренное заклинание уже использовано до привала.' })
        return evs
      }
      state.uses.quicken = false
      state.fx.quickenReady = true
      lg(
        state,
        state.name +
          ' готовит Ускоренное заклинание: следующее заклинание 1-го круга — бонусным действием, ход не заканчивается.',
        'sys',
      )
      evs.push({ t: 'fxnote', target: 'hero', text: 'Ускоренное заклинание готово' })
      break // ход не переходит
    }
    case 'melt': {
      if (state.cls !== 'sorcerer' || !featUnlocked(state, 'fontmagic')) return evs
      if (state.sorcPts < 2) {
        evs.push({ t: 'err', msg: 'Переплавка стоит 2 очка колдовства.' })
        return evs
      }
      const max1 = slotTable(state)[0] || 0
      if (!max1 || state.slotsUsed[0] <= 0) {
        evs.push({ t: 'err', msg: 'Ячейки 1-го круга целы — переплавлять нечего.' })
        return evs
      }
      state.sorcPts -= 2
      state.slotsUsed[0] -= 1
      lg(state, state.name + ' переплавляет 2 очка колдовства в ячейку 1-го круга.', 'sys')
      evs.push({ t: 'fxnote', target: 'hero', text: 'Переплавка: −2 очка → ячейка' })
      afterHeroAction(state, evs)
      break
    }
    case 'recover': {
      if (!featUnlocked(state, 'recover')) return evs
      if (state.recoverLeft <= 0) {
        evs.push({ t: 'err', msg: 'Медитация уже использована до привала.' })
        return evs
      }
      const cfg = RECOVER_CFG[state.cls] || { cha: false, slot: false, resetUses: false }
      state.recoverLeft -= 1
      const mdDice = 1 + Math.floor((L - 1) / 2)
      const rh = rollDice(state, mdDice + 'd8')
      const ramt = rh.total + L + (cfg.cha ? heroMod(state, 'cha') : 0)
      const extras = []
      if (cfg.slot) {
        // маги возвращают одну потраченную ячейку (низший круг с тратой)
        for (let c = 0; c < 3; c++) {
          if (state.slotsUsed[c] > 0) {
            state.slotsUsed[c] -= 1
            extras.push('ячейка ' + (c + 1) + '-го круга')
            break
          }
        }
      }
      if (cfg.resetUses) {
        // воин сбрасывает траты Second Wind / Action Surge
        if (!state.uses.secondwind) {
          state.uses.secondwind = true
          extras.push('Второе дыхание')
        }
        if (!state.uses.actionsurge) {
          state.uses.actionsurge = true
          extras.push('Всплеск действий')
        }
      }
      healHero(state, ramt, evs, 'Медитация' + (mdDice > 1 ? ' ' + mdDice + 'd8' : ''))
      if (extras.length)
        lg(state, state.name + ' приходит в себя — восстановлены: ' + extras.join(', ') + '.', 'heal')
      afterHeroAction(state, evs)
      break
    }
    default:
      evs.push({ t: 'err', msg: 'Неизвестное умение.' })
  }
  return evs
}

export function usePotion(state: GameState, uid: number): GameEvent[] {
  const evs: GameEvent[] = []
  const it = state.inv.find((i) => i.uid === uid && i.kind === 'potion')
  if (!it) {
    evs.push({ t: 'err', msg: 'Зелья нет.' })
    return evs
  }
  if (state.phase === 'combat') {
    if (!guardHeroTurn(state, evs)) return evs
    if (guardCast2Offer(state, evs)) return evs // оффер висит — зелья недоступны (v=20261215c)
    if (state.bonusUsed) {
      evs.push({ t: 'err', msg: 'Бонусное действие уже использовано (зелье — бонусное действие).' })
      return evs
    }
    state.bonusUsed = true
  }
  state.inv.splice(state.inv.indexOf(it), 1)
  const p = POTIONS[it.id]
  const h = rollDice(state, p.heal)
  const sc = (p.perLv || 0) * (state.level - 1) // v=p: усиление за уровень (детерминированно)
  h.total += sc
  const im = heroMod(state, 'int')
  h.total += im
  const flat = /([+-]\d+)$/.exec(p.heal)
  healHero(
    state,
    h.total,
    evs,
    p.name +
      ': ' +
      dieStr(p.heal, h.parts) +
      (flat ? ' ' + modStr(+flat[1], 'основа') : '') +
      (sc ? ' ' + modStr(sc, 'уровень') : '') +
      (im ? ' ' + modStr(im, ABIL_SHORT.int) : '') +
      ' = ' +
      h.total,
  )
  return evs
}

// свиток: в бою читается действием (вне боя — свободно), творит своё заклинание
// без ячеек и без знания класса; сгорает только при успешном прочтении
export function useScroll(state: GameState, uid: number): GameEvent[] {
  const it = state.inv.find((i) => i.uid === uid && i.kind === 'scroll')
  if (!it) return [{ t: 'err', msg: 'Свитка нет.' }]
  const sc = SCROLLS[it.id]
  if (!sc || !SPELLS[sc.spell]) return [{ t: 'err', msg: 'Заклинание на свитке нечитаемо.' }]
  const evs = resolveSpell(state, sc.spell, { target: state.target }, true)
  if (!evs.some((e) => e.t === 'err')) {
    state.inv.splice(state.inv.indexOf(it), 1)
    lg(state, state.name + ': свиток рассыпается пеплом — заклинание прочитано!', 'sys')
  }
  return evs
}

export function fleeSuccess(state: GameState, evs: GameEvent[], txt?: string) {
  state.fleeStash = { room: state.room, enemies: state.enemies }
  state.room -= 1 // отход в предыдущий зал
  state.floor = floorOf(state.room)
  state.phase = 'explore'
  state.roomCleared = true
  state.enemies = []
  state.turnQueue = []
  state.turnIdx = 0
  state.fx.shieldBuff = 0 // бой окончен — «Щит» гаснет
  state.flameBlade = false // «Пламенный клинок» гаснет при отступлении (v=20261215ab)
  state.fx.poison = 0
  state.fx.curse = 0
  state.fx.paralysis = 0
  state.fx.charm = 0
  state.roomType = 'combat' // нейтральное убежище: без лута, фонтана и торговца
  state.roomCursed = false // убежище не проклято (проклятая комната — в stash)
  state.chestOpened = true
  state.fountainUsed = true
  state.merchant = null
  evs.push({ t: 'fled', room: state.room })
  lg(state, txt!, 'sys')
  lg(
    state,
    'Твари не стали бежать в догонку — но при возвращении встретят вас снова: их раны не зажили.',
    'info',
  )
}

export function flee(state: GameState): GameEvent[] {
  const evs: GameEvent[] = []
  if (!guardHeroTurn(state, evs)) return evs
  if (guardCast2Offer(state, evs)) return evs // оффер висит — отступление недоступно (v=20261215c); до броска d20 — RNG не тратится
  if (state.section && state.section.active) {
    evs.push({
      t: 'err',
      msg: 'Из секции нет выхода: коридор односторонний. Сражайтесь или используйте Талисман.',
    })
    return evs
  }
  // в первой комнате отступать некуда — за спиной вход в склеп
  if (state.room <= 1) {
    evs.push({ t: 'err', msg: 'Отступать некуда: за спиной вход в склеп. Из первой комнаты сбежать нельзя.' })
    return evs
  }
  const dc = 12
  const roll = ri(state, 1, 20)
  const bonus = heroMod(state, 'dex')
  const total = roll + bonus
  const ok = roll === 20 || total >= dc
  evs.push({ t: 'fleeRoll', roll, bonus, total, dc, ok })
  if (ok) {
    fleeSuccess(
      state,
      evs,
      state.name +
        ' отступает в предыдущий зал (d20=' +
        roll +
        ' + ' +
        bonus +
        ' = ' +
        total +
        ' против СЛ ' +
        dc +
        ').',
    )
  } else {
    lg(
      state,
      state.name +
        ': побег не удался (d20=' +
        roll +
        ' + ' +
        bonus +
        ' = ' +
        total +
        ' против СЛ ' +
        dc +
        ') — ход потерян!',
      'bad',
    )
    afterHeroAction(state, evs)
  }
  return evs
}

// Одно очко зарезервировано до отказа от второго заклинания или его оплаты.
export function overchannelLimit(state: GameState) {
  return Math.max(0, state.sorcPts - Number(state.cast2Offered))
}

function castTurnEnd(state: GameState, evs: GameEvent[], sp: Spell) {
  if (state.phase !== 'combat') return
  if (sp.lvl > 0 && state.cls === 'sorcerer' && !state.cast2Spent && state.cast2On !== false) {
    if ((state.sorcPts || 0) > 0) {
      // первое заклинание: ход жив — предлагаем второе за очко
      state.cast2Offered = true
      lg(
        state,
        state.name +
          ': магия манит — второе заклинание в этом ходу за очко колдовства (осталось ' +
          state.sorcPts +
          '). Ход не закончен: сотворите второе или завершите ход.',
        'sys',
      )
      evs.push({ t: 'castOffer', left: state.sorcPts })
      return // ход не переходит: герой действует ещё раз
    }
  }
  afterHeroAction(state, evs)
}

export function endHeroTurn(state: GameState): GameEvent[] {
  const evs: GameEvent[] = []
  if (!guardHeroTurn(state, evs)) return evs
  if (!state.cast2Offered) {
    evs.push({ t: 'err', msg: 'Сейчас завершать ход не нужно.' })
    return evs
  }
  state.cast2Offered = false
  lg(
    state,
    state.name +
      ': ход завершён — второе заклинание не сотворено, очко колдовства сохранено (' +
      (state.sorcPts || 0) +
      ' из ' +
      (state.sorcPtsMax || 0) +
      ').',
    'sys',
  )
  afterHeroAction(state, evs)
  return evs
}

export function castSpell(state: GameState, spellId: string, opts: Options): GameEvent[] {
  return resolveSpell(state, spellId, opts || {}, false)
}

function resolveSpell(state: GameState, spellId: string, opts: Options, fromScroll: boolean): GameEvent[] {
  const evs: GameEvent[] = []
  if (state.phase === 'dead') return [{ t: 'err', msg: 'Герой погиб.' }]
  // в бою нужно действие героя (свиток тоже тратит действие); вне боя свиток читается свободно
  if (!fromScroll || state.phase === 'combat') {
    if (!guardHeroTurn(state, evs)) return evs
  }
  const sp = SPELLS[spellId]
  if (!sp) {
    evs.push({ t: 'err', msg: 'Нет такого заклинания.' })
    return evs
  }
  if (sp.lvl === 0 && state.cast2Offered) {
    evs.push({
      t: 'err',
      msg: 'Заговор — не заклинание: вторым сотворите заклинание круга 1+ за очко колдовства или завершите ход — отказ не тратит очко.',
    })
    return evs
  }
  const effAb = castAbOf(state)
  const castMod = heroMod(state, effAb)
  if (!fromScroll && !knownSpells(state).includes(spellId)) {
    evs.push({ t: 'err', msg: 'Это заклинание не известно вашему классу.' })
    return evs
  }
  // ускоренное заклинание: 1-й круг как бонусное действие, ход не заканчивается
  const quick = !fromScroll && state.fx.quickenReady && sp.lvl === 1
  // бонусное действие: гейт ДО трат ячейки и заряда «Ускоренного заклинания» —
  // отклонённое бонусное действие не должно сжигать ресурсы (старый порядок жёг
  // ячейку до отказа; найден при переводе Щита на бонусное действие, v=20261213l)
  if ((sp.act === 'bonus' || quick) && state.bonusUsed) {
    evs.push({ t: 'err', msg: 'Бонусное действие уже использовано.' })
    return evs
  }
  if (sp.eff && sp.eff.mistyFlee) {
    if (state.section && state.section.active) {
      evs.push({
        t: 'err',
        msg: 'Из секции нет выхода: коридор односторонний. Сражайтесь или используйте Талисман.',
      })
      return evs
    }
    if (state.room <= 1) {
      evs.push({
        t: 'err',
        msg: 'Отступать некуда: за спиной вход в склеп. В первой комнате Туманный шаг не находит выхода.',
      })
      return evs
    }
  }
  const target = sp.target === 'enemy' ? pickTarget(state, opts.target) : null
  const targets = sp.target === 'allEnemies' ? aliveEnemies(state) : target ? [target] : []
  if (sp.target !== 'self' && !targets.length) return [{ t: 'err', msg: 'Нет цели.' }]

  const second = state.cast2Offered
  if (second && (state.cls !== 'sorcerer' || state.cast2Spent || !state.cast2On || state.sorcPts < 1))
    return [{ t: 'err', msg: 'Второе заклинание недоступно.' }]
  const spend = opts.overchannel ?? 0
  if (
    !Number.isSafeInteger(spend) ||
    spend < 0 ||
    spend > overchannelLimit(state) ||
    (spend > 0 && (state.cls !== 'sorcerer' || !sp.dmg))
  )
    return [{ t: 'err', msg: 'Недопустимая стоимость перегрузки.' }]
  // ячейки (свиток ячейки не тратит): ПРОВЕРКА до выставления флагов — отказ по ячейкам
  // не должен сжигать бонусное действие / заряд «Ускоренного заклинания» (хвост v=20261214g:
  // старый порядок выставлял bonusUsed/quickenReady до проверки ячеек, и неудачный каст
  // без ячеек сжигал бонус на ход)
  let useAt = -1
  if (sp.lvl > 0 && !fromScroll) {
    const circle = sp.lvl
    if (circle > maxSlotCircle(state)) {
      evs.push({
        t: 'err',
        msg: 'Нужны ячейки ' + circle + '-го круга (сейчас доступны до ' + maxSlotCircle(state) + '-го).',
      })
      return evs
    }
    for (let c = circle; c <= maxSlotCircle(state); c++) {
      const max = slotTable(state)[c - 1] || 0
      if (max - (state.slotsUsed[c - 1] || 0) > 0) {
        useAt = c - 1
        break
      }
    }
    if (useAt < 0) {
      evs.push({ t: 'err', msg: 'Ячейки ' + circle + '-го круга закончились.' })
      return evs
    }
  }
  if (quick) state.fx.quickenReady = false
  if (sp.act === 'bonus' || quick) state.bonusUsed = true
  if (useAt >= 0) {
    state.slotsUsed[useAt] += 1
    evs.push({ t: 'slot', used: useAt + 1 })
  }
  // После всех проверок оплачиваем действие до урона, победы или побега.
  state.sorcPts -= Number(second) + spend
  if (second) {
    state.cast2Offered = false
    state.cast2Spent = true
    lg(
      state,
      state.name +
        ': ⚡ второе заклинание — очко колдовства истрачено (осталось ' +
        state.sorcPts +
        ' из ' +
        state.sorcPtsMax +
        ').',
      'sys',
    )
    evs.push({ t: 'cast2', left: state.sorcPts })
  }
  // концентрация: новое концентрационное заклинание снимает старое
  if (sp.conc) {
    if (state.fx.concSpell && state.fx.concSpell !== spellId) {
      lg(state, state.name + ': концентрация (' + SPELLS[state.fx.concSpell].name + ') прервана.', 'info')
    }
    state.fx.concSpell = spellId
    state.fx.concLeft = sp.conc
    if (spellId === 'bless') state.fx.bless = sp.conc
    if (spellId === 'divinefavor') state.fx.favor = sp.conc
    if (spellId === 'shieldoffaith') state.fx.acSof = sp.conc
    if (spellId === 'invisibility') state.fx.invis = sp.conc
    if (spellId === 'flameshield') state.fx.fireShield = sp.conc
  }
  if (spellId === 'flameshield') {
    lg(
      state,
      state.name +
        ': Огненный щит — пламя опоясывает вас: сопротивление холодом, враги в ближнем бою получают 2d6 огнём.',
      'sys',
    )
    evs.push({ t: 'fxnote', target: 'hero', text: 'Огненный щит', sid: 'flameshield' })
  }
  if (spellId === 'shield') {
    state.fx.shieldBuff = 1
    lg(state, state.name + ': Щит — иллюзорный барьер опоясывает вас, +2 к КД до конца боя.', 'sys')
    evs.push({ t: 'fxnote', target: 'hero', text: 'Щит +2 КД', sid: 'shield' })
    if (second) castTurnEnd(state, evs, sp)
    else if (quick) evs.push({ t: 'extraTurn' })
    return evs
  }
  if (spellId === 'mirrorimage') {
    state.fx.images = 3
    lg(state, state.name + ': Отражения — три двойника кружат вокруг вас.', 'sys')
    evs.push({ t: 'fxnote', target: 'hero', text: 'Отражения ×3', sid: 'mirrorimage' })
  }
  if (sp.eff && sp.eff.mistyFlee) {
    lg(
      state,
      state.name +
        ': Туманный шаг — мир складывается серебристым туманом, и герой уже за спиной врагов (побег гарантирован, без проверки).',
      'sys',
    )
    fleeSuccess(state, evs)
    return evs
  }
  if (sp.eff?.enemyParalyze && target) {
    target.paralyzed = sp.eff.enemyParalyze
    lg(state, sp.name + ': ' + target.name + ' скован тенями — парализован, теряет следующий ход.', 'sys')
    evs.push({ t: 'fxnote', target: target.uid, text: 'Оковы', sid: spellId })
    castTurnEnd(state, evs, sp)
    return evs
  }
  // лечение себе (свыше 5-го уровня — +1 кубик лечения за уровень)
  if (sp.heal) {
    const m = /@(\w+)/.exec(sp.heal)
    const baseExpr = scaleDie(sp.heal.replace(/[+-]?@\w+/, ''), overLv(state))
    const h = rollDice(state, baseExpr)
    const ab = fromScroll ? effAb : m ? m[1] : null // свиток — от заклинательной способности читающего
    const hm = ab ? heroMod(state, ab) : 0
    h.total += hm
    const flat = /([+-]\d+)$/.exec(baseExpr)
    healHero(
      state,
      h.total,
      evs,
      sp.name +
        ': ' +
        dieStr(baseExpr, h.parts) +
        (flat ? ' ' + modStr(+flat[1], 'основа') : '') +
        (hm ? ' ' + modStr(hm, ABIL_SHORT[ab!]) : '') +
        ' = ' +
        h.total,
    )
    if (quick && !second) {
      evs.push({ t: 'extraTurn' })
      return evs
    }
    if (second || sp.act !== 'bonus') castTurnEnd(state, evs, sp)
    return evs
  }
  if (sp.target === 'self') {
    castTurnEnd(state, evs, sp)
    return evs
  }
  const sDmg = sp.dmg ? scaleDie(sp.dmg.d, overLv(state)) : null // свыше 5-го — +1 кубик урона за уровень
  // Бонус живёт только в рамках текущего заклинания, даже при промахе.
  let overchannel = 0
  if (spend > 0) {
    const oc = rollDice(state, spend + 'd6')
    overchannel = oc.total
    evs.push({ t: 'overchannel', amt: oc.total, pts: spend })
    lg(
      state,
      state.name +
        ': Перегрузка — −' +
        spend +
        ' очк. колдовства: ' +
        dieStr(spend + 'd6', oc.parts) +
        ' = ' +
        oc.total +
        ' силового урона заклинанию.',
      'sys',
    )
  }
  for (const e of targets) {
    if (!e.alive) continue
    if (sp.attack && sp.dmg) {
      let bonus = spellAtkBonus(state)
      const parts = []
      if (state.fx.bless > 0) {
        const b = ri(state, 1, 4)
        bonus += b
        parts.push('благословение +' + b)
      }
      const adv = !!(state.fx.advNext || state.fx.hidden || e.advOn > 0)
      const r1 = ri(state, 1, 20),
        r2 = ri(state, 1, 20)
      const roll = adv ? Math.max(r1, r2) : r1
      const diceTxt = adv ? roll + '/' + (roll === r1 ? r2 : r1) + ' (преимущество)' : String(r1)
      const total = roll + bonus
      state.fx.advNext = false
      state.fx.hidden = false
      const crit = roll === 20,
        miss = roll === 1
      const hit = !miss && (crit || total >= e.ac)
      // sid/first — для анимаций в ui.js (fx.js): стиль заклинания и «первая ли цель
      // по всем» для AoE-взрыва. Поля аддитивные, бросков не добавляют — RNG-потоки целы
      evs.push({
        t: 'atk',
        who: 'hero',
        spell: sp.name,
        sid: spellId,
        first: e === targets[0],
        target: e.uid,
        roll,
        dice: adv ? [r1, r2, ...(roll !== r1 && roll !== r2 ? [roll] : [])] : [roll],
        bonus,
        parts,
        total,
        ac: e.ac,
        res: miss ? 'miss' : crit ? 'crit' : hit ? 'hit' : 'miss',
      })
      if (!hit) {
        lg(
          state,
          state.name +
            ': ' +
            sp.name +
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
            ' — мимо.',
          'miss',
        )
        continue
      }
      let dmg = rollDice(state, sDmg!)
      if (crit) {
        const x2 = rollDice(state, sDmg!)
        dmg.parts = dmg.parts.concat(x2.parts)
      }
      let total2 = dmg.parts.reduce((a, b) => a + b, 0) + castMod
      const segs = [dieStr(sDmg!, dmg.parts) + (crit ? ' (крит ×2)' : '')]
      if (castMod) segs.push(modStr(castMod, ABIL_SHORT[effAb]))
      if (overchannel) {
        total2 += overchannel
        segs.push(modStr(overchannel, 'перегрузка'))
      }
      lg(
        state,
        state.name +
          ': ' +
          sp.name +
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
          ' — ' +
          (crit ? 'критическое попадание!' : 'попадание!') +
          ' Урон: ' +
          segs.join(' ') +
          ' = ' +
          total2 +
          ' ' +
          (DMG_RU[sp.dmg.t] || sp.dmg.t),
        crit ? 'crit' : 'dmg',
      )
      state.dmgDealt += total2
      applyDamageToEnemy(state, e, total2, sp.dmg.t, evs, { crit, fromWeapon: false })
    } else if (sp.save) {
      const dc = spellDC(state)
      const ok = enemySaveRoll(state, e, sp.save.ab, dc, evs)
      let dmg = 0
      if (sp.dmg) {
        const r = rollDice(state, sDmg!)
        const base = r.total + castMod
        dmg = ok && sp.save.half ? Math.floor(base / 2) : base
        let calc =
          dieStr(sDmg!, r.parts) +
          (castMod ? ' ' + modStr(castMod, ABIL_SHORT[effAb]) : '') +
          ' = ' +
          base +
          (ok && sp.save.half ? ' → половина: ' + dmg : '')
        if (overchannel) {
          dmg += overchannel
          calc += ' + ' + overchannel + ' (перегрузка) = ' + dmg
        }
        evs.push({
          t: 'spellDmg',
          uid: e.uid,
          amt: dmg,
          dtype: sp.dmg.t,
          saved: ok,
          sid: spellId,
          first: e === targets[0],
        })
        lg(
          state,
          state.name +
            ': ' +
            sp.name +
            ' → ' +
            e.name +
            ': спасбросок ' +
            (ok ? 'удачный (половина)' : 'провален') +
            ' — ' +
            calc +
            ' ' +
            (DMG_RU[sp.dmg.t] || sp.dmg.t),
          ok ? 'info' : 'dmg',
        )
        if (dmg > 0) {
          state.dmgDealt += dmg
          applyDamageToEnemy(state, e, dmg, sp.dmg.t, evs, { saved: ok })
        }
      } else {
        lg(
          state,
          state.name +
            ': ' +
            sp.name +
            ' → ' +
            e.name +
            ': спасбросок ' +
            (ok ? 'удачный' : 'провален') +
            '.',
          ok ? 'info' : 'sys',
        )
      }
    }
    // эффекты по цели
    if (sp.eff && e.alive) {
      if (sp.eff.enemyDisadvNext && !e.disadNext) {
        e.disadNext = 1
        lg(state, e.name + ': следующая атака — с помехой.', 'info')
        evs.push({ t: 'fxnote', target: e.uid, text: 'Помеха' })
      }
      if (sp.eff.enemyAdv) {
        e.advOn = sp.eff.enemyAdv
        lg(
          state,
          e.name + ' озарён: атаки по нему с преимуществом (' + sp.eff.enemyAdv + ' раундов).',
          'info',
        )
        evs.push({ t: 'fxnote', target: e.uid, text: 'Озарён' })
      }
    }
  }
  if (state.phase === 'combat' && aliveEnemies(state).length) {
    if (quick && !second) {
      lg(state, state.name + ': Ускоренное заклинание сотворено — действие ещё доступно!', 'sys')
      evs.push({ t: 'extraTurn' })
    } else {
      castTurnEnd(state, evs, sp)
    }
  }
  return evs
}

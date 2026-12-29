import type { GameEvent, GameState, Monster, Enemy } from './types'
import { DMG_RU, ABYSS_SPELLS, ENEMIES, ENEMY_ADAPT_K } from './data'
import { ri, rfloat, rollDice, dieStr, modStr } from './dice'
import { hasProp, heroAC, adaptACBase, featUnlocked, hasFeat, lg } from './character'
import { soloDmgFor, soloDmg, CLASS_ENEMY_IDS } from './dungeon'
import {
  currentTurn,
  aliveEnemies,
  advanceTurn,
  heroSaveRoll,
  applyHeroCC,
  CC_ONLY_SPECIALS,
  applyDamageToEnemy,
  applyDamageToHero,
  heroDies,
} from './combat'

// ─── ИИ врагов ───
export function enemyTurn(state: GameState): GameEvent[] {
  const evs: GameEvent[] = []
  if (state.phase !== 'combat') return evs
  const cur = currentTurn(state)
  if (!cur || cur.who === 'hero') return evs
  const e = state.enemies.find((x) => x.uid === cur.who)
  if (!e || !e.alive) {
    advanceTurn(state, evs)
    return evs
  }
  if (e.paralyzed && e.paralyzed > 0) {
    e.paralyzed -= 1
    lg(state, e.name + ' скован оковами Бездны — парализован, теряет ход!', 'sys')
    advanceTurn(state, evs)
    return evs
  }
  const base = ENEMIES[e.id]
  const sp = base.special || []
  evs.push({ t: 'enemyAct', uid: e.uid, name: e.name })

  let acted = false
  if (e.caster && e.spell) {
    const s = e.spell
    acted = true
    lg(state, e.name + ' плетёт заклинание Бездны — «' + s.name + '»!', 'bad')
    evs.push({ t: 'fxnote', target: e.uid, text: s.name })
    const ok = heroSaveRoll(state, s.save!, s.dc!, evs, s.name!, hasFeat(state, 'mage_slayer'))
    const r = rollDice(state, s.dice)
    const base = ok ? Math.floor(r.total / 2) : r.total
    const dmg = Math.max(1, base)
    // v=20261214j (правда лога): в ветке успеха число выводилось ДВАЖДЫ («половина при спасе: 55» при реальных 5)
    lg(
      state,
      s.name +
        ': ' +
        dieStr(s.dice, r.parts) +
        ' = ' +
        r.total +
        (ok ? ' → половина при спасе: ' : ' → ') +
        dmg +
        ' ' +
        (DMG_RU[s.t!] || s.t) +
        ' урона.',
      ok ? 'dmg' : 'crit',
    )
    evs.push({ t: 'spellDmg', uid: 'hero', amt: dmg, dtype: s.t, saved: ok, sid: 'abyss', from: e.uid })
    applyDamageToHero(state, dmg, s.t!, evs, { note: s.name, saved: ok })
    const sp2src =
      state.floor >= 6 && state.floor <= 13 && !e.boss && state.phase === 'combat'
        ? ABYSS_SPELLS[ri(state, 0, ABYSS_SPELLS.length - 1)]
        : null
    // v3.1: DC/dice — те же формулы, что в spawnEnemy (записи ABYSS_SPELLS содержат только
    // name/t/save — прямая ссылка роняла rollDice(null); в полосе f>=6 ветка f<=1/f===2 мертва):
    const sp2 = sp2src
      ? {
          name: sp2src.name,
          t: sp2src.t,
          save: sp2src.save,
          dc: Math.min(19, 11 + Math.floor(state.floor / 5)),
          dice: Math.min(20, 2 + 2 * Math.floor(state.floor / 3)) + 'd6',
        }
      : null
    if (sp2) {
      lg(state, e.name + ' сплетает ВТОРОЕ заклинание Бездны — «' + sp2.name + '»!', 'bad')
      evs.push({ t: 'fxnote', target: e.uid, text: sp2.name })
      const ok2 = heroSaveRoll(state, sp2.save, sp2.dc, evs, sp2.name, hasFeat(state, 'mage_slayer'))
      const r2 = rollDice(state, sp2.dice)
      const dmg2 = Math.max(1, ok2 ? Math.floor(r2.total / 2) : r2.total)
      lg(
        state,
        sp2.name +
          ': ' +
          dieStr(sp2.dice, r2.parts) +
          ' = ' +
          r2.total +
          (ok2 ? ' → половина при спасе: ' : ' → ') +
          dmg2 +
          ' ' +
          (DMG_RU[sp2.t] || sp2.t) +
          ' урона.',
        ok2 ? 'dmg' : 'crit',
      )
      evs.push({ t: 'spellDmg', uid: 'hero', amt: dmg2, dtype: sp2.t, saved: ok2, sid: 'abyss', from: e.uid })
      applyDamageToHero(state, dmg2, sp2.t, evs, { note: sp2.name, saved: ok2 })
    }
  }
  for (const s of sp) {
    if (acted) break // кастер уже потратил ход (v-k) — карточные спецприёмы не срабатывают
    // обездвиживание уже сработало в этом бою (ccLock) — CC-спецы бессмысленны, пропускаем
    if (CC_ONLY_SPECIALS[s.type] && state.fx.ccLock) continue
    if (s.type === 'song' && !e.songUsed && rfloat(state) < 0.6) {
      e.songUsed = true
      acted = true
      lg(state, e.name + ' поёт завораживающую песню!', 'bad')
      evs.push({ t: 'fxnote', target: e.uid, text: s.name })
      const ok = heroSaveRoll(state, s.save!, s.dc!, evs, s.name!, hasFeat(state, 'mage_slayer'))
      if (!ok && applyHeroCC(state, 'charm', evs)) {
        lg(state, state.name + ' очарован(а) песней и пропускает следующий ход!', 'bad')
        evs.push({ t: 'status', target: 'hero', name: 'Очарован' })
      }
      break
    }
    if (s.type === 'gaze' && e.gazeCd <= 0) {
      e.gazeCd = s.cd!
      acted = true
      lg(state, e.name + ' устремляет каменный взгляд прямо на вас!', 'bad')
      evs.push({ t: 'fxnote', target: e.uid, text: s.name })
      const ok = heroSaveRoll(state, s.save!, s.dc!, evs, s.name!, hasFeat(state, 'mage_slayer'))
      if (!ok) {
        if (applyHeroCC(state, 'paralysis', evs)) {
          lg(state, 'Взгляд сковывает вас — вы замираете на ход!', 'bad')
          evs.push({ t: 'status', target: 'hero', name: 'Скован взглядом' })
        }
      } else {
        lg(state, 'Взгляд скользит — камень вас не берёт.', 'info')
      }
      break
    }
    if (s.type === 'cry' && e.breathCd <= 0) {
      // Ошеломляющий крик (врок, забестиарий 2026-12-13): перезарядка 5–6 через общий
      // счётчик breathCd; спасбросок ТЕЛ или скован (гейт applyHeroCC — раз за бой)
      acted = true
      const rc = s.recharge || [5, 6]
      e.breathCd = ri(state, rc[0], rc[1])
      lg(state, e.name + ' издаёт ошеломляющий крик!', 'bad')
      evs.push({ t: 'fxnote', target: e.uid, text: s.name })
      const ok = heroSaveRoll(state, s.save!, s.dc!, evs, s.name!, hasFeat(state, 'mage_slayer'))
      if (!ok && applyHeroCC(state, 'paralysis', evs)) {
        lg(state, 'Крик сковывает вас — вы замираете на ход!', 'bad')
        evs.push({ t: 'status', target: 'hero', name: 'Ошеломляющий крик' })
      } else if (ok) {
        lg(state, 'Вы зажали уши — крик прошёл мимо.', 'info')
      }
      break
    }
    if (s.type === 'dirtytrick' && e.breathCd <= 0) {
      // «Гадкий трюк» Эрика Пенисова: перезарядка через общий счётчик breathCd
      // (у Эрика единственный special — счётчик не конфликтует)
      acted = true
      const rc = s.recharge || [5, 6]
      e.breathCd = ri(state, rc[0], rc[1])
      lg(state, e.name + ' сыплет костяную пыль из рукава — «Гадкий трюк»!', 'bad')
      evs.push({ t: 'fxnote', target: e.uid, text: s.name })
      const ok = heroSaveRoll(state, s.save!, s.dc!, evs, s.name!, hasFeat(state, 'mage_slayer'))
      if (!ok && applyHeroCC(state, 'paralysis', evs)) {
        lg(state, 'Гадкий трюк сковывает вас — вы замираете на ход!', 'bad')
        evs.push({ t: 'status', target: 'hero', name: 'Гадкий трюк' })
      } else if (ok) {
        lg(state, 'Вы отвернулись в сторону — пыль прошла мимо глаз.', 'info')
      }
      break
    }
    if (s.type === 'breath' && e.breathCd <= 0) {
      acted = true
      const rc = s.recharge || [5, 6]
      e.breathCd = ri(state, rc[0], rc[1])
      lg(state, e.name + ' раскрывает пасть — ' + s.name + '!', 'bad')
      evs.push({ t: 'fxnote', target: e.uid, text: s.name })
      const ok = heroSaveRoll(state, s.save!, s.dc!, evs, s.name!, hasFeat(state, 'mage_slayer'))
      const r = rollDice(state, s.dmg!)
      const dmg = soloDmg(ok ? Math.floor(r.total / 2) : r.total, state, e.boss)
      lg(
        state,
        s.name +
          ': ' +
          dieStr(s.dmg!, r.parts) +
          ' = ' +
          r.total +
          (ok ? ' → половина: ' + Math.floor(r.total / 2) : '') +
          ', сольно ×' +
          soloDmgFor(state, e.boss) +
          ' → ' +
          dmg +
          ' ' +
          (DMG_RU[s.t!] || s.t) +
          ' урона.',
        ok ? 'dmg' : 'crit',
      )
      evs.push({ t: 'spellDmg', uid: 'hero', amt: dmg, dtype: s.t, saved: ok })
      applyDamageToHero(state, dmg, s.t!, evs, { note: s.name, saved: ok })
      // Высасывание жизни (Рыцарь смерти, забестиарий 2026-12-13): враг лечится
      // на половину нанесённого урона (healSelf в карточке особого)
      if (s.healSelf && e.alive && e.hp < e.maxHp) {
        const heal = Math.max(1, Math.floor(dmg / 2))
        const before = e.hp
        e.hp = Math.min(e.maxHp, e.hp + heal)
        evs.push({ t: 'heal', before, target: e.uid, amt: heal, hp: e.hp, note: 'высасывание жизни' }) // v=20261216a: hp для бара
        lg(state, e.name + ' втягивает вашу боль: +' + heal + ' хитов.', 'info')
      }
      break
    }
  }
  if (!acted) {
    const atkList = base.attacks
    const atk = atkList[ri(state, 0, atkList.length - 1)]
    const count = atk.count || 1
    for (let i = 0; i < count; i++) {
      if (state.phase !== 'combat') break
      enemyAttackOnce(state, e, atk, evs)
    }
    if (
      state.phase === 'combat' &&
      state.floor >= 6 &&
      state.floor <= 13 &&
      !e.boss &&
      !e.mini &&
      e.id !== 'eric_pinsow' &&
      !CLASS_ENEMY_IDS[e.id]
    )
      enemyAttackOnce(state, e, atk, evs)
  }
  if (state.phase === 'combat') advanceTurn(state, evs)
  return evs
}

export function enemyAttackOnce(
  state: GameState,
  e: Enemy,
  atk: Monster['attacks'][number],
  evs: GameEvent[],
) {
  const base = ENEMIES[e.id]
  let bonus = atk.bonus + (e.curse ? e.curse.atk : 0) + (e.atkAdd || 0) // Кровавое проклятие +2; этажное усиление (аудит 2026-12-13)
  bonus += Math.max(0, (state.adaptAC != null ? state.adaptAC : adaptACBase(state)) - ENEMY_ADAPT_K - bonus)
  // условия атаки
  let adv = false,
    dis = false
  if (base.pack && aliveEnemies(state).some((x) => x.alive && x.uid !== e.uid)) adv = true
  if (state.fx.invis > 0) dis = true
  if (state.fx.reactor === 'disengage') dis = true
  if (e.disadNext > 0) dis = true
  const r1 = ri(state, 1, 20),
    r2 = ri(state, 1, 20)
  let roll = r1
  // v=20261214j (правда лога): при adv/dis в лог — оба d20 с пометкой; при обычном вражеском
  // ударе второй кубик механически не используется — в лог один (поток ri() не тронут)
  let diceTxt = String(r1)
  if (adv && !dis) {
    roll = Math.max(r1, r2)
    diceTxt = roll + '/' + (roll === r1 ? r2 : r1) + ' (преимущество)'
  } else if (dis && !adv) {
    roll = Math.min(r1, r2)
    diceTxt = roll + '/' + (roll === r1 ? r2 : r1) + ' (помеха)'
  }
  // Везучий полурослик (Эрик Пенисов): натуральную 1 перебрасывает — раз за бой,
  // когда нет преимущества/помехи (иначе минимальный бросок всё равно остался бы)
  if (base.lucky && roll === 1 && !adv && !dis && !e.luckyUsed) {
    e.luckyUsed = true
    roll = ri(state, 1, 20)
    diceTxt = '1 → ' + roll
    lg(state, e.name + ': Везучий полурослик — удача перебрасывает промах! d20=1 → ' + roll + '.', 'info')
  }
  // Колкое слово барда (автореакция, раз в раунд): −1d4 к броску атаки
  let cw = 0
  if (state.cls === 'bard' && featUnlocked(state, 'cuttingwords') && !state.fx.cwUsed && roll > 1) {
    cw = ri(state, 1, 4)
    state.fx.cwUsed = true
    evs.push({ t: 'react', name: 'Колкое слово', amt: -cw })
    lg(
      state,
      'Колкое слово: ' + state.name + ' бросает язвительный комментарий — −' + cw + ' к броску атаки!',
      'sys',
    )
  }
  const totalAdj = roll + bonus - cw
  const ac = heroAC(state)
  const crit = roll === 20,
    missNat = roll === 1
  let hit = !missNat && (crit || totalAdj >= ac)
  // Отражения (шанс 1/3)
  if (hit && state.fx.images > 0 && ri(state, 1, 3) === 1) {
    state.fx.images -= 1
    hit = false
    evs.push({ t: 'react', name: 'Отражение' })
    lg(state, 'Удар проходит сквозь иллюзорного двойника (осталось: ' + state.fx.images + ').', 'sys')
  }
  evs.push({
    t: 'eatk',
    uid: e.uid,
    name: e.name,
    attack: atk.name,
    roll,
    dice: adv !== dis ? [r1, r2] : [roll],
    cw,
    bonus,
    total: totalAdj,
    ac,
    deflected: crit && !hit,
    res: missNat ? 'miss' : crit ? 'crit' : hit ? 'hit' : 'miss',
    ranged: !!atk.ranged,
  })
  if (!hit) {
    lg(
      state,
      e.name +
        ' (' +
        atk.name +
        '): d20=' +
        diceTxt +
        (cw ? ' −' + cw + ' (колкое слово)' : '') +
        ' + ' +
        bonus +
        ' = ' +
        totalAdj +
        ' vs КД ' +
        ac +
        (missNat ? ' — натуральная единица!' : ' — мимо!'),
      'miss',
    )
    return
  }
  // урон врага: кубики (крит удваивает кубики) + модификатор из карточки (применяется один раз,
  // как в 5e) + усиление этажа; в хронике — полный расчёт с сольной поправкой
  let dmg = rollDice(state, atk.dmg)
  const diceVals = dmg.parts.slice()
  const statAdd = dmg.total - diceVals.reduce((a, b) => a + b, 0)
  let diceSum = diceVals.reduce((a, b) => a + b, 0)
  let amt = diceSum + statAdd + e.dmgAdd + (e.curse ? e.curse.dmg : 0)
  if (crit) {
    const x2 = rollDice(state, atk.dmg)
    for (const v of x2.parts) diceVals.push(v)
    diceSum = diceVals.reduce((a, b) => a + b, 0)
    amt = diceSum + statAdd + e.dmgAdd + (e.curse ? e.curse.dmg : 0)
  }
  const segs = [dieStr(atk.dmg, diceVals) + (crit ? ' (крит ×2)' : '')]
  if (statAdd) segs.push(modStr(statAdd, 'модификатор'))
  if (e.dmgAdd) segs.push(modStr(e.dmgAdd, 'усиление этажа'))
  if (e.curse) segs.push(modStr(e.curse.dmg, 'кровавое проклятие'))
  const preSolo = amt
  amt = soloDmg(amt, state, e.boss)
  lg(
    state,
    e.name +
      ' (' +
      atk.name +
      '): d20=' +
      diceTxt +
      (cw ? ' −' + cw + ' (колкое слово)' : '') +
      ' + ' +
      bonus +
      ' = ' +
      totalAdj +
      ' vs КД ' +
      ac +
      ' — ' +
      (crit ? 'критическое попадание!' : 'попадание!') +
      ' → ' +
      state.name +
      ': ' +
      segs.join(' ') +
      ' = ' +
      preSolo +
      ', сольно ×' +
      soloDmgFor(state, e.boss) +
      ' → ' +
      amt +
      ' ' +
      (DMG_RU[atk.t] || atk.t) +
      ' урона.',
    crit ? 'crit' : 'dmg',
  )
  applyDamageToHero(state, amt, atk.t, evs, { crit, attack: true })
  // доп. кубики при попадании (atk.extra — «Засада» Эрика Пенисова): отдельные кости,
  // сольная поправка, крит их не удваивает (игровое упрощение)
  if (state.phase === 'combat' && atk.extra) {
    const ex = rollDice(state, atk.extra.d)
    const xt = soloDmg(ex.total, state, e.boss)
    lg(
      state,
      (atk.extra.note || 'Засада') +
        ': ' +
        dieStr(atk.extra.d, ex.parts) +
        ' = ' +
        ex.total +
        ', сольно ×' +
        soloDmgFor(state, e.boss) +
        ' → ещё ' +
        xt +
        ' ' +
        (DMG_RU[atk.extra.t] || atk.extra.t) +
        ' урона!',
      'bad',
    )
    evs.push({ t: 'dmg', preview: true, target: 'hero', amt: xt, dtype: atk.extra.t })
    applyDamageToHero(state, xt, atk.extra.t, evs, { attack: true })
  }
  // эффекты при попадании
  if (state.phase === 'combat' && atk.onHit) {
    const oh = atk.onHit
    if (oh.save) {
      const ok = heroSaveRoll(state, oh.save.ab, oh.save.dc, evs, atk.name, hasFeat(state, 'mage_slayer'))
      if (!ok) {
        if (oh.extra) {
          const pr = rollDice(state, oh.extra.d)
          const xt = soloDmg(pr.total, state, e.boss)
          lg(
            state,
            'Яд жалит: ' +
              dieStr(oh.extra.d, pr.parts) +
              ' = ' +
              pr.total +
              ', сольно ×' +
              soloDmgFor(state, e.boss) +
              ' → ещё ' +
              xt +
              ' урона ядом!',
            'bad',
          )
          evs.push({ t: 'dmg', before: state.hp, target: 'hero', amt: xt, dtype: oh.extra.t })
          state.hp -= xt
          state.curseDmg = (state.curseDmg || 0) + xt // яд тоже боль (Кровавое проклятие)
          if (state.hp <= 0) {
            heroDies(state, evs, 'от яда')
            return
          }
        }
        if (oh.effect === 'paralysis') {
          if (applyHeroCC(state, 'paralysis', evs)) {
            lg(state, state.name + ' парализован(а) на ход!', 'bad')
            evs.push({ t: 'status', target: 'hero', name: 'Паралич' })
          }
        }
        if (oh.effect === 'poisoned') {
          state.fx.poison = oh.dur || 2
          lg(state, state.name + ' отравлен(а): −2 к атакам на ' + (oh.dur || 2) + ' ходов.', 'bad')
          evs.push({ t: 'status', target: 'hero', name: 'Яд' })
        }
        if (oh.effect === 'curse') {
          state.fx.curse = oh.dur || 10
          lg(state, (oh.cname || 'Проклятие гнили') + ': −2 к атакам и спасброскам на 1 минуту!', 'bad')
          evs.push({ t: 'status', target: 'hero', name: 'Проклятие' })
        }
      }
    }
  }
  if (state.phase === 'combat' && !atk.ranged && hasProp(state, 'spikes')) {
    const sk = rollDice(state, '1d4')
    lg(state, 'Шипы: ' + e.name + ' утыкается в броню — ' + sk.total + ' урона огнём!', 'sys')
    applyDamageToEnemy(state, e, sk.total, 'fire', evs, {})
  }
  // «Огненный щит» (v-g, заклинание барда): враг, ПОПАВШИЙ по герою в ближнем бою,
  // получает 2d6 огнём (дальнобойные атаки реталь не получают; блок достижим только
  // при попадании — промах уходит в return выше)
  if (state.phase === 'combat' && !atk.ranged && e.alive && state.fx.fireShield > 0) {
    const fs = rollDice(state, '2d6')
    lg(state, 'Огненный щит: пламя опаливает ' + e.name + ' — ' + fs.total + ' урона огнём!', 'sys')
    applyDamageToEnemy(state, e, fs.total, 'fire', evs, {})
  }
}

import type { FuryMove } from '../content/fury'
import type { GameEvent, GameState, Monster, Enemy } from './types'
import { DMG_RU, ENEMIES, ENEMY_ADAPT_K } from './data'
import { ri, rollDice, dieStr, modStr } from './dice'
import { hasProp, heroAC, adaptACBase, featUnlocked, hasFeat, lg } from './character'
import { soloDmgFor, soloDmg } from './dungeon'
import { aliveEnemies } from './combat'
import { heroSaveRoll, applyHeroCC } from './savingThrows'
import { applyDamageToEnemy, applyDamageToHero } from './damage'

export function enemyAttackOnce(
  state: GameState,
  e: Enemy,
  atk: Monster['attacks'][number],
  evs: GameEvent[],
  fury?: FuryMove,
) {
  if (fury) atk = { ...atk, name: fury.name, t: fury.type }
  const base = ENEMIES[e.id]
  let bonus = atk.bonus + (e.curse ? e.curse.atk : 0) + (e.atkAdd || 0) // Кровавое проклятие +2; этажное усиление (аудит 2026-12-13)
  bonus += Math.max(0, (state.adaptAC != null ? state.adaptAC : adaptACBase(state)) - ENEMY_ADAPT_K - bonus)
  // условия атаки
  let adv = false,
    dis = false
  if (base.pack && aliveEnemies(state).some((x) => x.alive && x.uid !== e.uid)) adv = true
  if (state.fx.invis > 0) dis = true
  // Разовая помеха расходуется на попытку атаки, даже если удар промахнулся.
  if (state.fx.reactor === 'disengage') {
    dis = true
    state.fx.reactor = null
  }
  if (e.disadNext > 0) {
    dis = true
    e.disadNext -= 1
  }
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
    ...(fury && { furyIndex: fury.index }),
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
  if (fury) {
    amt += fury.damage
    segs.push(modStr(fury.damage, 'ярость'))
  }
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
          applyDamageToHero(state, xt, oh.extra.t, evs, { note: 'от яда' })
          if (state.phase !== 'combat') return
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

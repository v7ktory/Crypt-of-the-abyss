import type { Enemy, GameEvent, GameState, Monster } from './types'
import { DMG_RU, ENEMIES } from './data'
import { ri, rfloat, rollDice, dieStr } from './dice'
import { hasFeat, lg } from './character'
import { soloDmgFor, soloDmg, isClassEnemy, rollAbyssSpell } from './dungeon'
import { currentTurn, advanceTurn } from './combat'
import { heroSaveRoll, applyHeroCC, CC_ONLY_SPECIALS } from './savingThrows'
import { applyDamageToHero } from './damage'
import { furyMove } from './fury'
import { enemyAttackOnce } from './enemyAttack'

function saveAgainst(
  state: GameState,
  e: Enemy,
  evs: GameEvent[],
  s: NonNullable<Monster['special']>[number] | NonNullable<Enemy['spell']>,
) {
  const name = s.name ?? 'Особая атака'
  evs.push({ t: 'fxnote', target: e.uid, text: name })
  return heroSaveRoll(state, s.save!, s.dc!, evs, name, hasFeat(state, 'mage_slayer'))
}

function castAbyssSpell(state: GameState, e: Enemy, evs: GameEvent[], s: NonNullable<Enemy['spell']>) {
  const ok = saveAgainst(state, e, evs, s)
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
      (DMG_RU[s.t] || s.t) +
      ' урона.',
    ok ? 'dmg' : 'crit',
  )
  evs.push({ t: 'spellDmg', uid: 'hero', amt: dmg, dtype: s.t, saved: ok, sid: 'abyss', from: e.uid })
  applyDamageToHero(state, dmg, s.t, evs, { note: s.name, saved: ok })
}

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

  // Обездвиживание не расходует готовый приём. После него два действия
  // идут по обычным правилам (включая дыхание, магию и перезарядку).
  const move = e.furyCd === 0 ? furyMove(state, e) : undefined
  if (move) e.furyCd = 2
  else if (e.furyCd) e.furyCd--
  let acted = false
  if (!move && e.caster && e.spell) {
    acted = true
    lg(state, e.name + ' плетёт заклинание Бездны — «' + e.spell.name + '»!', 'bad')
    castAbyssSpell(state, e, evs, e.spell)
    // Выбор второй атаки расходует бросок только если бой продолжается.
    if (state.floor >= 6 && state.floor <= 13 && !e.boss && state.phase === 'combat') {
      const second = rollAbyssSpell(state)
      lg(state, e.name + ' сплетает ВТОРОЕ заклинание Бездны — «' + second.name + '»!', 'bad')
      castAbyssSpell(state, e, evs, second)
    }
  }
  for (const s of sp) {
    if (acted || move) break // кастер уже потратил ход (v-k) — карточные спецприёмы не срабатывают
    // обездвиживание уже сработало в этом бою (ccLock) — CC-спецы бессмысленны, пропускаем
    if (CC_ONLY_SPECIALS[s.type] && state.fx.ccLock) continue
    if (s.type === 'song' && !e.songUsed && rfloat(state) < 0.6) {
      e.songUsed = true
      acted = true
      lg(state, e.name + ' поёт завораживающую песню!', 'bad')
      const ok = saveAgainst(state, e, evs, s)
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
      const ok = saveAgainst(state, e, evs, s)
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
      const ok = saveAgainst(state, e, evs, s)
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
      const ok = saveAgainst(state, e, evs, s)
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
      const name = s.name ?? 'Дыхание'
      lg(state, e.name + ' раскрывает пасть — ' + name + '!', 'bad')
      const ok = saveAgainst(state, e, evs, s)
      const r = rollDice(state, s.dmg!)
      const dmg = soloDmg(ok ? Math.floor(r.total / 2) : r.total, state, e.boss)
      lg(
        state,
        name +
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
      applyDamageToHero(state, dmg, s.t!, evs, { note: name, saved: ok })
      // Высасывание жизни (Рыцарь смерти, забестиарий 2026-12-13): враг лечится
      // на половину нанесённого урона (healSelf в карточке особого)
      if (state.phase === 'combat' && s.healSelf && e.alive && e.hp < e.maxHp) {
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
    const atk = atkList[move?.index ?? ri(state, 0, atkList.length - 1)]
    const count = atk.count || 1
    for (let i = 0; i < count; i++) {
      if (state.phase !== 'combat' || !e.alive) break
      enemyAttackOnce(state, e, atk, evs, i === 0 ? move : undefined)
    }
    if (
      state.phase === 'combat' &&
      e.alive &&
      state.floor >= 6 &&
      state.floor <= 13 &&
      !e.boss &&
      !e.mini &&
      e.id !== 'eric_pinsow' &&
      !isClassEnemy(e.id)
    )
      enemyAttackOnce(state, e, atk, evs)
  }
  if (state.phase === 'combat') advanceTurn(state, evs)
  return evs
}

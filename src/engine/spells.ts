import { SPELLS } from '../content/spells'
import type { Enemy, GameEvent, GameState, Options, Spell } from './types'
import { ABIL_SHORT } from './data'
import { rollDice, dieStr, modStr } from './dice'
import {
  availableSlot,
  castAbOf,
  healHero,
  heroMod,
  knownSpells,
  lg,
  maxSlotCircle,
  healingDice,
} from './character'
import { aliveEnemies } from './combat'
import { setConcentration } from './effects'
import { afterHeroAction, fleeSuccess, guardHeroTurn, pickTarget, retreatError } from './heroTurn'
import { applyOffensiveSpell } from './spellDamage'

type Source = 'book' | 'scroll'
type CastPlan = ReturnType<typeof spellCost> & {
  spellId: string
  sp: Spell
  targets: Enemy[]
  fromScroll: boolean
  second: boolean
  spend: number
}

// Интерфейс и движок выбирают одну и ту же ячейку с учётом старших кругов.
export function spellCost(state: GameState, sp: Spell, source: Source = 'book') {
  const quick = source === 'book' && state.fx.quickenReady && sp.lvl === 1
  const bonus = sp.act === 'bonus' || quick
  const slot = source === 'book' && sp.lvl > 0 ? availableSlot(state, sp.lvl) : null
  return { quick, bonus, slot }
}

// Одно очко зарезервировано до отказа от второго заклинания или его оплаты.
export function overchannelLimit(state: GameState) {
  return Math.max(0, state.sorcPts - Number(state.cast2Offered))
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
  return resolveSpell(state, spellId, opts || {}, 'book')
}

// Внутренняя точка входа для проверенного свитка и команды castSpell.
// Источник передаётся обработчиком, а не произвольным полем команды.
export function resolveSpell(state: GameState, spellId: string, opts: Options, source: Source): GameEvent[] {
  const evs: GameEvent[] = []
  if (state.phase === 'dead') return [{ t: 'err', msg: 'Герой погиб.' }]
  if ((source === 'book' || state.phase === 'combat') && !guardHeroTurn(state, evs)) return evs

  const plan = prepareCast(state, spellId, opts, source)
  if (typeof plan === 'string') return [{ t: 'err', msg: plan }]
  paySpellCost(state, evs, plan)
  applySpell(state, evs, plan)
  castTurnEnd(state, evs, plan)
  return evs
}

// Возвращает готовый план или причину отказа. Здесь нет бросков и изменений похода.
function prepareCast(state: GameState, spellId: string, opts: Options, source: Source): CastPlan | string {
  const fromScroll = source === 'scroll'
  const sp = SPELLS[spellId]
  if (!Object.hasOwn(SPELLS, spellId)) return 'Нет такого заклинания.'
  if (sp.lvl === 0 && state.cast2Offered)
    return 'Заговор — не заклинание: вторым сотворите заклинание круга 1+ за очко колдовства или завершите ход — отказ не тратит очко.'
  if (!fromScroll && !knownSpells(state).includes(spellId)) return 'Это заклинание не известно вашему классу.'
  const { quick, bonus, slot } = spellCost(state, sp, source)
  if (bonus && state.bonusUsed) return 'Бонусное действие уже использовано.'
  if (sp.eff?.mistyFlee) {
    const error = retreatError(state, true)
    if (error) return error
  }
  const target = sp.target === 'enemy' ? pickTarget(state, opts.target) : null
  const targets = sp.target === 'allEnemies' ? aliveEnemies(state) : target ? [target] : []
  if (sp.target !== 'self' && !targets.length) return 'Нет цели.'

  const second = state.cast2Offered
  if (second && (state.cls !== 'sorcerer' || state.cast2Spent || !state.cast2On || state.sorcPts < 1))
    return 'Второе заклинание недоступно.'
  const spend = opts.overchannel ?? 0
  if (
    !Number.isSafeInteger(spend) ||
    spend < 0 ||
    spend > overchannelLimit(state) ||
    (spend > 0 && (state.cls !== 'sorcerer' || !sp.dmg))
  )
    return 'Недопустимая стоимость перегрузки.'
  if (slot === -1) {
    const max = maxSlotCircle(state)
    const msg =
      sp.lvl > max
        ? 'Нужны ячейки ' + sp.lvl + '-го круга (сейчас доступны до ' + max + '-го).'
        : 'Ячейки ' + sp.lvl + '-го круга закончились.'
    return msg
  }

  return { sp, spellId, fromScroll, quick, bonus, slot, targets, second, spend }
}

function paySpellCost(state: GameState, evs: GameEvent[], plan: CastPlan) {
  const { quick, bonus, slot, second, spend } = plan
  // Все проверки завершены. Оплата предшествует урону, победе и побегу.
  if (quick) state.fx.quickenReady = false
  if (bonus) state.bonusUsed = true
  if (slot !== null) {
    state.slotsUsed[slot] += 1
    evs.push({ t: 'slot', used: slot + 1 })
  }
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
}

function applySpell(state: GameState, evs: GameEvent[], plan: CastPlan) {
  const { sp, spellId, fromScroll, targets, spend } = plan
  const [target] = targets
  // концентрация: новое концентрационное заклинание снимает старое
  if (sp.conc) {
    if (state.fx.concSpell && state.fx.concSpell !== spellId) {
      lg(state, state.name + ': концентрация (' + SPELLS[state.fx.concSpell].name + ') прервана.', 'info')
    }
    setConcentration(state.fx, spellId, sp.conc)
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
    return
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
    return
  }
  if (sp.eff?.enemyParalyze && target) {
    target.paralyzed = sp.eff.enemyParalyze
    lg(state, sp.name + ': ' + target.name + ' скован тенями — парализован, теряет следующий ход.', 'sys')
    evs.push({ t: 'fxnote', target: target.uid, text: 'Оковы', sid: spellId })
    return
  }
  // лечение себе (свыше 5-го уровня — +1 кубик лечения за уровень)
  if (sp.heal) {
    const { dice: baseExpr, ability } = healingDice(state, sp.heal)
    const h = rollDice(state, baseExpr)
    const ab = fromScroll ? castAbOf(state) : ability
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
    return
  }
  if (sp.target !== 'self') applyOffensiveSpell(state, spellId, sp, targets, spend, evs)
}

function castTurnEnd(state: GameState, evs: GameEvent[], plan: CastPlan) {
  const { sp, quick, bonus, second } = plan
  if (state.phase !== 'combat') return
  if (bonus && !second) {
    if (quick) {
      if (sp.target !== 'self')
        lg(state, state.name + ': Ускоренное заклинание сотворено — действие ещё доступно!', 'sys')
      evs.push({ t: 'extraTurn' })
    }
    return
  }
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

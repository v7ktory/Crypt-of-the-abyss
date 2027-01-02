import type { GameEvent, GameState, Options } from './types'
import { rollDice } from './dice'
import { featUnlocked, healHero, heroMod, lg, RECOVER_CFG, slotTable } from './character'
import { afterHeroAction, guardStandardAction } from './heroTurn'

// умения класса. opts: {amount} для возложения рук
export function useAbility(state: GameState, id: string, opts: Options = {}): GameEvent[] {
  opts = opts || {}
  const evs: GameEvent[] = []
  if (!guardStandardAction(state, evs)) return evs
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

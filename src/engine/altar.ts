import type { GameEvent, GameState, Bet } from './types'
import { WEAPONS, ARMORS, THREE_DOORS } from './data'
import { ri, rfloat } from './dice'
import { canWearArmor, lg, healHero } from './character'
import { removeItem, newItem, itemName, tierRoll, plusRoll, attachProps, rollLootItem } from './items'
import { floorData, classEnemySwap, spawnEnemy } from './dungeon'
import { beginCombat } from './combat'

export function slotBetGold(state: GameState) {
  return Math.floor((state.gold * THREE_DOORS.slotBetPct) / 100)
}
export function slotPrice(state: GameState) {
  const sec = state.section
  if (sec?.active && typeof sec.slotBet === 'number') return sec.slotBet
  return slotBetGold(state)
}
// И кнопки, и обе команды используют цену, зафиксированную при входе.
export function payableGoldBet(state: GameState) {
  const price = slotPrice(state)
  return price >= 1 && state.gold >= price ? price : undefined
}
export function slotOutcome(state: GameState) {
  const r = ri(state, 1, 100)
  if (r <= 34) return 'nothing' // 34% — пусто: ставка сгорает (v=20261215y)
  if (r <= 39) return 'refund' // 5%  — возврат ставки
  if (r <= 49) return 'double' // 10% — удвоение
  if (r <= 56) return 'rare' // 7%  — редкое снаряжение (v=20261215y)
  if (r <= 60) return 'unique' // 4%  — легендарное (3 свойства) (v=20261215y)
  if (r <= 70) return 'common' // 10% — обычное снаряжение (v=20261215y)
  if (r <= 80) return 'healFull' // 10% — полное исцеление (hp = max)
  if (r <= 85) return 'healHalf' // 5%  — +⌊макс.хитов/2⌋
  if (r <= 90) return 'hpLoss' // 5%  — −10% ТЕКУЩИХ хитов (минимум 1 хит)
  return 'combat' // 10% — враг из тени и бой
}
// Приз: оружие или снаряжение tier'а этажа с ПРИНУДИТЕЛЬНОЙ редкостью ('common' — без
// редкости, как обычный дроп: плюс-ролл + свойства для rare/unique — как в applyLootRarity)
export function slotPrize(state: GameState, rarity: string | null) {
  const tier = tierRoll(state, 0)
  let it
  if (ri(state, 0, 1) === 0) {
    let pool = Object.keys(WEAPONS).filter((k) => WEAPONS[k].tier <= tier)
    // гейт чародея (как в rollLootItem): с 16-го этажа — только посохи/жезлы
    if (state.cls === 'sorcerer' && state.floor >= 16) {
      const sp2 = pool.filter((k) => WEAPONS[k].spell)
      pool = sp2.length
        ? sp2
        : Object.keys(WEAPONS)
            .filter((k) => WEAPONS[k].spell)
            .slice(0, 1)
    }
    const id = pool.length ? pool[ri(state, 0, pool.length - 1)] : 'dagger'
    it = newItem(state, 'weapon', id, 0)
  } else {
    const gr = rfloat(state)
    if (gr < 0.5) {
      const pool = Object.keys(ARMORS).filter((k) => ARMORS[k].tier <= tier && canWearArmor(state, k))
      const id = pool.length ? pool[ri(state, 0, pool.length - 1)] : 'leather'
      it = newItem(state, 'armor', id, 0)
    } else if (gr < 0.7) it = newItem(state, 'shield', 'shield', 0)
    else if (gr < 0.9) it = newItem(state, 'cloak', 'cloak', 0)
    else it = newItem(state, 'ring', 'ringprot', 0)
  }
  it.rarity = rarity === 'common' ? null : rarity
  it.plus = plusRoll(state, it.rarity)
  if (it.rarity) attachProps(state, it)
  return it
}
export function guardSlotRoom(state: GameState, evs: GameEvent[]) {
  if (!state.section || !state.section.active || state.roomType !== 'slot') {
    evs.push({ t: 'err', msg: 'Здесь нет игрового автомата.' })
    return false
  }
  if (state.phase === 'combat') {
    evs.push({ t: 'err', msg: 'В бою до автомата не дойти.' })
    return false
  }
  return true
}
// Ставка золотом: ФИКСИРОВАННАЯ цена при входе в зал (slotPrice; v=20261215z). Золота не
// хватает (или цена < 1) — нужна ставка предметом (slotSpinItem)
export function slotSpinGold(state: GameState): GameEvent[] {
  const evs: GameEvent[] = []
  if (!guardSlotRoom(state, evs)) return evs
  const amt = payableGoldBet(state)
  if (amt === undefined) {
    evs.push({ t: 'err', msg: 'Золота на фиксированную ставку не хватает — ставь предметом.' })
    return evs
  }
  state.gold -= amt
  return slotResolve(state, evs, { kind: 'gold', amt })
}
export function slotSpinItem(state: GameState, slot: string): GameEvent[] {
  const evs: GameEvent[] = []
  if (!guardSlotRoom(state, evs)) return evs
  if (payableGoldBet(state) !== undefined) {
    evs.push({ t: 'err', msg: 'Золота хватает — автомат принимает золото.' })
    return evs
  }
  const uid = state.eq[slot]
  const it = uid ? state.inv.find((i) => i.uid === uid) : null
  if (!it) {
    evs.push({ t: 'err', msg: 'Нечем ставиться.' })
    return evs
  }
  return slotResolve(state, evs, { kind: 'item', slot, uid: it.uid, item: it })
}
// Разрешение исхода: списание ставки, бросок таблицы, приз/возврат. Событие 'reels' —
// для UI-анимации (кейс 'slot' в playAll занят очередями хода — поэтому 'reels')
export function slotResolve(state: GameState, evs: GameEvent[], bet: Bet) {
  const out = slotOutcome(state)
  const ev: GameEvent = { t: 'reels', outcome: out, amt: bet.amt || 0, betKind: bet.kind }
  if (bet.kind === 'item' && out !== 'refund' && out !== 'double') {
    removeItem(state, bet.item)
    ev.lost = bet.item
  }
  if (out === 'nothing') {
    if (bet.kind === 'item') {
      lg(state, 'Рычаг щёлкнул вхолостую — ' + itemName(bet.item) + ' остаётся у автомата.', 'bad')
    } else {
      lg(state, 'Барабаны застыли вразнобой. Ставка (' + bet.amt + ' зол.) сгорела.', 'bad')
    }
    evs.push(ev)
    return evs
  }
  if (out === 'refund' || out === 'double') {
    if (bet.kind === 'gold') {
      const back = out === 'double' ? bet.amt * 2 : bet.amt
      state.gold += back
      ev.back = back
      lg(
        state,
        out === 'double'
          ? 'Три в линию — автомат удваивает ставку! +' + back + ' зол.'
          : 'Автомат возвращает ставку: +' + back + ' зол.',
        'loot',
      )
    } else {
      // ставка вещью: денег для удвоения нет — предмет просто остаётся у героя
      lg(
        state,
        out === 'double'
          ? 'Три в линию — автомат оставляет предмет при тебе.'
          : 'Автомат возвращает предмет на место.',
        'loot',
      )
    }
    evs.push(ev)
    return evs
  }
  if (out === 'healFull' || out === 'healHalf' || out === 'hpLoss' || out === 'combat') {
    if (out === 'healFull' || out === 'healHalf') {
      const amt = out === 'healFull' ? state.maxHp : Math.floor(state.maxHp / 2)
      ev.healed = Math.min(state.maxHp, state.hp + amt) - state.hp
      evs.push(ev)
      healHero(state, amt, evs, 'Азартный зал')
    } else if (out === 'hpLoss') {
      const loss = Math.min(Math.max(1, Math.floor(state.hp * 0.1)), Math.max(0, state.hp - 1))
      state.hp -= loss
      ev.hurt = loss
      evs.push(ev)
      if (loss > 0)
        lg(state, 'Барабаны щёлкнул зловеще — тьма царапает ' + state.name + ': −' + loss + ' хитов.', 'bad')
      else lg(state, 'Барабаны щёлкнули — тьма прошла мимо героя.', 'sys')
    } else {
      evs.push(ev)
      const fd = floorData(state.floor)
      state.enemies = [
        spawnEnemy(state, classEnemySwap(state, fd.roster[ri(state, 0, fd.roster.length - 1)])),
      ]
      lg(state, 'Барабаны щёлкнули ударом — из тени ниши вырвалось чудовище!', 'bad')
      beginCombat(state, evs)
    }
    return evs
  }
  // Приз-снаряжение: ставка сгорает (золото уже списано; предмет теряется — «приз взамен»),
  // приз — в инвентарь; 'loot'-событие — карточка в UI (как у сундука секции)

  const prize = slotPrize(state, out)
  state.inv.push(prize)
  ev.prize = prize
  lg(state, 'Барабаны выстроили в линию — в лоток падает ' + itemName(prize) + '!', 'loot')
  evs.push(ev)
  evs.push({ t: 'loot', item: prize, from: 'игровой автомат' })
  return evs
}

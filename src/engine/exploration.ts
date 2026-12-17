import { checkVictory } from './character'
import type { GameEvent, GameState, Bet } from './types'
import {
  SORC_PTS_CAP,
  ROOMS_PER_FLOOR,
  ROOM_BOSS_IN_FLOOR,
  ROOM_SANCTUARY_IN_FLOOR,
  VAULT_FLOOR,
  WEAPONS,
  ARMORS,
  ENEMIES,
  ETYPES,
  SILENT_ETY,
  BOSS_TAUNTS,
  DRAGON_LAIR_TAUNT,
  ERIC_TAUNTS,
  MERCHANT_LINES,
  THREE_DOORS,
  TAVERN_PICKER,
  CURSE,
  LOOT,
} from './data'
import { ri, rfloat } from './dice'
import { RECOVER_CFG, REST_CD, weaponOf, armorOf, canWearArmor, lg } from './character'
import { newItem, itemName, gainLootItem, tierRoll, plusRoll, attachProps, rollLootItem } from './items'
import {
  floorOf,
  floorData,
  bossForFloor,
  miniBossForFloor,
  curseOnEnter,
  curseDmgFor,
  curseBuffEnemy,
  roomInFloor,
  roomDef,
  classEnemySwap,
  shouldSummonShadow,
  spawnShadow,
  spawnEnemy,
} from './dungeon'
import { makeMerchant } from './merchant'
import { beginCombat } from './combat'
import { healHero } from './character'

export const SANTA_WEAPONS = {
  fighter: ['battleaxe', 'longsword', 'warhammer', 'greataxe'],
  paladin: ['longsword', 'warhammer', 'battleaxe'],
  rogue: ['rapier', 'shortbow', 'dagger'],
  bard: ['rapier', 'shortbow', 'dagger'],
  sorcerer: ['dagger', 'rapier', 'shortbow'],
}
export const SANTA_ARMORS = {
  fighter: ['scale', 'chainmail', 'plate'],
  paladin: ['scale', 'chainmail', 'plate'],
  rogue: ['leather', 'studded', 'scale'],
  bard: ['leather', 'studded', 'scale'],
  sorcerer: ['leather', 'studded'],
}
export function santaGift(state: GameState) {
  if (ri(state, 1, 100) > 3) return null // 3% шанс появления (не менялся)
  const wantWeapon = ri(state, 1, 2) === 1 // оружие или броня
  const curW = weaponOf(state),
    curA = armorOf(state)
  const curPlus = wantWeapon ? (curW ? curW.plus || 0 : 0) : curA ? curA.plus || 0 : 0
  let kind, id
  if (wantWeapon) {
    kind = 'weapon'
    const list = SANTA_WEAPONS[state.cls] || SANTA_WEAPONS.fighter
    id = list
      .slice()
      .sort((a, b) => WEAPONS[b].tier - WEAPONS[a].tier || WEAPONS[b].price - WEAPONS[a].price)[0]
  } else {
    kind = 'armor'
    // Дед Мороз не дарит то, что класс носить не умеет (canWearArmor)
    const list = (SANTA_ARMORS[state.cls] || SANTA_ARMORS.fighter).filter((k) => canWearArmor(state, k))
    if (!list.length) return null
    id = list.slice().sort((a, b) => ARMORS[b].base - ARMORS[a].base)[0]
  }
  const rr = ri(state, 1, 100)
  const rar = rr <= 60 ? 'rare' : rr <= 90 ? null : 'unique'
  const plus = curPlus + 1 + (rar ? LOOT.rarityBonus[rar] || 0 : 0)
  const it = newItem(state, kind, id, plus)
  it.rarity = rar
  if (rar) attachProps(state, it)
  state.inv.push(it)
  lg(
    state,
    '🎅 Из метели входит дружественный Дед Мороз и дарит: ' + itemName(it) + '! «С Новым годом, искатель!»',
    'sys',
  )
  return it
}

// ─── вход в комнату ───
export function enterRoom(state: GameState): GameEvent[] {
  state.room += 1
  const backStash = !!(state.fleeStash && state.fleeStash.room === state.room)
  const pressed = curseOnEnter(state)
  const def = roomDef(state, state.room)
  // Возврат в зал побега (фикс v=20261213k): roomDef каждый вход бросает тип комнаты заново,
  // и при выпадении сундук/торговец/фонтан/три двери ветка восстановления fleeStash (внутри
  // combat/boss/secret) пропускалась — «твари ждут вас снова» нарушалось, stash сиротел.
  // Возвращаемся в ту же комнату — тип форсируется в бой, ниже ветка восстановит ровно тех же тварей.
  if (backStash) def.type = 'combat'
  def.cursed = false
  const ericPos = roomInFloor(state.room)
  if (
    state.ericRoom === state.room &&
    !state.ericDone &&
    ericPos !== ROOM_BOSS_IN_FLOOR &&
    ericPos !== ROOM_SANCTUARY_IN_FLOOR
  ) {
    def.type = 'secret'
    state.ericDone = true
    state.ericRoom = null
  }
  // Кровавое проклятие: бросок на усиление — только в обычных залах (босс/святилище/
  // сокровищница/засада проклясть нельзя; возврат в stash — твари уже усилены или нет)
  if (
    pressed &&
    !backStash &&
    def.type !== 'boss' &&
    def.type !== 'sanctuary' &&
    def.type !== 'vault' &&
    def.type !== 'secret'
  ) {
    const chance = Math.min(100, CURSE.basePct + CURSE.stepPct * (state.curse.streak || 0))
    if (def.type === 'combat' && ri(state, 1, 100) <= chance) {
      def.cursed = true
      state.curse.pending = false
      state.curse.streak = 0
    } else {
      state.curse.streak = (state.curse.streak || 0) + 1 // комната не усилилась — шанс растёт
    }
  }
  state.roomType = def.type
  state.roomCursed = !!def.cursed
  state.chestOpened = false
  state.fountainUsed = false
  state.merchant = null
  state.vaultLeft = 0
  state.roomCleared = !(def.type === 'combat' || def.type === 'boss' || def.type === 'secret')
  state.floor = floorOf(state.room)
  state.deepestFloor = Math.max(state.deepestFloor || state.floor, state.floor) // пикер этажей таверны
  if (state.floor >= 16) state.goldCloak = true
  state.fx.paralysis = 0
  state.fx.charm = 0
  state.fx.ccLock = false // боевые ограничения уходят с комнатой
  const fd = floorData(state.floor)
  const evs: GameEvent[] = []
  evs.push({
    t: 'room',
    type: def.type,
    floor: state.floor,
    room: state.room,
    name: fd.name,
    cursed: !!def.cursed,
  })
  if (def.type === 'combat' || def.type === 'boss' || def.type === 'secret') {
    if (state.fleeStash && state.fleeStash.room === state.room) {
      // возвращение в зал, из которого отступили: те же твари, раны не зажили
      state.enemies = state.fleeStash.enemies
      state.fleeStash = null
      state.roomCursed = state.enemies.some((x) => x.curse) // проклятая комната возвращается проклятой
      lg(state, 'Твари из этого зала ждут вас снова — их раны не зажили.', 'sys')
    } else if (def.type === 'secret') {
      // Засада Эрика Пенисова: одиночный босс, таунт-облачко и карманник
      const eric = spawnEnemy(state, 'eric_pinsow')
      state.enemies = [eric]
      lg(
        state,
        'ЗАСАДА! Из тени выходит тощий полурослик с двумя изодранными клинками — Эрик Пенисов!',
        'bad',
      )
      evs.push({
        t: 'bossTaunt',
        uid: eric.uid,
        name: eric.name,
        text: ERIC_TAUNTS[ri(state, 0, ERIC_TAUNTS.length - 1)],
      })
      if (state.gold > 0) {
        const steal = Math.min(state.gold, ri(state, 10, 40))
        state.gold -= steal
        state.ericStolen = steal
        lg(
          state,
          'Ловкие пальцы Эрика опорожняют ваш кошель: −' +
            steal +
            ' золота! С него снятое вернётся вдвое — если переживёте.',
          'bad',
        )
      }
    } else if (def.type === 'boss') {
      state.enemies = [spawnEnemy(state, bossForFloor(state.floor), true)]
      const minions = state.floor >= 4 ? 2 : state.floor >= 2 ? 1 : 0
      for (let i = 0; i < minions; i++) {
        state.enemies.push(
          spawnEnemy(state, classEnemySwap(state, fd.roster[ri(state, 0, fd.roster.length - 1)])),
        )
      }
      lg(state, 'БОСС: ' + state.enemies[0].name + ' преграждает путь!', 'bad')
    } else {
      const n = fd.n
      const count = ri(state, n[0], n[1])
      state.enemies = []
      for (let i = 0; i < count; i++) {
        state.enemies.push(
          spawnEnemy(state, classEnemySwap(state, fd.roster[ri(state, 0, fd.roster.length - 1)])),
        )
      }
      if (def.cursed) {
        state.enemies.forEach((e) => curseBuffEnemy(state, e))
        lg(
          state,
          '☠ Комната поражена кровавым проклятием! Враги усилены: +' +
            CURSE.atk +
            ' к атаке, +' +
            curseDmgFor(state) +
            ' урона, +' +
            Math.round(CURSE.hpPct * 100) +
            '% хитов.',
          'bad',
        )
      }
      // v=20261214m «Тень Бездны»: герой тащит этаж → к бою добавляется усиленная копия
      // врага этажа (без опыта/дропа). ПОСЛЕ проклятия — тень его модификаторов не получает
      if (shouldSummonShadow(state)) state.enemies.push(spawnShadow(state))
    }
    if (def.type === 'boss') {
      const b = state.enemies[0]
      const text =
        b.id === 'ancient_white_dragon'
          ? DRAGON_LAIR_TAUNT
          : BOSS_TAUNTS[ri(state, 0, BOSS_TAUNTS.length - 1)]
      const eb = ENEMIES[b.id]
      const et = eb.etype || ETYPES[b.id] || 'beast'
      if (SILENT_ETY[et]) evs.push({ t: 'bossVoice', uid: b.uid, etype: et, id: b.id, size: eb.size })
      else evs.push({ t: 'bossTaunt', uid: b.uid, name: b.name, text: text })
    }
    beginCombat(state, evs)
  } else {
    state.enemies = []
    if (def.type === 'merchant' || def.type === 'sanctuary') {
      makeMerchant(state)
      evs.push({ t: 'merchantTalk', text: MERCHANT_LINES[ri(state, 0, MERCHANT_LINES.length - 1)] })
      lg(
        state,
        def.type === 'sanctuary'
          ? 'Святилище: торговец и фонтан полной мощи. Здесь можно передохнуть.'
          : 'Заброшенный торговец ждёт клиентов в нише.',
        'sys',
      )
    } else if (def.type === 'vault') {
      state.vaultLeft = 3
      lg(
        state,
        'Сокровищница стража: три сундука с добычей и фонтан с бледной водой в углу. Открой все три сундука — впереди путь опаснее.',
        'sys',
      )
    } else if (def.type === 'three_doors') {
      state.section = null // повторный вход в зал — секция свежая (состояние завершённой секции не хранится; с ключом в сумке enterSection блокируется — v-o)
      lg(
        state,
        'В зале три двери: правая накрепко заперта, а между факелами — одна открыта, другая закрыта.',
        'sys',
      )
    } else if (def.type === 'chest') {
      lg(state, 'В нише стоит сундук. Что-то поблёскивает внутри.', 'sys')
    } else if (def.type === 'fountain') {
      lg(state, 'Фонтан с бледной водой мерцает в темноте.', 'sys')
    }
  }
  if (roomInFloor(state.room) === 1 && state.floor >= 20 && state.floor % 10 === 0) {
    evs.push({ t: 'tavernInvite', floor: state.floor })
    lg(
      state,
      'Откуда-то сверху тянет запахами хлеба и дыма — на этом этаже есть таверна. («🍺 В таверну»)',
      'sys',
    )
  }
  return evs
}
export function advance(state: GameState): GameEvent[] {
  if (state.phase === 'dead') return []
  if (state.section && state.section.active) return sectionAdvance(state) // «Идти дальше» в секции
  if (state.roomType === 'three_doors') return passThreeDoors(state) // …в зале трёх дверей
  return enterRoom(state)
}

export function enterSection(state: GameState): GameEvent[] {
  const evs: GameEvent[] = []
  if (state.roomType !== 'three_doors') {
    evs.push({ t: 'err', msg: 'Здесь нет такой двери.' })
    return evs
  }
  if (state.section && state.section.active) {
    evs.push({ t: 'err', msg: 'Вы уже в секции.' })
    return evs
  }
  if (state.inv.some((i) => i.kind === 'key')) {
    lg(state, THREE_DOORS.relock, 'bad')
    evs.push({ t: 'err', msg: THREE_DOORS.relock })
    return evs
  }
  state.section = {
    active: true,
    len: ri(state, THREE_DOORS.len[0], THREE_DOORS.len[1]),
    idx: 1,
    keyTaken: false,
  }
  if (rfloat(state) < THREE_DOORS.slotChance) {
    state.section.len += 1
    state.section.slotIdx = ri(state, 1, state.section.len - 2)
  }
  lg(state, THREE_DOORS.enter, 'sys')
  evs.push({ t: 'sectionEnter', len: state.section.len })
  sectionSpawn(state, evs)
  return evs
}
// спавн комнаты секции: idx 1..len−2 — бои (slotIdx — Азартный зал, v=20261215s),
// len−1 — мини-босс, len — сундук с ключом
export function sectionSpawn(state: GameState, evs: GameEvent[]) {
  const sec = state.section!
  const fd = floorData(state.floor)
  state.chestOpened = false
  state.fountainUsed = true
  state.merchant = null
  state.vaultLeft = 0
  if (sec.idx === sec.len) {
    // последняя комната: сундук с ключом и открытая дверь-выход
    state.phase = 'explore'
    state.enemies = []
    state.turnQueue = []
    state.turnIdx = 0
    state.roomType = 'keychest'
    state.roomCleared = true
    evs.push({ t: 'sectionRoom', idx: sec.idx, len: sec.len, type: 'keychest' })
    lg(state, 'Конец коридора: в нише тяжёлый сундук, а за ним — открытая дверь обратно в зал.', 'sys')
    return
  }
  if (sec.slotIdx && sec.idx === sec.slotIdx) {
    state.phase = 'explore'
    state.enemies = []
    state.turnQueue = []
    state.turnIdx = 0
    state.roomType = 'slot'
    state.roomCleared = true
    sec.slotBet = slotBetGold(state)
    evs.push({ t: 'sectionRoom', idx: sec.idx, len: sec.len, type: 'slot', slotBet: sec.slotBet })
    lg(state, 'Коридор выводится в низкий зал — в нише стоит каменный автомат с железными барабанами.', 'sys')
    return
  }
  const miniRoom = sec.idx === sec.len - 1
  state.roomType = miniRoom ? 'miniboss' : 'sectioncombat'
  state.roomCleared = false
  if (miniRoom) {
    const mb = spawnEnemy(state, miniBossForFloor(state.floor), false, true)
    state.enemies = [mb]
    lg(
      state,
      '⚔ Коридор выводится в широкий зал — хранитель секции, ' + mb.name + ', преграждает путь!',
      'bad',
    )
    // ri() безусловно (сид-потоки); v=20261213n: хранителю-немому (например, крысе F1) облачко
    // не полагается — только голосовой сигнал
    const text = BOSS_TAUNTS[ri(state, 0, BOSS_TAUNTS.length - 1)]
    const eb = ENEMIES[mb.id]
    const et = eb.etype || ETYPES[mb.id] || 'beast'
    if (SILENT_ETY[et]) evs.push({ t: 'bossVoice', uid: mb.uid, etype: et, id: mb.id, size: eb.size })
    else evs.push({ t: 'bossTaunt', uid: mb.uid, name: mb.name, text: text })
  } else {
    const n = fd.n
    const count = ri(state, n[0], n[1])
    state.enemies = []
    for (let i = 0; i < count; i++) {
      state.enemies.push(
        spawnEnemy(state, classEnemySwap(state, fd.roster[ri(state, 0, fd.roster.length - 1)])),
      )
    }
    // v=20261214m «Тень Бездны»: герой тащит → тень к бою секции (без наград)
    if (shouldSummonShadow(state)) state.enemies.push(spawnShadow(state))
  }
  evs.push({ t: 'sectionRoom', idx: sec.idx, len: sec.len, type: state.roomType })
  beginCombat(state, evs)
}
// «Идти дальше» внутри секции: следующая комната (из последней ведёт только выход)
export function sectionAdvance(state: GameState) {
  const evs: GameEvent[] = []
  if (!state.section || !state.section.active) {
    evs.push({ t: 'err', msg: 'Вы не в секции.' })
    return evs
  }
  if (state.phase === 'combat') {
    evs.push({ t: 'err', msg: 'Пока идёт бой — из секции не уйти.' })
    return evs
  }
  if (state.section.idx >= state.section.len) {
    evs.push({ t: 'err', msg: 'Дальше коридора нет: выход — через дверь в зале.' })
    return evs
  }
  state.section.idx += 1
  lg(state, 'Вы идёте глубже по тёмному коридору…', 'sys')
  sectionSpawn(state, evs)
  return evs
}
// выход из секции: только из последней комнаты через открытую дверь (Door_closeE)
export function sectionExit(state: GameState): GameEvent[] {
  const evs: GameEvent[] = []
  if (!state.section || !state.section.active) {
    evs.push({ t: 'err', msg: 'Вы не в секции.' })
    return evs
  }
  if (state.phase === 'combat') {
    evs.push({ t: 'err', msg: 'Пока идёт бой — из секции не уйти.' })
    return evs
  }
  if (state.section.idx !== state.section.len) {
    evs.push({ t: 'err', msg: 'Выходная дверь — в конце коридора.' })
    return evs
  }
  state.section = null
  state.phase = 'explore'
  state.enemies = []
  state.turnQueue = []
  state.turnIdx = 0
  state.roomType = 'three_doors'
  state.roomCleared = true
  lg(state, THREE_DOORS.exit, 'sys')
  evs.push({ t: 'sectionExit' })
  return evs
}
export function openSectionChest(state: GameState): GameEvent[] {
  const evs: GameEvent[] = []
  if (!state.section || !state.section.active || state.section.idx !== state.section.len) {
    evs.push({ t: 'err', msg: 'Здесь нет сундука.' })
    return evs
  }
  if (state.phase === 'combat') {
    evs.push({ t: 'err', msg: 'В бою до сундука не дойти.' })
    return evs
  }
  if (state.chestOpened) {
    evs.push({ t: 'err', msg: 'Сундук уже пуст.' })
    return evs
  }
  state.chestOpened = true
  state.section.keyTaken = true
  const it = newItem(state, 'key', 'silverkey', 0)
  state.inv.push(it)
  lg(state, THREE_DOORS.keyGot, 'loot')
  evs.push({ t: 'loot', item: it, from: 'сундук секции' })
  const roll = ri(state, 1, 100)
  if (roll <= THREE_DOORS.chestGoldPct) {
    const g = ri(state, THREE_DOORS.chestGold[0], THREE_DOORS.chestGold[1]) * state.floor
    state.gold += g
    state.goldEarned += g
    evs.push({ t: 'gold', amt: g })
    lg(state, 'В сундуке вместе с ключом: +' + g + ' золота.', 'loot')
  } else {
    const gear = slotPrize(state, roll <= THREE_DOORS.chestGoldPct + 30 ? 'common' : 'rare')
    gainLootItem(state, gear)
    evs.push({ t: 'loot', item: gear, from: 'сундук секции' })
    lg(state, 'В сундуке вместе с ключом: ' + itemName(gear) + '!', 'loot')
  }
  if (ri(state, 1, 100) <= THREE_DOORS.chestPotionPct) {
    const pot = newItem(state, 'potion', 'heal', 0)
    const res = gainLootItem(state, pot)
    if (res.converted) {
      evs.push({ t: 'gold', amt: res.gold, note: 'сумка полна зелий' })
    } else {
      evs.push({ t: 'loot', item: pot, from: 'сундук секции' })
      lg(state, 'В сундуке вместе с ключом: ' + itemName(pot) + '!', 'loot')
    }
  }
  return evs
}
export function slotBetGold(state: GameState) {
  return Math.floor((state.gold * THREE_DOORS.slotBetPct) / 100)
}
export function slotPrice(state: GameState) {
  const sec = state.section!
  if (sec && sec.active && typeof sec.slotBet === 'number') return sec.slotBet
  return slotBetGold(state)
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
  const amt = slotPrice(state)
  if (amt < 1 || state.gold < amt) {
    evs.push({ t: 'err', msg: 'Золота на фиксированную ставку не хватает — ставь предметом.' })
    return evs
  }
  state.gold -= amt
  return slotResolve(state, evs, { kind: 'gold', amt })
}
export function slotSpinItem(state: GameState, slot: string): GameEvent[] {
  const evs: GameEvent[] = []
  if (!guardSlotRoom(state, evs)) return evs
  const price = slotPrice(state)
  if (price >= 1 && state.gold >= price) {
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
  if (out === 'nothing') {
    if (bet.kind === 'item') {
      state.eq[bet.slot] = null
      state.inv = state.inv.filter((i) => i.uid !== bet.uid)
      ev.lost = bet.item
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
    if (bet.kind === 'item') {
      state.eq[bet.slot] = null
      state.inv = state.inv.filter((i) => i.uid !== bet.uid)
      ev.lost = bet.item
    }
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
  if (bet.kind === 'item') {
    state.eq[bet.slot] = null
    state.inv = state.inv.filter((i) => i.uid !== bet.uid)
    ev.lost = bet.item
  }
  const prize = slotPrize(state, out)
  state.inv.push(prize)
  ev.prize = prize
  lg(state, 'Барабаны выстроили в линию — в лоток падает ' + itemName(prize) + '!', 'loot')
  evs.push(ev)
  evs.push({ t: 'loot', item: prize, from: 'игровой автомат' })
  return evs
}
// запертая дверь зала трёх дверей: с ключом — проход (ключ сгорает), room+1; без — «Дверь заперта»
export function passThreeDoors(state: GameState) {
  const evs: GameEvent[] = []
  if (state.roomType !== 'three_doors') return evs
  const ki = state.inv.findIndex((i) => i.kind === 'key')
  if (ki < 0) {
    lg(state, THREE_DOORS.locked, 'bad')
    evs.push({ t: 'doorLocked' })
    return evs
  }
  state.inv.splice(ki, 1)
  lg(state, THREE_DOORS.pass, 'sys')
  evs.push({ t: 'doorPass' })
  evs.push.apply(evs, enterRoom(state))
  return evs
}

export function openChest(state: GameState): GameEvent[] {
  const evs: GameEvent[] = []
  if (state.chestOpened) {
    evs.push({ t: 'err', msg: 'Сундук уже пуст.' })
    return evs
  }
  state.chestOpened = true
  const n = ri(state, LOOT.chest.items[0], LOOT.chest.items[1])
  for (let i = 0; i < n; i++) {
    const it = rollLootItem(state, 0, true) // сундук: редкость на ступень выше
    const res = gainLootItem(state, it) // кап зелий: излишек → золото за 10% цены
    if (res.converted) {
      evs.push({ t: 'gold', amt: res.gold, note: 'сумка полна зелий' })
    } else {
      evs.push({ t: 'loot', item: it, from: 'сундук' })
      lg(state, 'В сундуке: ' + itemName(it) + '!', 'loot')
    }
  }
  const g = ri(state, LOOT.chest.gold[0], LOOT.chest.gold[1])
  state.gold += g
  state.goldEarned += g
  evs.push({ t: 'gold', amt: g })
  lg(state, 'Золото: +' + g + '.', 'loot')
  return evs
}

// Сокровищница 10-го (финального) этажа: три сундука; лут как у обычного сундука (редкость на ступень выше)
export function openVaultChest(state: GameState): GameEvent[] {
  const evs: GameEvent[] = []
  if (state.roomType !== 'vault') {
    evs.push({ t: 'err', msg: 'Здесь нет сундуков.' })
    return evs
  }
  if (!state.vaultLeft || state.vaultLeft <= 0) {
    evs.push({ t: 'err', msg: 'Сундуки сокровищницы уже пусты.' })
    return evs
  }
  state.vaultLeft -= 1
  state.vaultChests = (state.vaultChests || 0) + 1 // победа: дракон + все 3 сундука (2026-12-13)
  const n = ri(state, LOOT.chest.items[0], LOOT.chest.items[1])
  for (let i = 0; i < n; i++) {
    const it = rollLootItem(state, 0, true)
    const res = gainLootItem(state, it) // кап зелий: излишек → золото за 10% цены
    if (res.converted) {
      evs.push({ t: 'gold', amt: res.gold, note: 'сумка полна зелий' })
    } else {
      evs.push({ t: 'loot', item: it, from: 'сокровищница' })
      lg(state, 'В сундуке сокровищницы: ' + itemName(it) + '!', 'loot')
    }
  }
  const g = ri(state, LOOT.chest.gold[0], LOOT.chest.gold[1])
  state.gold += g
  state.goldEarned += g
  evs.push({ t: 'gold', amt: g })
  lg(state, 'Золото: +' + g + '.', 'loot')
  checkVictory(state, evs)
  return evs
}

// «В город»: сохранить игру в сокровищнице (этаж 15, комната 150) и идти на поздравления
export function toCity(state: GameState): GameEvent[] {
  const evs: GameEvent[] = []
  state.room = (VAULT_FLOOR - 1) * ROOMS_PER_FLOOR + ROOM_SANCTUARY_IN_FLOOR // комната 150 (этаж 15)
  state.floor = VAULT_FLOOR
  state.roomType = 'vault'
  state.vaultLeft = 0
  state.vaultChests = 3
  state.section = null
  state.fleeStash = null
  state.enemies = []
  state.turnQueue = []
  state.turnIdx = 0
  state.phase = 'explore'
  state.roomCleared = true
  state.merchant = null
  evs.push({ t: 'toCity' })
  lg(state, 'Спуск от подземелья в город. Факелы, голоса, запах свежего хлеба…', 'levelup')
  return evs
}

export function tavernEnter(state: GameState): GameEvent[] {
  const evs: GameEvent[] = []
  if (state.phase === 'dead') return evs
  state.phase = 'explore'
  state.enemies = []
  state.turnQueue = []
  state.turnIdx = 0
  longRest(state, evs, 'Таверна') // полное восстановление + сброс таймера привала
  makeMerchant(state)
  lg(
    state,
    'Таверна: тёплый очаг и полное восстановление. Торговец здесь всегда. «Вернуться в подземелье» — выбрать этаж.',
    'heal',
  )
  evs.push({ t: 'tavern', mode: 'rest' })
  return evs
}
// этажи для пикера: 20, 25, 30, … ≤ deepestFloor (v=20261214d: от 20 — 15-й финальный)
export function floorPickerOptions(state: GameState) {
  const out = []
  const top = state.deepestFloor || state.floor
  for (let n = TAVERN_PICKER.from; n <= top; n += TAVERN_PICKER.step) out.push(n)
  return out
}
// прыжок на этаж (пикер таверны): начало выбранного этажа, монстры восстанавливаются
// (свежий спавн), секция трёх дверей сбрасывается
export function jumpToFloor(state: GameState, n: number): GameEvent[] {
  const evs: GameEvent[] = []
  if (state.phase === 'dead') return evs
  const top = state.deepestFloor || state.floor
  n = Math.max(1, Math.min(n | 0, top))
  state.room = (n - 1) * ROOMS_PER_FLOOR
  state.floor = n
  state.section = null
  state.fleeStash = null
  state.enemies = []
  state.turnQueue = []
  state.turnIdx = 0
  state.phase = 'explore'
  state.roomCleared = false
  state.roomType = null
  state.chestOpened = false
  state.fountainUsed = false
  state.merchant = null
  state.vaultLeft = 0
  state.curse = { streak: 0, pending: false }
  state.curseHist = []
  state.curseDmg = 0
  evs.push({ t: 'jump', floor: n })
  evs.push.apply(evs, enterRoom(state))
  return evs
}

export function useFountain(state: GameState): GameEvent[] {
  const evs: GameEvent[] = []
  if (state.fountainUsed) {
    evs.push({ t: 'err', msg: 'Вода фонтана иссякла.' })
    return evs
  }
  state.fountainUsed = true
  longRest(state, evs, 'Фонтан Бездны')
  if (state.cls === 'rogue' && ri(state, 1, 100) <= 50) {
    const pid = state.level >= 10 ? 'healsup' : state.level >= 5 ? 'healgr' : 'heal'
    const it = newItem(state, 'potion', pid, 0)
    const res = gainLootItem(state, it) // кап зелий: излишек → золото за 10% цены
    if (res.converted) {
      evs.push({ t: 'gold', amt: res.gold, note: 'сумка полна зелий' })
    } else {
      evs.push({ t: 'loot', item: it, from: 'фонтан' })
      lg(state, 'Вода фонтана дарует плуту находку: ' + itemName(it) + '!', 'loot')
    }
  }
  return evs
}
// полное восстановление — общий блок для длинного отдыха и привала
export function restoreAll(state: GameState) {
  state.hp = state.maxHp
  state.slotsUsed = [0, 0, 0]
  state.hdSpent = 0
  state.uses.secondwind = true
  state.uses.actionsurge = true
  state.uses.quicken = true
  state.uses.flameblade = 2 // «Пламенный клинок»: заряды восстановлены (v=20261215ab: 2 за привал)
  state.biLeft = state.biMax
  state.lolLeft = 5 * state.level
  state.recoverLeft = RECOVER_CFG[state.cls].uses
  state.sorcPtsMax = state.level >= 2 ? Math.min(state.level, SORC_PTS_CAP) : 0
  state.sorcPts = state.sorcPtsMax
  state.cast2Offered = false
  state.cast2Spent = false // предложение второго заклинания свежее
  state.fx.paralysis = 0
  state.fx.charm = 0
  state.fx.poison = 0
  state.fx.curse = 0
  state.fx.concSpell = null
  state.fx.concLeft = 0
}
export function longRest(state: GameState, evs: GameEvent[], note: string) {
  restoreAll(state)
  state.lastRestRoom = -99 // длинный отдых сбрасывает таймер привала
  lg(
    state,
    (note || 'Длинный отдых') + ': хиты, ячейки, кости хитов и способности восстановлены полностью.',
    'heal',
  )
  evs.push({ t: 'longrest' })
}
export function shortRest(state: GameState, spend?: number): GameEvent[] {
  const evs: GameEvent[] = []
  if (state.phase === 'combat') {
    evs.push({ t: 'err', msg: 'Нельзя отдыхать в бою.' })
    return evs
  }
  if (state.phase === 'dead') return evs
  const lr = state.lastRestRoom == null ? -99 : state.lastRestRoom
  if (state.room - lr < REST_CD) {
    evs.push({
      t: 'err',
      msg: 'Привал доступен раз в ' + REST_CD + ' комнаты — ещё ' + (REST_CD - (state.room - lr)) + '.',
    })
    return evs
  }
  restoreAll(state)
  state.lastRestRoom = state.room // таймер привала отсчитывается от этой комнаты
  lg(
    state,
    'Привал: хиты, ячейки, кости хитов и способности восстановлены полностью — раз в ' +
      REST_CD +
      ' комнаты.',
    'heal',
  )
  // 🎅 3% шанс на привале: Дед Мороз дарит предмет под класс (лучше текущего на +1 чар;
  // редкости 60/30/10 — v=20261215ac, подробности в santaGift)
  const gift = santaGift(state)
  if (gift) evs.push({ t: 'santa', item: gift })
  return evs
}

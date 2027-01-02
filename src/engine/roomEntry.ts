import { tavernFloor, VAULT_CHESTS } from './roomRules'
import type { GameEvent, GameState } from './types'
import {
  ROOM_BOSS_IN_FLOOR,
  ROOM_SANCTUARY_IN_FLOOR,
  ENEMIES,
  SILENT_ETY,
  BOSS_TAUNTS,
  DRAGON_LAIR_TAUNT,
  ERIC_TAUNTS,
  MERCHANT_LINES,
  CURSE,
} from './data'
import { ri } from './dice'
import { lg } from './character'
import {
  enemyType,
  floorOf,
  floorData,
  bossForFloor,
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
import { awaken } from './fury'
import { beginCombat } from './combat'

// ─── вход в комнату ───
export function enterRoom(state: GameState): GameEvent[] {
  if (state.phase !== 'explore') return [{ t: 'err', msg: 'Сейчас нельзя перейти в другую комнату.' }]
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
      if (state.enemies[0]) awaken(state, state.enemies[0])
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
      const et = enemyType(b.id)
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
      state.vaultLeft = VAULT_CHESTS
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
  if (roomInFloor(state.room) === 1 && tavernFloor(state.floor)) {
    evs.push({ t: 'tavernInvite', floor: state.floor })
    lg(
      state,
      'Откуда-то сверху тянет запахами хлеба и дыма — на этом этаже есть таверна. («🍺 В таверну»)',
      'sys',
    )
  }
  return evs
}

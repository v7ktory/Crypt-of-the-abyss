import { payableGoldBet } from '../engine/altar'
import { discoveryIn, canVisitTavern, hasFountain, VAULT_CHESTS } from '../engine/roomRules'
import type { GameState } from '../engine/types'
import { wagerSlots } from './popupView'

export const roomNames: Record<string, string> = {
  combat: 'Бой',
  boss: 'БОСС',
  sanctuary: 'Святилище',
  chest: 'Сундук',
  merchant: 'Торговец',
  fountain: 'Фонтан',
  vault: 'Сокровищница',
  secret: 'Засада',
  three_doors: 'Три двери',
  sectioncombat: 'Коридор',
  miniboss: '⚔ Мини-босс',
  keychest: 'Тайник',
  slot: 'Азартный зал',
}

export type RoomAction =
  | 'search'
  | 'salvage'
  | 'advance'
  | 'openChest'
  | 'openVaultChest'
  | 'openSectionChest'
  | 'enterSection'
  | 'sectionExit'
  | 'useFountain'
  | 'shop'
  | 'tavern'
  | 'shortRest'
  | 'inventory'
  | 'slotSpinGold'
  | 'wager'
export type ActivateRoom = (action: RoomAction, anchor: HTMLElement) => void
export type RoomObject = {
  sprite: string
  style: string
  title: string
  action?: RoomAction
}
export type RoomControls = {
  buttons: { action: RoomAction; label: string }[]
  hint: string
  disabled: boolean
  activate: ActivateRoom
}

function altarView(s: GameState) {
  const price = payableGoldBet(s)
  if (price !== undefined)
    return {
      action: 'slotSpinGold' as const,
      label: `цена: ${price} зол.`,
      button: `🎲 Бросить кубы (${price} зол.)`,
      hint: `цена: ${price} зол. (фикс при входе)`,
    }
  if (wagerSlots(s).length)
    return {
      action: 'wager' as const,
      label: 'цена: предмет',
      button: '🎲 Ставка предметом',
      hint: 'ставка предметом (золота не хватает)',
    }
  return { label: 'нечем ставиться', hint: 'нечем ставиться' }
}

// Открытый сундук сохраняет место до ухода из комнаты. В сохранении v1 хранится только количество.
export function roomView(s: GameState, exitOpen = false, opened: boolean[] = []) {
  const buttons: RoomControls['buttons'] = []
  const props: RoomObject[] = []
  const button = (action: RoomAction, label: string) => buttons.push({ action, label })
  const prop = (sprite: string, title: string, action?: RoomAction, style = '') =>
    props.push({ sprite, style, title, action })
  const chest = (empty: boolean, action: RoomAction, vault = false) =>
    prop(
      'chest',
      empty ? 'пусто' : 'нажмите, чтобы открыть',
      empty ? undefined : action,
      [vault ? 'vc' : '', empty ? 'opened' : ''].filter(Boolean).join(' '),
    )
  const type = s.roomType
  let hint = ['combat', 'boss', 'secret'].includes(type ?? '')
    ? 'Комната очищена — дверь впереди открыта.'
    : 'Здесь спокойно. Отдыхайте и идите дальше.'
  let altar: ReturnType<typeof altarView> | undefined
  const merchant = type === 'merchant' || type === 'sanctuary'
  if (s.section?.active) {
    const { idx, len } = s.section
    hint = 'Тёмный коридор: ' + idx + '/' + len
    if (type === 'keychest') hint += ' — сундук с ключом и выход.'
    else if (type !== 'slot') hint += ' — идите глубже.'
  }
  switch (type) {
    case 'chest':
    case 'keychest': {
      const action = type === 'chest' ? 'openChest' : 'openSectionChest'
      chest(s.chestOpened, action)
      if (!s.chestOpened) button(action, '📦 Открыть сундук')
      if (type === 'keychest') {
        prop('door_open', 'выход в зал', 'sectionExit')
        button('sectionExit', '🚪 Выйти в зал')
      }
      break
    }
    case 'vault': {
      const left = s.vaultLeft ?? 0
      const used = VAULT_CHESTS - left
      const keep = opened.length === VAULT_CHESTS && opened.filter(Boolean).length === used
      for (let i = 0; i < VAULT_CHESTS; i++) chest(keep ? opened[i] : i < used, 'openVaultChest', true)
      if (left > 0) button('openVaultChest', '📦 Открыть сундук (осталось ' + left + ')')
      break
    }
    case 'three_doors': {
      const key = s.inv.some((i) => i.kind === 'key')
      if (key) prop('door_locked', 'захлопнулась')
      else {
        prop('door_open', 'войти в тёмный коридор', 'enterSection')
        button('enterSection', '🚪 Войти в открытую дверь')
      }
      prop(exitOpen ? 'door_open' : 'door_closed', exitOpen ? 'открыта' : 'закрыта')
      prop('door_locked', 'заперта', 'advance')
      hint = key
        ? 'Зал трёх дверей: левая дверь захлопнулась — ключ у вас, проходите вперёд через запертую дверь.'
        : 'Зал трёх дверей: правая заперта, левая ведёт в тёмный коридор.'
      break
    }
    case 'slot': {
      altar = altarView(s)
      if (altar.action) button(altar.action, altar.button)
      hint += ' — игровой автомат: ' + altar.hint + '.'
      break
    }
  }
  const find = discoveryIn(s)
  if (find && !find.spent) {
    const { trap } = find
    button('search', find.action + (trap ? ' · ловушка' : ''))
    if (trap) button('salvage', 'Снять позолоту · +' + trap.salvage + ' зол.')
    hint = trap
      ? 'Игла · ЛОВ против СЛ ' +
        trap.dc +
        '. При провале до ' +
        trap.damage +
        ' урона. Снять позолоту безопасно.'
      : find.kind === 'cache'
        ? 'Из-под треснувшей плиты пробивается свет.'
        : 'Внутри что-то звенит.'
  }
  if (merchant) prop('merchant', 'торговец', 'shop', 'trader-sp')
  if (hasFountain(s)) {
    prop(
      'fountain',
      s.fountainUsed ? 'вода иссякла' : 'выпить воды',
      s.fountainUsed ? undefined : 'useFountain',
      s.fountainUsed ? 'used' : '',
    )
    if (!s.fountainUsed) button('useFountain', '💧 Выпить воды фонтана')
  }
  if (merchant) button('shop', '🛒 Торговец')
  if (canVisitTavern(s)) button('tavern', '🍺 В таверну')
  const hideDoor = ['three_doors', 'sectioncombat', 'miniboss', 'keychest', 'slot'].includes(type ?? '')
  return { buttons, props, altar, hint, hideDoor, find }
}

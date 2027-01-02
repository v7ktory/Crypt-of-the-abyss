import { activeMerchant } from '../engine/merchant'
import type { GameState } from '../engine/types'
import type { CombatHandlers } from './combatControls'
import type { Overlays } from './overlays'
import { withInvocation } from './techniques'
import type { Turns } from './turnController'
import { SCROLLS } from '../content/spells'
import { showInventory } from './Inventory'
import { showShop } from './Shop'
import { showSpellbook } from './Spellbook'
import { showRest } from './RunDialogs'
import { itemRows } from './popupView'
import { togglePopup } from './Popup'

interface PlayerHost {
  state: () => GameState
  target: () => number | null
  smite: () => boolean
  setSmite: (on: boolean) => void
  refresh: () => void
  updateActions: () => void
  save: () => void
  turns: Turns
  dialogs: Overlays
}
export function playerActions(host: PlayerHost) {
  const { state, target, turns } = host
  const { act, issue, busy } = turns
  const { toast, openModal, closeModal, hideItemTip } = host.dialogs
  const drink = (uid: number) => act(() => issue({ type: 'usePotion', args: [uid] }))
  const read = (uid: number) =>
    act(() => {
      const scroll = state().inv.find((i) => i.kind === 'scroll' && i.uid === uid)
      const id = scroll && SCROLLS[scroll.id]?.spell
      return withInvocation(id, issue({ type: 'useScroll', args: [uid] }))
    })

  function cast(id: string, overchannel = 0) {
    closeModal('modal-spells')
    void act(() => {
      const events = issue({ type: 'castSpell', args: [id, { target: target(), overchannel }] })
      return withInvocation(id, events)
    })
  }
  const combat: CombatHandlers = {
    attack() {
      void act(() => {
        const events = issue({ type: 'playerAttack', args: [{ target: target(), smite: host.smite() }] })
        host.setSmite(false)
        return events
      })
    },
    endTurn: () => act(() => issue({ type: 'endHeroTurn', args: [] })),
    flee: () => act(() => issue({ type: 'flee', args: [] })),
    toggleSmite() {
      host.setSmite(!host.smite())
      host.updateActions()
      if (host.smite()) toast('Божественная кара: первое попадание этим ходом потратит ячейку')
    },
    showItems(anchor) {
      togglePopup(anchor, 'item', itemRows(state(), drink, read))
    },
    showSpells() {
      showSpellbook(state(), busy(), cast)
      openModal('modal-spells')
    },
    useAbility(id) {
      void act(() => {
        const events = issue({ type: 'useAbility', args: [id] })
        if (id === 'quicken' && events.some((e) => e.t === 'fxnote'))
          toast('Ускоренное заклинание: сотворите заклинание 1-го круга бонусным действием')
        return withInvocation(id, events)
      })
    },
    cast,
  }
  function cast2Toggle() {
    if (busy()) return
    const next = state().cast2On === false
    issue({ type: 'toggleCast', args: [next] })
    if (!next && state().cast2Offered) void combat.endTurn()
    else {
      host.save()
      host.refresh()
    }
    toast(
      'Второе заклинание за очко колдовства: ' +
        (next
          ? 'включено — после первого заклинания в бою можно сотворить второе за 1 очко'
          : 'выключено — ход заканчивается сразу после заклинания'),
    )
  }
  function changeEquipment(uid: number, redraw: () => void) {
    if (busy()) return
    const s = state()
    const slot = Object.keys(s.eq).find((k) => s.eq[k] === uid)
    const events = issue(slot ? { type: 'unequipItem', args: [slot] } : { type: 'equipItem', args: [uid] })
    const error = events.find((e) => e.t === 'err')
    if (error) return toast(error.msg)
    hideItemTip()
    host.save()
    redraw()
    host.refresh()
  }
  function inventory() {
    if (busy()) return
    renderInventory()
    openModal('modal-inv')
  }
  function renderInventory() {
    showInventory({
      state: state(),
      drink(uid) {
        closeModal('modal-inv')
        void drink(uid)
      },
      read(uid) {
        closeModal('modal-inv')
        void read(uid)
      },
      equip(uid) {
        changeEquipment(uid, renderInventory)
      },
    })
  }
  function shop() {
    if (busy() || !activeMerchant(state())) return
    renderShop()
    openModal('modal-shop')
  }
  function renderShop() {
    showShop(state(), {
      trade(command) {
        void act(() => issue(command), renderShop)
      },
      equip(uid) {
        changeEquipment(uid, renderShop)
      },
    })
  }
  function shortRest() {
    if (busy()) return
    showRest(state(), () => {
      closeModal('modal-rest')
      void act(() => {
        const events = issue({ type: 'shortRest', args: [] })
        return events.some((e) => e.t === 'err') ? events : [{ t: 'camp' }, ...events]
      })
    })
    openModal('modal-rest')
  }
  return { combat, inventory, shop, shortRest, cast2Toggle }
}

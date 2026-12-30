import { create } from 'zustand'
import { Engine } from '../engine/rules'
import { Equipment } from './Equipment'
import { equipmentView, groupItems, icons, labels, rarity } from './itemView'
import type { GameState } from '../engine/types'
interface Controls {
  equip: (uid: number) => void
  drink: (uid: number) => void
  read: (uid: number) => void
}
type View = Controls &
  Pick<GameState, 'gold' | 'eq' | 'inv'> & { equipment: ReturnType<typeof equipmentView> }
const useInventory = create<{ view?: View }>(() => ({}))
export function showInventory({ state, ...controls }: Controls & { state: GameState }) {
  const { gold, inv, eq } = state
  useInventory.setState({
    view: { ...controls, gold, ...structuredClone({ inv, eq }), equipment: equipmentView(state) },
  })
}
const order = ['key', 'talisman', 'potion', 'scroll', 'weapon', 'armor', 'shield', 'cloak', 'ring']
export function Inventory() {
  const view = useInventory((s) => s.view)
  if (!view) return null
  const { inv, gold, eq, equipment, equip, drink, read } = view
  const groups = groupItems(
    [...inv].sort(
      (a, b) =>
        order.indexOf(a.kind) - order.indexOf(b.kind) ||
        Engine.itemName(a).localeCompare(Engine.itemName(b), 'ru'),
    ),
  )
  const combat = equipment.combat
  return (
    <div id="inv-body">
      <div className="inv-grid">
        <div>
          <Equipment view={equipment} equip={equip} />
          {combat && <p className="dim text-sm">В бою переодевание запрещено</p>}
        </div>
        <div className="inv-list">
          <h3>
            Сумка ({inv.length}) · 💰 {gold}
          </h3>
          {!groups.size && <p>Сумка пуста. Тьма одаривает скупо.</p>}
          {[...groups].map(([sig, items]) => {
            const worn = items.find((i) => Object.values(eq).includes(i.uid))
            const it = worn ?? items[0]
            const price = Engine.itemValue(it)
            return (
              <div key={sig} className={'inv-item ' + (worn ? 'equipped' : '')}>
                <span className="ii-ico">{icons[it.kind]}</span>
                <span className="ii-main">
                  <span className={'ii-name ' + rarity(it)}>
                    {Engine.itemName(it)}
                    {items.length > 1 && <b> ×{items.length}</b>}
                  </span>
                  <span className="ii-desc">
                    {' '}
                    ({labels[it.kind]}) · {Engine.itemDesc(it)}
                    {price ? ' · ' + price + ' зол.' : ''}
                  </span>
                </span>
                <span className="ii-btns">
                  {it.kind === 'potion' ? (
                    <button className="btn tiny" data-use={it.uid} onClick={() => drink(it.uid)}>
                      Выпить
                    </button>
                  ) : it.kind === 'scroll' ? (
                    <button className="btn tiny" data-read={it.uid} onClick={() => read(it.uid)}>
                      Прочитать
                    </button>
                  ) : it.kind === 'key' ? (
                    <span>от запертой двери</span>
                  ) : it.kind === 'talisman' ? (
                    <span>сгорает сам</span>
                  ) : (
                    <button
                      className="btn tiny"
                      data-eq={it.uid}
                      disabled={combat}
                      onClick={() => equip(it.uid)}
                    >
                      {worn ? 'Снять' : 'Надеть'}
                    </button>
                  )}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

import { create } from 'zustand'
import { Engine } from '../engine/rules'
import { CLASSES } from '../engine/data'
import { Sprites } from '../renderer/sprites'
import type { GameState, Item } from '../engine/types'
import { useCopy } from '../app/session'
interface View {
  state: GameState
  equip: (uid: number) => void
  drink: (uid: number) => void
  read: (uid: number) => void
}
const useInventory = create<{ view?: View }>(() => ({}))
export function showInventory(view: View) {
  useInventory.setState({ view: { ...view, state: structuredClone(view.state) } })
}
const order = ['key', 'talisman', 'potion', 'scroll', 'weapon', 'armor', 'shield', 'cloak', 'ring']
const icons: Record<string, string> = {
  weapon: '⚔️',
  armor: '🥋',
  shield: '🛡️',
  potion: '🧪',
  scroll: '📜',
  cloak: '🧥',
  ring: '💍',
  talisman: '🧿',
  key: '🗝️',
}
const labels: Record<string, string> = {
  weapon: 'Оружие',
  armor: 'Доспех',
  shield: 'Щит',
  cloak: 'Плащ',
  ring: 'Кольцо',
  potion: 'Зелье',
  scroll: 'Свиток',
  key: 'Ключ',
  talisman: 'Талисман',
}
const rarity = (it?: Item) => (it?.rarity ? 'rar-' + it.rarity : '')
export function Inventory() {
  const t = useCopy()
  const view = useInventory((s) => s.view)
  if (!view) return null
  const { state: s, equip, drink, read } = view
  const gear = (slot: string) => s.inv.find((i) => i.uid === s.eq[slot])
  const key =
    s.cls + (s.gender === 'f' ? '-f' : '') + (s.goldCloak ? '-cloak' : '') + (s.flameBlade ? '-flame' : '')
  const svg = Sprites.svg(key, '', {
    armor: gear('armor')?.id,
    weapon: gear('weapon')?.id,
    shield: !!gear('shield'),
  })
  const groups = new Map<string, Item[]>()
  for (const it of [...s.inv].sort(
    (a, b) =>
      order.indexOf(a.kind) - order.indexOf(b.kind) || Engine.itemName(a).localeCompare(Engine.itemName(b)),
  )) {
    const signature = [it.kind, it.id, it.plus, it.rarity, [...(it.props ?? [])].sort()].join('|')
    if (!groups.has(signature)) groups.set(signature, [])
    groups.get(signature)!.push(it)
  }
  const combat = s.phase === 'combat'
  return (
    <div id="inv-body">
      <div className="inv-grid">
        <div>
          <div className="doll">
            <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: svg }} />
            {['weapon', 'armor', 'shield', 'cloak', 'ring'].map((slot) => {
              const it = gear(slot)
              return (
                <button
                  key={slot}
                  className={`doll-slot ds-${slot} ${it ? 'filled' : ''}`}
                  data-slot={slot}
                  disabled={!it}
                  onClick={() => it && equip(it.uid)}
                >
                  <span className="ds-label block">{labels[slot]}</span>
                  <span className={'ds-item block ' + rarity(it)}>
                    {it ? icons[slot] + ' ' + Engine.itemName(it) : '— пусто —'}
                  </span>
                </button>
              )
            })}
          </div>
          <div className="inv-stats">
            КД <b>{Engine.heroAC(s)}</b> · Атака <b>{Engine.heroAttackBonus(s)}</b> · Урон{' '}
            <b>{Engine.heroDmgExpr(s).d}</b>
            {Object.keys(CLASSES[s.cls].spells).length > 0 && (
              <>
                {' '}
                · ЯС <b>{Engine.spellDC(s)}</b>
              </>
            )}
          </div>
          {combat && (
            <p className="dim text-sm">
              {t('В бою переодевание запрещено', 'Gear cannot be changed in combat.')}
            </p>
          )}
        </div>
        <div className="inv-list">
          <h3>
            Сумка ({s.inv.length}) · 💰 {s.gold}
          </h3>
          {!groups.size && <p>Сумка пуста. Тьма одаривает скупо.</p>}
          {[...groups].map(([sig, items]) => {
            const worn = items.find((i) => Object.values(s.eq).includes(i.uid))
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

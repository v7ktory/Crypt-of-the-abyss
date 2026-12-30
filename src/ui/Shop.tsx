import type { ReactNode } from 'react'
import { create } from 'zustand'
import type { Command } from '../engine/dispatch'
import type { GameState } from '../engine/types'
import { TownArt } from '../renderer/townsfolk'
import { Equipment } from './Equipment'
import { shopView, type Product } from './shopView'

type Trade = Extract<Command, { type: 'merchantBuy' | 'merchantHold' | 'merchantSell' | 'merchantBack' }>
interface Controls {
  trade: (command: Trade) => void
  equip: (uid: number) => void
}
type ShopView = NonNullable<ReturnType<typeof shopView>>
const useShop = create<{ view?: ShopView & Controls }>(() => ({}))

export function showShop(state: GameState, controls: Controls) {
  const view = shopView(state)
  useShop.setState({ view: view ? { ...view, ...controls } : undefined })
}

interface RowProps {
  item: Product
  count?: number
  held?: boolean
  children: ReactNode
}

function ProductRow({ item, count = 1, held, children }: RowProps) {
  return (
    <div className="inv-item">
      <span className="ii-ico">{item.icon}</span>
      <span className="ii-main">
        <span className={'ii-name ' + item.color}>
          {item.name}
          {count > 1 && ' ×' + count}
          {held && <b className="held-tag"> 🔒 держим для вас</b>}
        </span>
        <span className="ii-desc"> · {item.description}</span>
      </span>
      <span className="price">💰 {item.price}</span>
      {children}
    </div>
  )
}

export function Shop() {
  const view = useShop((s) => s.view)
  if (!view) return null
  const { equipment, stock, held, sales, buyback, equip, trade } = view
  return (
    <div id="shop-body">
      <div className="shop-prices">
        <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: TownArt.portrait }} />
        <div className="gold-line">
          💰 Ваше золото: <b>{view.gold}</b> · торговец скупает за {view.percent}% цены
        </div>
      </div>
      <div className="shop-grid">
        <div className="shop-doll">
          <h4>Ваше снаряжение</h4>
          <Equipment view={equipment} equip={equip} />
          <div className="inv-empty">
            Нажмите на надетую вещь, чтобы снять её. Кнопка «Надеть» в списке «Продать» вернёт её обратно.
          </div>
        </div>
        <div className="shop-list">
          <section className="shop-sec">
            <h4>Товар</h4>
            {!stock.length && <div className="inv-empty">товар кончился</div>}
            {stock.map((it) => (
              <ProductRow item={it} key={it.index} held={it.held}>
                <button
                  type="button"
                  className="btn tiny"
                  data-buy={it.index}
                  disabled={!it.affordable}
                  onClick={() => trade({ type: 'merchantBuy', args: [it.index] })}
                >
                  Купить
                </button>
                {!it.held && (
                  <button
                    type="button"
                    className="btn tiny"
                    data-hold={it.index}
                    disabled={!view.canHold}
                    title="Торговец придержит вещь до следующей встречи"
                    onClick={() => trade({ type: 'merchantHold', args: [it.index] })}
                  >
                    🔒 Придержать
                  </button>
                )}
              </ProductRow>
            ))}
            {held && (
              <div className="inv-item held-line">
                <span className="ii-ico">{held.icon}</span>
                <span className="ii-main">
                  <span className="ii-name">🔒 Придержано у торговца</span>
                  <span className={'ii-desc ' + held.color}> {held.name}</span>
                </span>
                <span className="price">💰 {held.price}</span>
                <span className="ii-desc"> — ждёт вас у следующей встречи.</span>
              </div>
            )}
          </section>
          <section className="shop-sec">
            <h4>Продать</h4>
            {!sales.length && <div className="inv-empty">нечего продавать (надетое не продаётся)</div>}
            {sales.map((it) => (
              <ProductRow key={it.uid} item={it} count={it.count}>
                <span className="ii-btns">
                  {it.wearable && (
                    <button
                      type="button"
                      className="btn tiny"
                      data-eq={it.uid}
                      disabled={equipment.combat}
                      title={equipment.combat ? 'В бою переодевание запрещено' : undefined}
                      onClick={() => equip(it.uid)}
                    >
                      Надеть
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn tiny"
                    data-sell={it.uid}
                    onClick={() => trade({ type: 'merchantSell', args: [it.uid] })}
                  >
                    Продать
                  </button>
                </span>
              </ProductRow>
            ))}
          </section>
          {buyback.length > 0 && (
            <section className="shop-sec">
              <h4>Выкупить</h4>
              <div className="held-line back-line">Выкуп доступен до следующей встречи с торговцем.</div>
              {buyback.map((it) => (
                <ProductRow key={it.uid} item={it}>
                  <button
                    type="button"
                    className="btn tiny"
                    data-back={it.index}
                    disabled={!it.affordable}
                    onClick={() => trade({ type: 'merchantBack', args: [it.index] })}
                  >
                    Выкупить
                  </button>
                </ProductRow>
              ))}
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

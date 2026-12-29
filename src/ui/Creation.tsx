import { memo, useRef, type CSSProperties } from 'react'
import { create } from 'zustand'
import { CLASSES, ABIL_SHORT, ABIL_RU, ABIL as ABILS, mod } from '../engine/data'
import { useCopy, useSession, vault } from '../app/session'
import { classes } from '../persistence/schema'
import type { HeroClass, GameState } from '../engine/types'
import { HeroArt } from '../renderer/heroes'
import { Sprites } from '../renderer/sprites'
import { HeroMotion } from '../renderer/hero-motion'
const POINT_BUY = 27
const POINT_COST: Record<number, number> = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 }
const ABIL_DESC: Record<string, string> = {
  str: 'ближний бой оружием: шанс попадания и урон',
  dex: 'класс доспеха (КД); рапиры, кинжалы и луки: атака и урон от ЛОВ (если она выше СИЛ); спасбросок от дыхания',
  con: 'хиты; спасброски от яда, паралича и каменного взгляда',
  int: 'зелья: к их лечению добавляется модификатор ИНТ',
  wis: 'спасбросок от завораживающей песни гарпий',
  cha: 'магия: бросок атаки заклинанием, урон заклинаний и их сложность (СЛ); кара паладина и чтение свитков',
}
function pointCost(v: number) {
  return POINT_COST[v] != null ? POINT_COST[v] : 0
}
function pointsSpent(assign: Record<string, number>) {
  let s = 0
  ABILS.forEach((a) => {
    s += pointCost(assign[a])
  })
  return s
}
const CLASS_PRESET: Record<HeroClass, Record<string, number>> = {
  fighter: { str: 15, con: 14, dex: 13, wis: 12, cha: 10, int: 8 },
  paladin: { str: 15, cha: 14, con: 13, dex: 12, wis: 10, int: 8 },
  rogue: { dex: 15, con: 14, int: 13, str: 12, wis: 10, cha: 8 },
  bard: { cha: 15, dex: 14, con: 13, wis: 12, int: 10, str: 8 },
  sorcerer: { cha: 15, con: 14, dex: 13, wis: 12, int: 10, str: 8 },
}

type Draft = {
  cls: HeroClass
  gender: GameState['gender']
  stats: GameState['stats']
  start?: (cls: HeroClass, gender: GameState['gender'], stats: GameState['stats']) => void
}
const draft = create<Draft>(() => ({ cls: 'fighter', gender: 'm', stats: CLASS_PRESET.fighter }))
export function prepareHero(cls: HeroClass, start: Draft['start']) {
  draft.setState({ cls, gender: 'm', stats: CLASS_PRESET[cls], start })
}
const PaperDoll = memo(function PaperDoll({ model }: { model: string }) {
  return (
    <div
      id="cre-figure"
      data-key={model}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: Sprites.svg(model, 'ha-preview', undefined) }}
    />
  )
})
const actions: Record<string, string> = {
  bonus: 'бонусное действие',
  free: 'бесплатно',
  passive: 'пассивное',
  onhit: 'при попадании',
  reaction: 'реакция (авто)',
}
export function Creation() {
  const { cls, stats, gender, start } = draft()
  const stage = useRef<HTMLDivElement>(null)
  const c = CLASSES[cls]
  const t = useCopy()
  const settings = useSession((s) => s.settings)
  const left = POINT_BUY - pointsSpent(stats)
  const change = (id: HeroClass) => draft.setState({ cls: id, stats: CLASS_PRESET[id] })
  const tone = (id: HeroClass) => ({ '--tone': HeroArt.accent(id) }) as CSSProperties
  function preview() {
    if (document.documentElement.dataset.motion === 'off') return
    HeroMotion.attack(stage.current?.querySelector('#cre-figure'), cls, settings.speed, {
      spell: cls === 'sorcerer' || cls === 'bard',
    })
  }
  return (
    <section id="scr-create" className="screen hidden">
      <header className="scr-head">
        <button className="btn ghost" id="btn-create-back">
          &larr; Назад
        </button>
        <h2>Создание героя</h2>
      </header>
      <div className="create-body">
        <div className="create-col roster">
          <h3>Класс</h3>
          <div className="cls-grid" id="cls-grid">
            {classes.options.map((id) => (
              <button
                type="button"
                className={'cls-card ' + (cls === id ? 'sel' : '')}
                data-class={id}
                key={id}
                style={tone(id)}
                onClick={() => cls !== id && change(id)}
                aria-pressed={cls === id}
              >
                <span
                  className="cc-art"
                  dangerouslySetInnerHTML={{ __html: HeroArt.portrait(id, gender === 'f') }}
                />
                <span className="cc-copy">
                  <span className="cc-name">{CLASSES[id].name}</span>
                  <span className="cc-tag">{CLASSES[id].tagline}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className="create-col atelier" style={tone(cls)}>
          <div className="hero-caption">
            <h2 id="cre-class">{c.name}</h2>
            <div id="cre-tag">{c.tagline}</div>
          </div>
          <div ref={stage} className="hero-stage">
            <svg
              className="ha-seal"
              viewBox="-160 -160 320 320"
              fill="none"
              stroke="currentColor"
              aria-hidden="true"
            >
              <circle r="149" />
              <circle r="143" strokeWidth="4" strokeDasharray="1 5" />
              <circle r="137" />
              <circle r="111" />
              <path d="M0 -155 134 77H-134ZM0 155 134 -77H-134Z" />
              <path d="M0 -123 16 -16 123 0 16 16 0 123 -16 16 -123 0 -16 -16Z" />
              <path d="M0 -149 149 0 0 149 -149 0Z" strokeDasharray="4 5" />
            </svg>
            <PaperDoll model={cls + (gender === 'f' ? '-f' : '')} />
          </div>
          <button id="btn-preview" onClick={preview} className="btn ghost" type="button">
            Показать приём
          </button>
          <div className="name-row">
            <label htmlFor="inp-name">Имя героя</label>
            <input id="inp-name" maxLength={24} placeholder="Например, Альрик" autoComplete="off" />
          </div>
          <div className="gender-row">
            <span className="g-label">Пол</span>
            <button
              className={'btn tiny g-btn ' + (gender === 'm' ? 'sel' : '')}
              aria-pressed={gender === 'm'}
              onClick={() => draft.setState({ gender: 'm' })}
              id="btn-gender-m"
              type="button"
            >
              Мужской
            </button>
            <button
              className={'btn tiny g-btn ' + (gender === 'f' ? 'sel' : '')}
              aria-pressed={gender === 'f'}
              onClick={() => draft.setState({ gender: 'f' })}
              id="btn-gender-f"
              type="button"
            >
              Женский
            </button>
          </div>
        </div>
        <div className="create-col training">
          <div className="training-scroll">
            <h3>
              Характеристики{' '}
              <span className="hint" id="abil-hint">
                {t(
                  '— покупка очков: ' + left + ' из 27 осталось (★ — спасброски класса)',
                  '— point buy: ' + left + ' of 27 left (★ class saves)',
                )}
              </span>
            </h3>
            <div id="abil-list">
              {ABILS.map((ab) => {
                const v = stats[ab],
                  m = mod(v)
                function step(dir: number) {
                  return (
                    <button
                      className="ab-step"
                      data-ab={ab}
                      data-dir={dir}
                      aria-label={ABIL_RU[ab] + (dir === 1 ? ' +' : ' −')}
                      disabled={dir === 1 ? v >= 15 || left < pointCost(v + 1) - pointCost(v) : v <= 8}
                      onClick={() => draft.setState({ stats: { ...stats, [ab]: v + dir } })}
                    >
                      {dir === 1 ? '+' : '−'}
                    </button>
                  )
                }
                return (
                  <div key={ab} className="abil-row">
                    <span className="ab-name">{ABIL_SHORT[ab]}</span>
                    {step(-1)}
                    <b className="ab-val">{v}</b>
                    {step(1)}
                    <span className={'ab-mod ' + (m > 0 ? 'pos' : m < 0 ? 'neg' : 'zero')}>
                      {m >= 0 ? '+' + m : '−' + Math.abs(m)}
                    </span>
                    <span className="ab-save">{c.saves.includes(ab) ? ' ★' : ''}</span>
                    <span className="ab-desc">{ABIL_DESC[ab]}</span>
                  </div>
                )
              })}
            </div>
            <div className="abil-btns">
              <button className="btn ghost" id="btn-preset" onClick={() => change(cls)}>
                Рекомендуемый набор
              </button>
            </div>
            <div id="cls-detail" className="cls-detail">
              <h4>{c.name}</h4>
              <div className="feat">{c.desc}</div>
              <div className="cc-meta">
                Кость хитов: <b>d{c.hd}</b> · Спасброски:{' '}
                <b>{c.saves.map((a) => ABIL_SHORT[a]).join(', ')}</b> · Умения на уровнях:{' '}
                <b>
                  {c.features
                    .map((f) => f.lvl)
                    .sort((a, b) => a - b)
                    .join(', ')}
                </b>
              </div>
              <h4>Умения</h4>
              {c.features.map((f) => (
                <div key={f.id} className="feat">
                  <b>{f.name}</b>{' '}
                  <span className="lvl">
                    ({f.lvl} ур., <span>{actions[f.act] ?? 'действие'}</span>)
                  </span>
                  <br />
                  {f.desc}
                </div>
              ))}
              {Object.keys(c.slots).length > 0 && (
                <>
                  <h4>Ячейки заклинаний</h4>
                  <table className="slots-tbl">
                    <thead>
                      <tr>
                        <th>Ур.</th>
                        {[1, 2, 3].map((n) => (
                          <th key={n}>{t(n + '-й круг', 'Circle ' + n)}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {[1, 2, 3, 4, 5].map((level) => (
                        <tr key={level}>
                          <td>{level}</td>
                          {[0, 1, 2].map((n) => (
                            <td key={n}>{c.slots[level]?.[n] || '—'}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}
            </div>
          </div>
          <div id="cre-slot-warn" className={'slot-warn ' + (vault.data.slots[cls] ? '' : 'hidden')}>
            ⚠ У этого класса уже есть сохранённый поход — «Начать экспедицию» сотрёт его.
          </div>
          <button
            className="btn gold big"
            id="btn-start-run"
            disabled={!start || left < 0}
            onClick={() => start?.(cls, gender, stats)}
          >
            ⚔ Начать экспедицию
          </button>
        </div>
      </div>
    </section>
  )
}

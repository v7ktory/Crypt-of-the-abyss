import { useState } from 'react'
import { create } from 'zustand'
import { previewASI } from '../engine/character'
import { ABIL, ABIL_RU, mod } from '../engine/data'
import type { Command } from '../engine/dispatch'
import type { levelView } from './levelView'

type View = NonNullable<ReturnType<typeof levelView>>
type Reward = Extract<Command, { type: 'applyASI' | 'applyFeat' }>
type Confirm = (command: Reward | null) => void
type Points = Record<string, number>

const useLevel = create<{ revision: number; current: { view: View; confirm: Confirm } | null }>(() => ({
  revision: 0,
  current: null,
}))

export function showLevel(view: View | null, confirm: Confirm) {
  useLevel.setState(({ revision }) => ({ revision: revision + 1, current: view ? { view, confirm } : null }))
}

export function dismissLevel() {
  const current = useLevel.getState().current
  if (current && !current.view.pending) current.confirm(null)
}

function increaseText(current: number, points: number, value: number, hpGain: number) {
  if (!points) return ''
  if (!hpGain) return `→ ${value} (+${points})`
  const stat = value > current ? `, +${value - current} к стату` : ''
  return `→ ${value} (+${hpGain} хитов${stat})`
}

function AbilityChoice({ stats, confirm }: { stats: Record<string, number>; confirm: Confirm }) {
  const [points, setPoints] = useState<Points>({})
  const left = 2 - Object.values(points).reduce((sum, n) => sum + n, 0)
  function change(ab: string, delta: 1 | -1) {
    const next = { ...points }
    const n = (points[ab] ?? 0) + delta
    if (n > 0) next[ab] = n
    else delete next[ab]
    setPoints(next)
  }
  return (
    <>
      <h3>Улучшение характеристик · 2 очка</h3>
      <p className="asi-hint" id="asi-left" aria-live="polite">
        {left ? 'Осталось очков: ' + left + '. ' : 'Очки распределены. '}
        Каждое очко сверх 20 даёт 2 дополнительных хита.
      </p>
      <div id="asi-rows">
        {ABIL.map((ab) => {
          const current = stats[ab]
          const inc = points[ab] ?? 0
          const { value, hpGain } = previewASI(current, inc)
          const modifier = mod(value)
          const name = ABIL_RU[ab]
          return (
            <div key={ab} className="abil-row asi-row">
              <span className="ab-name">{name}</span>
              <button
                type="button"
                className="ab-step"
                aria-label={name + ' −1'}
                data-ab={ab}
                data-dir="-1"
                disabled={!inc}
                onClick={() => change(ab, -1)}
              >
                −
              </button>
              <b className="ab-val">{current}</b>
              <button
                type="button"
                className="ab-step"
                aria-label={name + ' +1'}
                data-ab={ab}
                data-dir="1"
                disabled={!left}
                onClick={() => change(ab, 1)}
              >
                +
              </button>
              <span className={inc ? 'ab-save spent' : 'ab-save'}>
                {increaseText(current, inc, value, hpGain)}
              </span>
              <span className={'ab-mod ' + (modifier > 0 ? 'pos' : modifier < 0 ? 'neg' : 'zero')}>
                {modifier >= 0 ? '+' + modifier : '−' + Math.abs(modifier)}
              </span>
            </div>
          )
        })}
      </div>
      <RewardButtons
        reset={() => setPoints({})}
        command={left ? null : { type: 'applyASI', args: [points] }}
        confirm={confirm}
      />
    </>
  )
}

function FeatChoice({
  feats,
  confirm,
}: {
  feats: Extract<View, { kind: 'feat' }>['feats']
  confirm: Confirm
}) {
  const [selected, setSelected] = useState<string | null>(null)
  return (
    <>
      <h3>Выбор черты</h3>
      <p className="asi-hint">Выберите одну черту. Она действует постоянно.</p>
      <div className="feat-grid" id="feat-grid">
        {feats.map(({ id, name, desc, lock }) => (
          <button
            key={id}
            type="button"
            data-feat={id}
            className={'feat-card' + (lock ? ' locked' : selected === id ? ' sel' : '')}
            disabled={!!lock}
            aria-pressed={selected === id}
            onClick={() => setSelected(id)}
          >
            <span className="feat-card-name">{name}</span>
            <span className="feat-card-desc">{desc}</span>
            {lock && <span className="feat-card-lock">🔒 {lock}</span>}
          </button>
        ))}
      </div>
      <RewardButtons
        reset={() => setSelected(null)}
        command={selected ? { type: 'applyFeat', args: [selected] } : null}
        confirm={confirm}
      />
    </>
  )
}

function RewardButtons({
  reset,
  command,
  confirm,
}: {
  reset?: () => void
  command: Reward | null
  confirm: Confirm
}) {
  return (
    <div className="modal-btns">
      {reset && (
        <button type="button" className="btn" id="lvl-reset" onClick={reset}>
          Сбросить
        </button>
      )}
      <button
        type="button"
        className="btn gold"
        id="lvl-ok2"
        disabled={!!reset && !command}
        onClick={() => confirm(command)}
      >
        {reset ? 'Применить' : 'Продолжить'}
      </button>
    </div>
  )
}

export function LevelUp() {
  const { revision, current } = useLevel()
  const view = current?.view
  return (
    <div
      role="dialog"
      aria-modal="true"
      tabIndex={-1}
      aria-labelledby="level-title"
      className={view ? 'modal' : 'modal hidden'}
      id="modal-level"
    >
      <div className="modal-card narrow">
        {view && (
          <div id="level-body" key={revision}>
            <h2 id="level-title">⭑ Уровень {view.level}!</h2>
            <ul className="lvl-gains">
              {view.gains.map((gain) => (
                <li key={gain}>{gain}</li>
              ))}
            </ul>
            {view.kind === 'asi' && <AbilityChoice stats={view.stats} confirm={current.confirm} />}
            {view.kind === 'feat' && <FeatChoice feats={view.feats} confirm={current.confirm} />}
            {view.kind === 'info' && <RewardButtons command={null} confirm={current.confirm} />}
          </div>
        )}
      </div>
    </div>
  )
}

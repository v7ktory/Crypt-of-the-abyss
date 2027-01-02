import { useLayoutEffect, useRef } from 'react'
import { useSession } from '../app/session'
import { stage } from '../renderer/stage'
export function Journal() {
  const ref = useRef<HTMLDivElement>(null)
  const entries = useSession((s) => s.log)
  useLayoutEffect(() => {
    const el = ref.current!
    el.scrollTop = el.scrollHeight
  }, [entries])
  return (
    <div id="log" ref={ref} role="log">
      {entries.map((e, i) => (
        <p key={i} className={'l-' + e.c}>
          {e.text}
        </p>
      ))}
    </div>
  )
}
export function SkipTurn() {
  const busy = useSession((s) => s.busy)
  return busy ? (
    <button id="skip" className="btn tiny" onClick={() => stage.skip()}>
      Пропустить
    </button>
  ) : null
}
export function Diagnostics() {
  const state = useSession()
  return (
    <output className="diagnostics">
      {state.renderer} · {innerWidth}×{innerHeight} · DPR {devicePixelRatio} · {state.settings.motion} ·{' '}
      {state.settings.speed}× · {state.event || 'idle'} · {state.warning}
    </output>
  )
}

function TurnOrder() {
  const turns = useSession((s) => s.turns)
  if (!turns.length) return null
  return (
    <ol className="turn-order" aria-label="Инициатива">
      {turns.map(({ who, name, init, active, dead }) => (
        <li key={who} aria-current={active ? 'step' : undefined} className={dead ? 'fallen' : undefined}>
          <span>{name}</span>
          <b>{init}</b>
        </li>
      ))}
    </ol>
  )
}

export function Details() {
  const hint = useSession((s) => s.actions?.hint)
  const summary = useSession((s) => s.runSummary)
  return (
    <>
      <div className="turn-line">
        <div id="combat-hint" role="status" title={hint}>
          {hint}
        </div>
        <div id="init-strip">
          <TurnOrder />
        </div>
        {summary && (
          <span className="run-totals" title={summary}>
            {summary}
          </span>
        )}
      </div>
      <h3 className="journal-label">Хроника</h3>
    </>
  )
}

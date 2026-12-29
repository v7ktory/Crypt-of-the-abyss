import { useLayoutEffect, useRef, useState } from 'react'
import { ABIL_RU, CLASSES } from '../engine/data'
import { useSession, useCopy } from '../app/session'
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
  const t = useCopy()
  return busy ? (
    <button id="skip" className="btn tiny" onClick={() => stage.skip()}>
      {t('Пропустить', 'Skip')}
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
  const t = useCopy()
  if (!turns.length) return null
  return (
    <ol className="turn-order" aria-label={t('Инициатива', 'Initiative')}>
      {turns.map(({ who, name, init, active, dead }) => (
        <li key={who} aria-current={active ? 'step' : undefined} className={dead ? 'fallen' : undefined}>
          <span data-i18n-skip={who === 'hero' ? '' : undefined}>{name}</span>
          <b>{init}</b>
        </li>
      ))}
    </ol>
  )
}

export function Details() {
  const t = useCopy()
  const hero = useSession((s) => s.sheet)
  const summary = useSession((s) => s.runSummary)
  const busy = useSession((s) => s.busy)
  const log = useSession((s) => s.log)
  const [panel, setPanel] = useState<'journal' | 'hero' | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const journal = t('Хроника', 'Journal')
  const sheet = t('Герой', 'Hero')
  function show(page: 'journal' | 'hero') {
    setPanel(page)
    dialog.current?.showModal()
  }
  return (
    <>
      <div className="turn-line">
        <div id="combat-hint" role="status"></div>
        <div id="init-strip">
          <TurnOrder />
        </div>
        {summary && (
          <span className="run-totals" title={summary}>
            {summary}
          </span>
        )}
      </div>
      <h3 className="journal-label">{journal}</h3>
      <div className="drawer-tabs">
        <button disabled={busy} aria-label={journal} title={journal} onClick={() => show('journal')}>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            <path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M5 9l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1" />
          </svg>
          <span>{journal} ↗</span>
        </button>
        <button disabled={busy} aria-label={sheet} title={sheet} onClick={() => show('hero')}>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            <path d="M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21v-2a6 6 0 0 1 6-5h6a6 6 0 0 1 6 5v2z" />
          </svg>
          <span>{sheet} ↗</span>
        </button>
      </div>
      <dialog
        ref={dialog}
        id="details"
        aria-labelledby="detail-heading"
        className="modal-card"
        onClose={() => setPanel(null)}
      >
        <form method="dialog">
          <button className="modal-close" aria-label={t('Закрыть', 'Close')}>
            ✕
          </button>
        </form>
        <h2 id="detail-heading">{panel === 'hero' ? sheet : journal}</h2>
        {panel === 'hero' && hero && (
          <>
            <h3 data-i18n-skip="">{hero.name}</h3>
            <p>
              {CLASSES[hero.cls].name} · {t('Ур.', 'Lv.')} {hero.level}
            </p>
            <p>
              {t('Хиты', 'HP')} {hero.hp}/{hero.maxHp} · {t('Опыт', 'XP')} {hero.xp} · {t('Убито', 'Kills')}{' '}
              {hero.kills}
            </p>
            <dl>
              {Object.entries(hero.stats).map(([id, value]) => (
                <div key={id} className="flex justify-between py-2">
                  <dt>{ABIL_RU[id]}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
        {panel === 'journal' && <TurnOrder />}
        {panel === 'journal' && summary && <p>{summary}</p>}
        {panel === 'journal' &&
          log
            .slice()
            .reverse()
            .map((entry, i) => (
              <p key={i} className={'l-' + entry.c}>
                {entry.text}
              </p>
            ))}
      </dialog>
    </>
  )
}

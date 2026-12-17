import { useLayoutEffect, useRef, useState } from 'react'
import { ABIL_RU, CLASSES } from '../engine/data'
import { useSession, useCopy } from '../app/session'
import { stage } from '../renderer/stage'
import { SettingsButton } from './Settings'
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
export function Tools() {
  const busy = useSession((s) => s.busy)
  const t = useCopy()
  return (
    <>
      {busy && (
        <button id="skip" className="btn tiny" onClick={() => stage.skip()}>
          {t('Пропустить', 'Skip')}
        </button>
      )}
      <SettingsButton />
    </>
  )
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

export function Details() {
  const t = useCopy()
  const hero = useSession((s) => s.sheet)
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
      <h3 className="journal-label">{journal}</h3>
      <div className="drawer-tabs">
        <button disabled={busy} onClick={() => show('journal')}>
          {journal} ↗
        </button>
        <button disabled={busy} onClick={() => show('hero')}>
          {sheet} ↗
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

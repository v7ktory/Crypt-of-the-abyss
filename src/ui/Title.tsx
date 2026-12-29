import { classes } from '../persistence/schema'
import { useCopy, useSession } from '../app/session'
import { HeroArt } from '../renderer/heroes'
import { CLASSES } from '../engine/data'
import { Gate } from './Gate'
import { SettingsButton } from './Settings'
export function Title() {
  const t = useCopy()
  const choose = useSession((s) => s.choose)
  const slots = useSession((s) => s.slots)
  return (
    <section id="scr-title" className="screen">
      <div className="gate-frame">
        <Gate />
      </div>
      <div className="title-tools flex items-center gap-3">
        <SettingsButton />
        <button id="btn-lang" className="lang-toggle" type="button" aria-label="Язык / Language" />
      </div>
      <main className="title-box">
        <div className="eyebrow">{t('Подземелья и драконы', 'Dungeons & Dragons')} · 5e</div>
        <h1 className="title-main" data-i18n-skip="">
          {t('Склеп', 'Crypt')} <small>{t('', 'of the')}</small> {t('Бездны', 'Abyss')}
        </h1>
        <div className="title-rule">{t('Один герой. Бесконечный склеп.', 'One hero. An endless crypt.')}</div>
        <div className="rune">{t('Выберите героя', 'Choose a hero')}</div>
        <div id="slot-list">
          {classes.options.map((cls) => {
            const run = slots[cls]
            return (
              <div key={cls} className={'slot-row ' + (run ? 'filled' : '')}>
                <button className="slot-choice" onClick={() => choose?.(cls, false)}>
                  <span
                    className="medallion"
                    dangerouslySetInnerHTML={{ __html: HeroArt.portrait(cls, run?.gender === 'f') }}
                  />
                  <span className="slot-main">
                    <b>{CLASSES[cls].name}</b>
                    {run && (
                      <span className="block" data-i18n-skip="">
                        {run.name} · {t('Ур.', 'Lv.')} {run.level} {run.won ? '♛' : ''}
                      </span>
                    )}
                  </span>
                  <span className="slot-meta">
                    {run ? t('Продолжить', 'Continue') : t('Новая игра', 'New game')}
                  </span>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M1 10H17M10 4L17 10 10 16" />
                  </svg>
                </button>
                {run && (
                  <button
                    className="btn slot-re"
                    aria-label={t('Заменить', 'Replace') + ' ' + CLASSES[cls].name}
                    onClick={() => choose?.(cls, true)}
                  >
                    ↻
                  </button>
                )}
              </div>
            )
          })}
        </div>
        <div className="title-links flex justify-center items-center gap-5">
          <button id="btn-stats-title">Статистика</button>
          <span>✦</span>
          <button id="btn-rules-title">Правила</button>
        </div>
      </main>
    </section>
  )
}

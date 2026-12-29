import { useState } from 'react'
import { useSession, configure, useCopy, vault, patch } from '../app/session'
import { decode, defaults, maxBytes } from '../persistence/schema'
import { master } from '../audio/mixer'
export function SettingsButton() {
  const t = useCopy()
  return (
    <button
      className="settings-button btn"
      title={t('Настройки', 'Settings')}
      onClick={() => document.querySelector<HTMLDialogElement>('#settings')?.showModal()}
    >
      <span aria-hidden="true">⚙</span>
      <span>{t('Настройки', 'Settings')}</span>
    </button>
  )
}
function download(data: unknown) {
  const a = document.createElement('a')
  a.download = 'crypt-backup.json'
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
export function Settings() {
  const t = useCopy()
  const s = useSession((st) => st.settings)
  const title = useSession((st) => st.screen === 'scr-title')
  const warning = useSession((st) => st.warning)
  const [message, setMessage] = useState('')
  const renderer = useSession((st) => st.renderer)
  async function upload(file?: File) {
    if (!file) return
    try {
      if (file.size > maxBytes) throw Error('size')
      const data = decode(await file.text(), vault.data)
      if (!confirm(t('Заменить данные из файла?', 'Overwrite the corresponding saves with this file?')))
        return
      vault.data = data
      patch({ slots: data.slots, settings: data.settings })
      await vault.commit()
      if (!useSession.getState().warning) location.reload()
      else setMessage(t('Загружено в память.', 'Loaded into memory.'))
    } catch {
      setMessage(t('Неверные данные или файл больше 8 МБ.', 'Invalid data or file exceeds 8 MB.'))
    }
  }
  return (
    <>
      {warning && (
        <button
          className="warning"
          role="alert"
          onClick={() => document.querySelector<HTMLDialogElement>('#settings')?.showModal()}
        >
          {warning === 'invalid'
            ? t('Ошибка чтения. Доступна резервная копия.', 'Unreadable data. A backup is available.')
            : warning === 'conflict'
              ? t(
                  'Другая вкладка обновила игру. Экспортируйте изменения.',
                  'Another tab saved first. Export your changes.',
                )
              : t('Сохранения временные. Экспортируйте игру.', 'Temporary storage. Export before leaving.')}
        </button>
      )}
      <dialog id="settings" className="modal-card" aria-labelledby="prefs">
        <form method="dialog">
          <button className="modal-close" aria-label={t('Закрыть', 'Close')}>
            ✕
          </button>
        </form>
        <h2 id="prefs">{t('Настройки', 'Settings')}</h2>
        <div className="grid gap-3">
          <label>
            {t('Громкость', 'Master volume')}
            <input
              type="range"
              min="0"
              max="1"
              step=".05"
              value={s.master}
              onChange={(e) => {
                master(+e.target.value)
                configure({ master: +e.target.value })
              }}
            />
          </label>
          {(['music', 'sound'] as const).map((key) => (
            <label key={key}>
              {key === 'music' ? t('Музыка', 'Music') : t('Звук', 'Sound')}
              <input
                type="checkbox"
                checked={s[key]}
                onChange={() => document.getElementById('btn-' + key)?.click()}
              />
            </label>
          ))}
          <label>
            {t('Темп', 'Speed')}
            <select value={s.speed} onChange={(e) => configure({ speed: +e.target.value as typeof s.speed })}>
              <option value="1">1×</option>
              <option value="2.2">2.2×</option>
              <option value="0">{t('Мгновенно', 'Instant')}</option>
            </select>
          </label>
          <label>
            {t('Движение', 'Motion')}
            <select
              value={s.motion}
              onChange={(e) => configure({ motion: e.target.value as typeof s.motion })}
            >
              <option value="system">{t('Как в системе', 'System')}</option>
              <option value="on">{t('Вкл', 'On')}</option>
              <option value="off">{t('Выкл', 'Off')}</option>
            </select>
          </label>
          <label>
            {t('Графика', 'Graphics')} · {renderer}
            <select
              value={s.quality}
              onChange={(e) => configure({ quality: e.target.value as typeof s.quality })}
            >
              <option value="high">{t('Высокая · 3D', 'High · 3D')}</option>
              <option value="low">{t('Экономия · 2D', 'Low · 2D')}</option>
            </select>
          </label>
          {renderer === 'SVG' && (
            <p>{t('WebGL недоступен. Игра продолжится в SVG.', 'WebGL unavailable. Continuing with SVG.')}</p>
          )}
          <button className="btn gold" onClick={() => download(vault.data)}>
            {t('Экспорт JSON', 'Export JSON')}
          </button>
          {warning && (
            <button className="btn" onClick={() => download(vault.raw)}>
              {t('Исходные данные', 'Original data')}
            </button>
          )}
          {title ? (
            <label className="btn import">
              {t('Импорт JSON', 'Import JSON')}
              <input
                type="file"
                accept=".json"
                onChange={(e) => {
                  void upload(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </label>
          ) : (
            <p>{t('Импорт доступен на титульном экране.', 'Import is available on the title screen.')}</p>
          )}
          <button
            className="btn"
            onClick={() => {
              if (
                !confirm(
                  t(
                    'Сбросить настройки? Сохранения останутся.',
                    'Reset preferences? Your saves will stay intact.',
                  ),
                )
              )
                return
              master(defaults.master)
              if (!s.music) document.getElementById('btn-music')?.click()
              if (!s.sound) document.getElementById('btn-sound')?.click()
              configure({ ...defaults, lang: s.lang })
            }}
          >
            {t('Сбросить настройки', 'Reset preferences')}
          </button>
          <output role="status">{message}</output>
          <small>
            © 2026 671Games · {t('Все права защищены', 'All rights reserved')}
            <br />
            Living Heroes · Web 3.0
          </small>
        </div>
      </dialog>
    </>
  )
}

import { useState } from 'react'
import { useSession, configure, vault, patch } from '../app/session'
import { decode, defaults, maxBytes } from '../persistence/schema'
import { master } from '../audio/mixer'
export function SettingsButton() {
  return (
    <button
      className="settings-button btn"
      title="Настройки"
      onClick={() => document.querySelector<HTMLDialogElement>('#settings')?.showModal()}
    >
      <span aria-hidden="true">⚙</span>
      <span>Настройки</span>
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
      if (!confirm('Заменить данные из файла?')) return
      vault.data = data
      patch({ slots: data.slots, settings: data.settings })
      await vault.commit()
      if (!useSession.getState().warning) location.reload()
      else setMessage('Загружено в память.')
    } catch {
      setMessage('Неверные данные или файл больше 8 МБ.')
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
            ? 'Ошибка чтения. Доступна резервная копия.'
            : warning === 'conflict'
              ? 'Другая вкладка обновила игру. Экспортируйте изменения.'
              : 'Сохранения временные. Экспортируйте игру.'}
        </button>
      )}
      <dialog id="settings" className="modal-card" aria-labelledby="prefs">
        <form method="dialog">
          <button className="modal-close" aria-label="Закрыть">
            ✕
          </button>
        </form>
        <h2 id="prefs">Настройки</h2>
        <div className="grid gap-3">
          <label>
            Громкость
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
              {key === 'music' ? 'Музыка' : 'Звук'}
              <input
                type="checkbox"
                checked={s[key]}
                onChange={() => document.getElementById('btn-' + key)?.click()}
              />
            </label>
          ))}
          <label>
            Темп
            <select value={s.speed} onChange={(e) => configure({ speed: +e.target.value as typeof s.speed })}>
              <option value="1">1×</option>
              <option value="2.2">2.2×</option>
              <option value="0">Мгновенно</option>
            </select>
          </label>
          <label>
            Движение
            <select
              value={s.motion}
              onChange={(e) => configure({ motion: e.target.value as typeof s.motion })}
            >
              <option value="system">Как в системе</option>
              <option value="on">Вкл</option>
              <option value="off">Выкл</option>
            </select>
          </label>
          <label>
            Графика · {renderer === 'loading' ? 'Загрузка…' : renderer}
            <select
              value={s.quality}
              onChange={(e) => configure({ quality: e.target.value as typeof s.quality })}
            >
              <option value="high">Высокая · 3D</option>
              <option value="low">Экономия · 2D</option>
            </select>
          </label>
          {renderer === 'SVG' && <p>WebGL недоступен. Игра продолжится в SVG.</p>}
          <button className="btn gold" onClick={() => download(vault.data)}>
            Экспорт JSON
          </button>
          {warning && (
            <button className="btn" onClick={() => download(vault.raw)}>
              Исходные данные
            </button>
          )}
          {title ? (
            <label className="btn import">
              Импорт JSON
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
            <p>Импорт доступен на титульном экране.</p>
          )}
          <button
            className="btn"
            onClick={() => {
              if (!confirm('Сбросить настройки? Сохранения останутся.')) return
              master(defaults.master)
              if (!s.music) document.getElementById('btn-music')?.click()
              if (!s.sound) document.getElementById('btn-sound')?.click()
              configure(defaults)
            }}
          >
            Сбросить настройки
          </button>
          <output role="status">{message}</output>
          <small>
            © 2026 671Games · Все права защищены
            <br />
            Живые герои · Версия 3.0
          </small>
        </div>
      </dialog>
    </>
  )
}

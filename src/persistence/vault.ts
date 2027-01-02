import Dexie, { type Table } from 'dexie'
import { archive, classes, defaults, parseRun, type Archive } from './schema'
import type { HeroClass, GameState } from '../engine/types'
type Row = { id: string; revision: number; data: Archive }
export type Warning = 'temporary' | 'conflict' | 'invalid'
export const legacyKey = 'dnd-crypt-save-v1'
class VaultDB extends Dexie {
  declare saves: Table<Row, string>
  constructor(name: string) {
    super(name)
    this.version(1).stores({ saves: 'id' })
  }
}
export class Vault {
  db: VaultDB
  data: Archive = { version: 2, settings: { ...defaults }, slots: {}, records: {} }
  revision = 0
  raw: Record<string, string> = {}
  private queue = Promise.resolve()
  private writable = false
  private pending = 0
  onWriting?: (writing: boolean) => void
  constructor(
    private warn: (reason: Warning) => void,
    name = 'living-heroes',
  ) {
    this.db = new VaultDB(name)
  }
  private legacy(storage: Pick<Storage, 'getItem'>) {
    const read = (key: string) => {
      const raw = storage.getItem(key)
      if (raw) this.raw[key] = raw
      return raw
    }
    const settings = this.data.settings
    settings.music = read('dnd-music') !== '0'
    settings.sound = read('dnd-muted') !== '1'
    settings.logHeight = Math.max(0, parseInt(read('dnd-log-h') ?? '0') || 0)
    const rec = read('dnd-crypt-records-v1')
    if (rec)
      try {
        this.data.records = archive.parse({ ...this.data, records: JSON.parse(rec) }).records
      } catch {
        this.warn('invalid')
      }
    for (const cls of [...classes.options, null]) {
      const raw = read(cls ? legacyKey + '-' + cls : legacyKey)
      if (!raw) continue
      try {
        const run = parseRun(JSON.parse(raw))
        if (cls && run.cls !== cls) throw Error('slot')
        this.data.slots[run.cls] ??= run
      } catch {
        this.warn('invalid')
      }
    }
  }
  async open(source?: Pick<Storage, 'getItem'>) {
    let read = false
    const migrate = () => {
      read = true
      try {
        this.legacy(source ?? window.localStorage)
      } catch {
        this.warn('temporary')
      }
    }
    try {
      await this.db.transaction('rw', this.db.saves, async () => {
        const row = await this.db.saves.get('current')
        if (row) {
          this.revision = row.revision
          this.raw['current'] = JSON.stringify(row.data)
          this.data = archive.parse(row.data)
        } else {
          migrate()
          await this.db.saves.add({ id: 'current', data: this.data, revision: 0 })
        }
      })
      this.writable = true
    } catch {
      if (!read && !this.raw.current) migrate()
      this.warn('temporary')
    }
  }
  commit() {
    const data = structuredClone(this.data)
    if (++this.pending === 1) this.onWriting?.(true)
    this.queue = this.queue
      .then(async () => {
        if (!this.writable) return
        try {
          await this.db.transaction('rw', this.db.saves, async () => {
            const prior = await this.db.saves.get('current')
            if (!prior || prior.revision !== this.revision) {
              this.writable = false
              this.warn('conflict')
              return
            }
            await this.db.saves.put({ ...prior, id: 'previous' })
            await this.db.saves.put({ id: 'current', revision: this.revision + 1, data })
          })
          this.revision++
        } catch {
          this.writable = false
          this.warn('temporary')
        }
      })
      .finally(() => {
        if (--this.pending === 0) this.onWriting?.(false)
      })
    return this.queue
  }
  save(run: GameState, mode: 'start' | 'save' | 'death') {
    const cls = run.cls
    const r = (this.data.records[cls] ??= {})
    r.runs = Number(r.runs || 0) + Number(mode === 'start')
    r.deaths = Number(r.deaths || 0) + Number(mode === 'death')
    if (run.level >= Number(r.bestLevel || 0)) r.bestHero = run.name
    for (const [key, value] of Object.entries({
      bestLevel: run.level,
      bestRoom: run.room,
      bestGold: run.goldEarned,
      bestKills: run.kills,
    }))
      r[key] = Math.max(Number(r[key] || 0), value)
    Object.assign(r, { lastHero: run.name, lastLevel: run.level, lastRoom: run.room })
    if (mode === 'save') this.data.slots[cls] = structuredClone(run)
    else delete this.data.slots[cls]
    return this.commit()
  }
  clear(cls: HeroClass) {
    delete this.data.slots[cls]
    return this.commit()
  }
}

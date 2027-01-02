import 'fake-indexeddb/auto'
import { it, expect, vi } from 'vitest'
import fighter from '../fixtures/fighter.json'
import { Vault, legacyKey } from '../../src/persistence/vault'
import { parseRun, decode, maxBytes } from '../../src/persistence/schema'
const legacy = {
  getItem: (key: string) => (key === legacyKey ? JSON.stringify(fighter) : key === 'dnd-lang' ? 'en' : null),
}
it('migrates once, preserves older keys, backs up writes, and retains per-class records on death', async () => {
  const warn = vi.fn()
  const v = new Vault(warn, 'migration')
  await v.open(legacy)
  const run = parseRun(fighter)
  expect(v.data.slots.fighter).toEqual(run)
  expect(v.data.settings.lang).toBe('ru')
  expect(v.raw[legacyKey]).toEqual(JSON.stringify(fighter))
  await v.save({ ...run, cls: 'bard' }, 'save')
  await v.save(run, 'death')
  expect((await v.db.saves.get('previous'))?.data.slots.fighter).toEqual(run)
  const other = new Vault(warn, 'migration')
  await other.open(legacy)
  expect(other.data.slots.fighter).toBeUndefined()
  expect(other.data.slots.bard?.seed).toBe(run.seed)
  expect(other.data.records.fighter?.deaths).toBe(1)
  expect(warn).not.toHaveBeenCalled()
})
it('tracks overlapping save requests until the final transaction completes', async () => {
  const v = new Vault(vi.fn(), 'pending')
  await v.open(legacy)
  const writes = vi.fn()
  v.onWriting = writes
  const settings = v.commit()
  const gear = v.commit()
  await settings
  expect(writes.mock.calls).toEqual([[true]])
  await gear
  expect(writes.mock.calls).toEqual([[true], [false]])
})

it('prevents stale tabs from silently overwriting a newer expedition', async () => {
  const warn = vi.fn()
  const a = new Vault(warn, 'tabs'),
    b = new Vault(warn, 'tabs')
  await a.open(legacy)
  await b.open(legacy)
  await a.clear('fighter')
  await b.commit()
  expect(warn).toHaveBeenCalledWith('conflict')
  expect((await b.db.saves.get('current'))?.data.slots.fighter).toBeUndefined()
})
it('retains the in-memory copy if IndexedDB fails or quota is exceeded', async () => {
  const warn = vi.fn()
  const v = new Vault(warn, 'quota')
  await v.open(legacy)
  vi.spyOn(v.db.saves, 'put').mockRejectedValueOnce(new DOMException('storage', 'QuotaExceededError'))
  await v.save({ ...parseRun(fighter), gold: 700 }, 'save')
  expect(warn).toHaveBeenCalledWith('temporary')
  expect(v.data.slots.fighter?.gold).toBe(700)
  expect((await v.db.saves.get('current'))?.data.slots.fighter?.gold).toBe(fighter.gold)
})
it('retries a rolled-back migration, warning about an unreadable legacy slot', async () => {
  const warn = vi.fn()
  const v = new Vault(warn, 'interrupt')
  vi.spyOn(v.db.saves, 'add').mockRejectedValueOnce(Error('abort'))
  await v.open(legacy)
  expect(v.data.slots.fighter).toEqual(fighter)
  expect(warn).toHaveBeenCalledWith('temporary')
  const later = new Vault(warn, 'interrupt')
  await later.open({ getItem: (k) => (k.endsWith('bard') ? '{' : legacy.getItem(k)) })
  expect(warn).toHaveBeenCalledWith('invalid')
  expect(later.data.slots.fighter).toEqual(fighter)
})
it('validates plain v1 and versioned backups with size, model, phase and key checks', async () => {
  const v = new Vault(() => {}, 'import')
  await v.open(legacy)
  expect(decode(JSON.stringify(v.data), v.data)).toEqual(v.data)
  const old = { ...v.data, settings: { ...v.data.settings, lang: 'en' } }
  expect(decode(JSON.stringify(old), v.data)).toEqual(v.data)
  expect(decode(JSON.stringify(fighter), v.data).slots.fighter).toEqual(fighter)
  for (const bad of [
    '{',
    'X'.repeat(maxBytes + 1),
    '{"__proto__":{}}',
    JSON.stringify({ ...fighter, enemies: [] }),
    JSON.stringify({ ...fighter, eq: { ...fighter.eq, weapon: 100 } }),
    JSON.stringify({ ...fighter, ver: 2 }),
    JSON.stringify({ ...fighter, inv: [{ uid: 1, id: 'invalid', kind: 'weapon', plus: 0 }] }),
  ])
    expect(() => decode(bad, v.data)).toThrow()
})

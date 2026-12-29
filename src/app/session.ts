import type { CombatActions } from '../ui/combatOptions'
import { create } from 'zustand'
import { Vault, type Warning } from '../persistence/vault'
import { defaults, type Preferences } from '../persistence/schema'
import type { GameState, HeroClass } from '../engine/types'
interface Session {
  actions?: CombatActions
  settings: Preferences
  screen: string
  busy: boolean
  warning?: Warning
  renderer: 'loading' | 'WebGL' | 'Canvas' | 'SVG'
  slots: Partial<Record<HeroClass, GameState>>
  log: GameState['log']
  turns: { who: 'hero' | number; name: string; init: number; active: boolean; dead: boolean }[]
  runSummary?: string
  sheet?: Pick<GameState, 'name' | 'level' | 'cls' | 'stats' | 'hp' | 'maxHp' | 'kills' | 'xp'>
  choose?: (id: HeroClass, replace: boolean) => void
  event: string
}
export const useSession = create<Session>(() => ({
  settings: defaults,
  slots: {},
  log: [],
  turns: [],
  screen: 'scr-title',
  busy: false,
  renderer: 'loading',
  event: '',
}))
export const patch = useSession.setState
export const vault = new Vault((warning) => patch({ warning }))
export function configure(change: Partial<Preferences>) {
  const settings = { ...vault.data.settings, ...change }
  vault.data.settings = settings
  patch({ settings })
  void vault.commit()
}
export const copy = (ru: string, en: string) => (useSession.getState().settings.lang === 'ru' ? ru : en)
export function useCopy() {
  const lang = useSession((state) => state.settings.lang)
  return (ru: string, en: string) => (lang === 'en' ? en : ru)
}

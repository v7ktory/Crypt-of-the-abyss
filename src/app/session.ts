import type { RoomControls } from '../ui/roomView'
import type { PopupModel } from '../ui/popupView'
import type { HeroPanel } from '../ui/heroView'
import type { CombatActions } from '../ui/combatControls'
import { create } from 'zustand'
import { Vault, type Warning } from '../persistence/vault'
import { defaults, type Preferences } from '../persistence/schema'
import type { GameState, HeroClass } from '../engine/types'
interface Session {
  hero?: HeroPanel
  actions?: CombatActions
  popup?: PopupModel
  room?: RoomControls
  settings: Preferences
  screen: string
  busy: boolean
  warning?: Warning
  renderer: 'loading' | 'WebGL' | 'Canvas' | 'SVG'
  slots: Partial<Record<HeroClass, GameState>>
  log: GameState['log']
  turns: { who: 'hero' | number; name: string; init: number; active: boolean; dead: boolean }[]
  runSummary?: string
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

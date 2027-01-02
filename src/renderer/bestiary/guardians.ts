import type { ABYSS_BOSSES, DUNGEON_BOSSES } from '../../content/bosses'
import type { Enemy } from '../../engine/types'

type BossId = keyof typeof ABYSS_BOSSES | keyof typeof DUNGEON_BOSSES
type Entrance = 'land' | 'leap' | 'rise' | 'soar' | 'ambush' | 'march'
type Finish = 'stone' | 'frost' | 'ash' | 'soul' | 'mist'
type Stance = [body: number, head: number, arm: number, lift: number]
function guardian(tone: string, arrival: Entrance, end: Finish, stance: Stance, glyph: string) {
  return { tone, arrival, end, stance, glyph }
}
export type Guardian = ReturnType<typeof guardian>

// Углы суставов задаются в локальной системе модели. Последняя величина —
// подъём корпуса при замахе. Знак рисуется в квадрате от −16 до 16.
export const guardians = {
  ogre: guardian(
    '#ffc072',
    'land',
    'stone',
    [-5, 6, -14, 12],
    'M-13 13 0 0M-5 -3 5 -14 14 -5 3 6ZM-8 9 -12 5M1 -6 7 0',
  ),
  werewolf: guardian(
    '#f49476',
    'leap',
    'mist',
    [-8, 10, 8, -17],
    'M-8 -14Q-15 -4 -10 8L-5 -5ZM2 -15Q-6 -4 -4 13L4 -6ZM12 -10Q4 -2 2 14L13 -3Z',
  ),
  troll: guardian(
    '#b7e476',
    'rise',
    'stone',
    [-7, -4, -10, 8],
    'M0 14V-8M0 5 -11 -2 -13 -10M0 0 10 -6 11 -14M-5 -10 0 -15 5 -10 0 -5ZM-10 14 0 8 10 14',
  ),
  fire_elemental: guardian(
    '#ff913e',
    'rise',
    'ash',
    [4, -6, 16, -14],
    'M0 14Q-15 9 -11 -6L-6 -1Q-7 -10 3 -15Q1 -7 8 -2L11 -6Q16 9 0 14ZM0 12Q-5 7 1 1L4 8Z',
  ),
  fire_giant: guardian(
    '#ff642e',
    'land',
    'ash',
    [-4, 3, -17, 18],
    'M0 -15 5 -6 3 5H-3L-5 -6ZM-11 0 -8 5H8L11 0M0 5V14M-4 14H4',
  ),
  young_white_dragon: guardian(
    '#75e9ff',
    'soar',
    'frost',
    [-4, -7, 7, -10],
    'M0 -12 4 0 15 -8 11 4 4 6 0 14 -4 6 -11 4 -15 -8 -4 0ZM0 0V7',
  ),
  ancient_white_dragon: guardian(
    '#c3f6ff',
    'soar',
    'frost',
    [-7, -9, 12, 16],
    'M0 -16V16M-14 -8 14 8M-14 8 14 -8M-5 -13 0 -8 5 -13M-5 13 0 8 5 13M-14 0 -8 -5V5ZM14 0 8 -5V5Z',
  ),
  eric_pinsow: guardian(
    '#ffcf67',
    'ambush',
    'mist',
    [-9, 7, -10, -15],
    'M-12 -14 -5 -11 8 7 5 9 -10 -6ZM12 -14 5 -11 -8 7 -5 9 10 -6ZM-12 3 -2 12M12 3 2 12M-6 7 -12 14M6 7 12 14',
  ),
  nalfeshnee: guardian(
    '#ed8c9f',
    'land',
    'stone',
    [-6, 9, 10, 21],
    'M-2 9Q-14 10 -14 -5L-6 -11 -2 -6ZM2 9Q14 10 14 -5L6 -11 2 -6ZM-9 13H9',
  ),
  ice_devil: guardian(
    '#79c5ff',
    'rise',
    'frost',
    [3, -9, -18, -9],
    'M0 -15 6 -5 0 14 -6 -5ZM-5 7 -13 -4 -11 -11 -7 -8M5 7 13 -4 11 -11 7 -8',
  ),
  pit_fiend: guardian(
    '#ff563e',
    'soar',
    'ash',
    [-4, 8, -12, 14],
    'M0 15 -6 6 -14 2 -15 -10 -5 -5 0 -14 5 -5 15 -10 14 2 6 6ZM-8 -1 -3 2M8 -1 3 2',
  ),
  marilith: guardian(
    '#ffd074',
    'ambush',
    'mist',
    [5, -6, 11, -11],
    'M0 -15Q-13 -6 0 0T0 15M-4 -11 -14 -14 -9 -6M4 11 14 14 9 6M-12 9 -4 1M12 -9 4 -1',
  ),
  death_knight: guardian(
    '#65f2cf',
    'march',
    'soul',
    [-3, -6, -16, 11],
    'M-11 0V-10L-6 -5 0 -15 6 -5 11 -10V0L6 4V10L0 14 -6 10V4ZM-7 -1 -3 1M7 -1 3 1M0 8V13',
  ),
} satisfies Record<BossId, Guardian>

const keeper = guardian(
  '#dfa465',
  'leap',
  'stone',
  [-4, 5, 8, 6],
  'M-12 -8 0 -13 12 -8 9 6 0 14 -9 6ZM0 -7V8M-6 -2H6',
)
export function guardianFor(e: Pick<Enemy, 'id' | 'mini' | 'boss' | 'shadow'>) {
  if (e.shadow || (!e.boss && !e.mini)) return
  return Object.hasOwn(guardians, e.id) ? guardians[e.id as BossId] : keeper
}

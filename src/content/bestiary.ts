import { ABYSS_BOSSES, DUNGEON_BOSSES } from './bosses'
import type { HeroClass } from './classes'
import { ABYSS_ENEMIES, CLASS_MONSTERS, DUNGEON_ENEMIES, type MonsterDefinition } from './enemies'

// Порядок перечисления сохранён при разделении старого каталога.
const enemies = {
  ...DUNGEON_ENEMIES,
  ...DUNGEON_BOSSES,
  ...ABYSS_ENEMIES,
  ...ABYSS_BOSSES,
  ...CLASS_MONSTERS,
}

export type EnemyId = keyof typeof enemies
export const ENEMIES: Readonly<Record<string, MonsterDefinition>> = enemies

export const MAGIC_ENEMIES_PCT = 40
export const MAGIC_EARLY_PCT = 20
// тип урона → способность спасброска — по конвенции бестиария: огонь→ЛОВ, холод→ТЕЛ,
// некротика→ТЕЛ, психика→МДР
export const ABYSS_SPELLS = [
  { name: 'Инфернальный луч', t: 'fire', save: 'dex' },
  { name: 'Ледяные иглы', t: 'cold', save: 'con' },
  { name: 'Кража жизни', t: 'necrotic', save: 'con' },
  { name: 'Ментальный шип', t: 'psychic', save: 'wis' },
]

export const CLASS_ENEMY_PCT = 25
export const CLASS_ENEMIES: Record<HeroClass, { id: keyof typeof CLASS_MONSTERS; from: number; to: number }> =
  {
    fighter: { id: 'rustedbaron', from: 6, to: 13 }, // контр: resist рубящему + оцепеняющий удар
    paladin: { id: 'erarkh', from: 6, to: 13 }, // контр: resist дробящему + анафема/гимн
    rogue: { id: 'padalshchik', from: 1, to: 6 }, // добыча: vuln колющему (рапира/лук), слабая
    bard: { id: 'sirena', from: 4, to: 9 }, // добыча: vuln психика/гром (заклинания барда)
    sorcerer: { id: 'ashworm', from: 4, to: 10 }, // добыча: vuln огонь (заклинания чародея)
  }

// вид твари для свойств «Истребитель» (оружие бьёт демонов/нежить/драконов вдвое больнее):
// у новых врагов etype записан в карточке, для старых — этой таблицей (24 записи)
export const ETYPES: Record<string, string> = {
  rat: 'beast',
  kobold: 'humanoid',
  bandit: 'humanoid',
  skeleton: 'undead',
  zombie: 'undead',
  goblin: 'humanoid',
  orc: 'humanoid',
  hobgoblin: 'humanoid',
  ghoul: 'undead',
  harpy: 'monstrosity',
  anaconda: 'beast',
  specter: 'undead',
  erinni: 'monstrosity',
  ghast: 'undead',
  mummy: 'undead',
  basilisk: 'monstrosity',
  troll: 'giant',
  fire_elemental: 'elemental',
  ogre: 'giant',
  werewolf: 'humanoid',
  young_white_dragon: 'dragon',
  ancient_white_dragon: 'dragon',
  fire_giant: 'giant',
  eric_pinsow: 'humanoid',
}

export const SILENT_ETY: Record<string, number> = { beast: 1, undead: 1 }

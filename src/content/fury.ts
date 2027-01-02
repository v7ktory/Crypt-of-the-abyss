import type { ABYSS_BOSSES, DUNGEON_BOSSES } from './bosses'

type BossId = keyof typeof ABYSS_BOSSES | keyof typeof DUNGEON_BOSSES

// Индекс задаёт оружие, его анимацию и длину серии. Усиление получает только первый удар.
export const FURY = {
  ogre: { name: 'Раскол земли', index: 0, damage: 2, type: 'bludgeoning' },
  werewolf: { name: 'Кровавый росчерк', index: 0, damage: 2, type: 'slashing' },
  troll: { name: 'Камнедробитель', index: 1, damage: 3, type: 'bludgeoning' },
  fire_elemental: { name: 'Вспышка горнила', index: 0, damage: 3, type: 'fire' },
  fire_giant: { name: 'Пылающий разлом', index: 0, damage: 4, type: 'fire' },
  young_white_dragon: { name: 'Ледяная хватка', index: 0, damage: 4, type: 'cold' },
  ancient_white_dragon: { name: 'Хвост метели', index: 2, damage: 6, type: 'cold' },
  eric_pinsow: { name: 'Веер лезвий', index: 1, damage: 3, type: 'piercing' },
  nalfeshnee: { name: 'Громовой топот', index: 1, damage: 4, type: 'thunder' },
  ice_devil: { name: 'Когти стужи', index: 0, damage: 4, type: 'cold' },
  pit_fiend: { name: 'Клеймо преисподней', index: 0, damage: 5, type: 'fire' },
  marilith: { name: 'Пляска шести клинков', index: 0, damage: 4, type: 'slashing' },
  death_knight: { name: 'Жатва душ', index: 0, damage: 5, type: 'necrotic' },
} satisfies Record<BossId, { name: string; index: number; damage: number; type: string }>
export type FuryMove = (typeof FURY)[BossId]

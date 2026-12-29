// ─── оружие ───
// finesse: ЛОВ вместо СИЛ; ranged: ЛОВ; twohand: две руки; versatile: длинный меч двумя руками.
export type WeaponDefinition = {
  name: string
  dmg: string
  t: string
  finesse?: number
  price: number
  tier: number
  versatile?: string
  twohand?: number
  ranged?: number
  spell?: number
}

const weapons = {
  dagger: { name: 'Кинжал', dmg: '1d4', t: 'piercing', finesse: 1, price: 2, tier: 0 },
  rapier: { name: 'Рапира', dmg: '1d8', t: 'piercing', finesse: 1, price: 25, tier: 1 },
  battleaxe: { name: 'Боевой топор', dmg: '1d8', t: 'slashing', versatile: '1d10', price: 10, tier: 0 },
  longsword: { name: 'Длинный меч', dmg: '1d8', t: 'slashing', versatile: '1d10', price: 15, tier: 0 },
  warhammer: { name: 'Боевой молот', dmg: '1d10', t: 'bludgeoning', versatile: '1d12', price: 15, tier: 1 },
  greataxe: { name: 'Секира', dmg: '1d12', t: 'slashing', twohand: 1, price: 30, tier: 1 },
  shortbow: { name: 'Короткий лук', dmg: '1d6', t: 'piercing', ranged: 1, price: 25, tier: 0 },
  longbow: { name: 'Длинный лук', dmg: '1d8', t: 'piercing', ranged: 1, price: 50, tier: 1 },
  staff: { name: 'Посох', dmg: '1d6', t: 'bludgeoning', versatile: '1d8', price: 2, tier: 1, spell: 1 },
  scepter: { name: 'Жезл', dmg: '1d6', t: 'bludgeoning', price: 40, tier: 2, spell: 1 },
  abyss_scepter: { name: 'Жезл Бездны', dmg: '1d8', t: 'bludgeoning', price: 150, tier: 3, spell: 1 },
} satisfies Record<string, WeaponDefinition>

export type WeaponId = keyof typeof weapons
export const WEAPONS: Readonly<Record<string, WeaponDefinition>> = weapons

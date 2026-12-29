// ─── броня ───
// base: базовый КД; dex: добавляется ЛОВ; dexmax: предел добавки ЛОВ;
// cat: категория (лёгкая/средняя/тяжёлая) — профиции классов и черт брони.
export type ArmorDefinition = {
  name: string
  base: number
  dex: number
  price: number
  tier: number
  cat: 'light' | 'medium' | 'heavy'
  dexmax?: number
}

const armors = {
  leather: { name: 'Кожаный доспех', base: 11, dex: 1, price: 10, tier: 0, cat: 'light' },
  studded: { name: 'Проволочный доспех', base: 12, dex: 1, price: 45, tier: 0, cat: 'light' },
  scale: { name: 'Чешуйчатый доспех', base: 14, dex: 1, dexmax: 5, price: 50, tier: 1, cat: 'medium' },
  chainmail: { name: 'Кольчуга', base: 16, dex: 0, price: 75, tier: 1, cat: 'medium' },
  plate: { name: 'Латы', base: 18, dex: 0, price: 300, tier: 3, cat: 'heavy' },
} satisfies Record<string, ArmorDefinition>

export type ArmorId = keyof typeof armors
export const ARMORS: Readonly<Record<string, ArmorDefinition>> = armors

// ─── щиты и прочее (экипируется на куклу героя) ───
export type ShieldDefinition = { name: string; ac: number; price: number; tier: number }

const shields = {
  shield: { name: 'Щит', ac: 2, price: 10, tier: 0 },
} satisfies Record<string, ShieldDefinition>

export type ShieldId = keyof typeof shields
export const SHIELDS: Readonly<Record<string, ShieldDefinition>> = shields
export const ODDMENTS: Record<
  string,
  { name: string; slot: string; ac: number; price: number; tier: number; saves?: number }
> = {
  cloak: { name: 'Дорожный плащ', slot: 'cloak', ac: 1, price: 15, tier: 0 },
  ringprot: { name: 'Кольцо защиты', slot: 'ring', ac: 1, saves: 1, price: 150, tier: 2 },
}

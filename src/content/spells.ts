// ─── заклинания (игровая выборка из списка 5e) ───
// act: действие; target: enemy | self | allEnemies; save: {ab, half};
// heal: строка кости с @cha; conc: длительность в раундах; eff: эффекты.
export type SpellDefinition = {
  name: string
  lvl: 0 | 1 | 2 | 3
  act: 'action' | 'bonus' | 'reaction'
  target: 'enemy' | 'self' | 'allEnemies'
  attack?: string
  dmg?: { d: string; t: string }
  desc: string
  save?: { ab: string; half?: number }
  eff?: {
    enemyAdv?: number
    enemyDisadvNext?: number
    bless?: number
    acBonus?: number
    favor?: number
    shieldBuff?: number
    images?: number
    mistyFlee?: number
    enemyParalyze?: number
    invis?: number
    fireShield?: number
  }
  heal?: string
  conc?: number
}

const spells = {
  firebolt: {
    name: 'Огненный снаряд',
    lvl: 0,
    act: 'action',
    target: 'enemy',
    attack: 'cha',
    dmg: { d: '1d10', t: 'fire' },
    desc: 'Дальная атака заклинанием: 1d10 + ХАР урона огнём.',
  },
  viciousmockery: {
    name: 'Злая насмешка',
    lvl: 0,
    act: 'action',
    target: 'enemy',
    save: { ab: 'wis' },
    dmg: { d: '1d4', t: 'psychic' },
    eff: { enemyDisadvNext: 1 },
    desc: 'Спасбросок МДР: 1d4 + ХАР психической урона, и следующая атака врага — с помехой.',
  },
  healingword: {
    name: 'Лечащее слово',
    lvl: 1,
    act: 'bonus',
    target: 'self',
    heal: '1d4+@cha',
    desc: 'Бонусным действием: восстановите 1d4 + модификатор ХАР хитов.',
  },
  curewounds: {
    name: 'Лечение ран',
    lvl: 1,
    act: 'action',
    target: 'self',
    heal: '1d8+@cha',
    desc: 'Восстановите 1d8 + модификатор ХАР хитов.',
  },
  dissonantwhispers: {
    name: 'Диссонантный шёпот',
    lvl: 1,
    act: 'action',
    target: 'enemy',
    save: { ab: 'wis', half: 1 },
    dmg: { d: '3d6', t: 'psychic' },
    desc: 'Спасбросок МДР: 3d6 + ХАР психической урона (половина при успехе).',
  },
  bless: {
    name: 'Благословение',
    lvl: 1,
    act: 'action',
    target: 'self',
    conc: 10,
    eff: { bless: 10 },
    desc: 'На 1 минуту: +1d4 к броскам атаки и спасброскам.',
  },
  shieldoffaith: {
    name: 'Щит веры',
    lvl: 1,
    act: 'action',
    target: 'self',
    conc: 10,
    eff: { acBonus: 2 },
    desc: 'На 1 минуту: +2 к КД.',
  },
  divinefavor: {
    name: 'Божественная благодать',
    lvl: 1,
    act: 'action',
    target: 'self',
    conc: 10,
    eff: { favor: 10 },
    desc: 'На 1 минуту: атаки оружием наносят +1d4 урона излучением.',
  },
  shield: {
    name: 'Щит',
    lvl: 1,
    act: 'bonus',
    target: 'self',
    eff: { shieldBuff: 1 },
    desc: 'Бонусным действием: +2 к КД до конца боя. Тратит ячейку 1-го круга, основное действие остаётся (например, атака).',
  },
  burninghands: {
    name: 'Огненные ладони',
    lvl: 1,
    act: 'action',
    target: 'allEnemies',
    save: { ab: 'dex', half: 1 },
    dmg: { d: '3d6', t: 'fire' },
    desc: 'Все враги: спасбросок ЛОВ, 3d6 + ХАР урона огнём (половина при успехе).',
  },
  shatter: {
    name: 'Дребезги',
    lvl: 2,
    act: 'action',
    target: 'allEnemies',
    save: { ab: 'con', half: 1 },
    dmg: { d: '3d6', t: 'thunder' },
    desc: 'Все враги: спасбросок ТЕЛ, 3d6 + ХАР урона громом (половина при успехе).',
  },
  mirrorimage: {
    name: 'Отражения',
    lvl: 2,
    act: 'action',
    target: 'self',
    eff: { images: 3 },
    desc: 'Три иллюзорных двойника: на 1 минуту каждый третий удар врага попадает в двойника (промах).',
  },
  mistystep: {
    name: 'Туманный шаг',
    lvl: 2,
    act: 'bonus',
    target: 'self',
    eff: { mistyFlee: 1 },
    desc: 'Бонусным действием: гарантированный побег в предыдущую комнату — без проверки. Твари ждут возвращения с теми же ранами. Не работает в первой комнате и в секции трёх дверей.',
  },
  abysschains: {
    name: 'Оковы бездны',
    lvl: 2,
    act: 'action',
    target: 'enemy',
    eff: { enemyParalyze: 1 },
    desc: 'Оковы, рождённые в бездне: один враг парализован и теряет следующий ход. Без спасброска.',
  },
  invisibility: {
    name: 'Невидимость',
    lvl: 2,
    act: 'action',
    target: 'self',
    conc: 10,
    eff: { invis: 10 },
    desc: 'На 1 минуту: атаки врагов по вам — с помехой.',
  },
  flameshield: {
    name: 'Огненный щит',
    lvl: 3,
    act: 'action',
    target: 'self',
    conc: 10,
    eff: { fireShield: 10 },
    desc: 'На 1 минуту: пламя опоясывает вас — сопротивление урону холодом, а враг, попавший по вам в ближнем бою, получает 2d6 урона огнём.',
  },
  fireball: {
    name: 'Огненный шар',
    lvl: 3,
    act: 'action',
    target: 'allEnemies',
    save: { ab: 'dex', half: 1 },
    dmg: { d: '8d6', t: 'fire' },
    desc: 'Все враги: спасбросок ЛОВ, 8d6 + ХАР урона огнём (половина при успехе).',
  },
} satisfies Record<string, SpellDefinition>

export type SpellId = keyof typeof spells
// Идентификаторы команд и старых сохранений приходят как строки.
export const SPELLS: Readonly<Record<string, SpellDefinition>> = spells

// ─── свитки: читаются действием, творят своё заклинание без ячеек и без знания
// класса; сгорают при прочтении. Дают доступ к магии тем, кто его не знает. ───
export const SCROLLS: Record<string, { name: string; spell: SpellId; price: number; tier: number }> = {
  scrollcure: { name: 'Свиток «Лечение ран»', spell: 'curewounds', price: 60, tier: 0 },
  scrollshatter: { name: 'Свиток «Дребезги»', spell: 'shatter', price: 130, tier: 1 },
  scrollfireball: { name: 'Свиток «Огненный шар»', spell: 'fireball', price: 220, tier: 2 },
}

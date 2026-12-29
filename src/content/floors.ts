import type { EnemyId } from './bestiary'

// ─── этажи подземелья ───
// roster — обычные враги этажа; n — диапазон числа врагов в бою;
// mult применяется к хитам/урону врагов с 4-го этажа (разломы и Бездна глубже).
export const FLOORS: Array<{
  name: string
  tint: string
  accent: string
  roster: EnemyId[]
  boss: EnemyId
  n: [number, number]
  desc: string
}> = [
  {
    name: 'Костяной склеп',
    tint: '#2a2015',
    accent: '#c98f3c',
    roster: ['rat', 'kobold', 'bandit', 'skeleton', 'zombie', 'goblin'],
    boss: 'ogre',
    n: [1, 2],
    desc: 'Костяные ниши и мерцание гнилостных факелов.',
  },
  {
    name: 'Чумные ходы',
    tint: '#18231a',
    accent: '#8fae5a',
    roster: ['orc', 'hobgoblin', 'ghoul', 'harpy', 'anaconda'],
    boss: 'werewolf',
    n: [1, 2],
    desc: 'Вонь болот и скрежет когтей.',
  },
  {
    name: 'Кровавый собор',
    tint: '#261114',
    accent: '#b05252',
    roster: ['specter', 'erinni', 'ghast', 'mummy', 'basilisk'],
    boss: 'troll',
    n: [1, 2],
    desc: 'Разбитые окна, алтарь из копоти, кающиеся грешники.',
  },
  {
    name: 'Пепельная бездна',
    tint: '#261510',
    accent: '#d4702a',
    roster: ['fire_elemental', 'mummy', 'ghast', 'basilisk', 'troll'],
    boss: 'fire_elemental',
    n: [1, 2],
    desc: 'Тепло расколотой земли и гарь из трещин.',
  },
  {
    name: 'Обсидиановые глубины',
    tint: '#191420',
    accent: '#9a79d8',
    roster: ['fire_elemental', 'mummy', 'ghast', 'basilisk', 'troll'],
    boss: 'fire_giant',
    n: [1, 2],
    desc: 'Зеркальная обсидиановая порода и жар из глубинных трещин.',
  },
  {
    name: 'Ледяные катакомбы',
    tint: '#141c26',
    accent: '#7fb2d8',
    roster: ['specter', 'erinni', 'ghast', 'mummy', 'basilisk'],
    boss: 'fire_elemental',
    n: [1, 2],
    desc: 'Мёртвая тишина; иней покрывает лица павших.',
  },
  {
    name: 'Гнилые топи',
    tint: '#1a1f14',
    accent: '#7a8f4a',
    roster: ['anaconda', 'ghoul', 'erinni', 'specter', 'ghast'],
    boss: 'troll',
    n: [1, 2],
    desc: 'Чёрная вода, ил и скрип тростника над болотом.',
  },
  {
    name: 'Врата логова',
    tint: '#1c1a18',
    accent: '#b8a888',
    roster: ['basilisk', 'mummy', 'ghast', 'troll', 'specter'],
    boss: 'fire_elemental',
    n: [1, 2],
    desc: 'Костяные врата. Отсюда тянет морозом и гарью.',
  },
  {
    name: 'Ледяной бастион',
    tint: '#141a26',
    accent: '#a8d8f0',
    roster: ['specter', 'ghast', 'mummy', 'basilisk', 'erinni'],
    boss: 'fire_giant',
    n: [1, 2],
    desc: 'У последнего порога логова лёд плавится от жара великана.',
  },
  {
    name: 'Ледяное логово',
    tint: '#0e1a24',
    accent: '#8fc8e8',
    roster: ['specter', 'ghast', 'mummy', 'basilisk', 'erinni'],
    boss: 'young_white_dragon',
    n: [1, 2],
    desc: 'Залы, выточенные во льду. Эхо шагов звучит как рёв.',
  },
  {
    name: 'Ующий овраг',
    tint: '#141018',
    accent: '#9a7ab0',
    roster: ['ghoul', 'erinni', 'specter', 'ghast', 'basilisk'],
    boss: 'troll',
    n: [1, 2],
    desc: 'Ветер во рву поёт имена тех, кто не поднялся.',
  },
  {
    name: 'Базальтовый переход',
    tint: '#161310',
    accent: '#c08a4a',
    roster: ['mummy', 'ghast', 'basilisk', 'specter', 'erinni'],
    boss: 'fire_elemental',
    n: [1, 2],
    desc: 'Тёплые трещины в базальте; здесь заканчивается лёд.',
  },
  {
    name: 'Тлеющий уступ',
    tint: '#1c1110',
    accent: '#d4622a',
    roster: ['fire_elemental', 'troll', 'basilisk', 'erinni', 'mummy'],
    boss: 'fire_giant',
    n: [1, 2],
    desc: 'Пепел под ногами и гарь: великан прошёл недавно.',
  },
  {
    name: 'Последний порог',
    tint: '#10161e',
    accent: '#b8c8d8',
    roster: ['troll', 'fire_elemental', 'ghast', 'mummy', 'specter', 'basilisk'],
    boss: 'troll',
    n: [1, 2],
    desc: 'За этими вратами слышен только ветер — и дыхание Древнего.',
  },
  {
    name: 'Логово Белого Дракона',
    tint: '#101826',
    accent: '#a8d8f0',
    roster: ['specter', 'ghast', 'mummy', 'basilisk', 'erinni'],
    boss: 'ancient_white_dragon',
    n: [1, 2],
    desc: 'Ледяной зал под куполом из инея. Здесь правит Древний.',
  },
]
export const ABYSS_BANDS: Array<{
  from: number
  to: number
  roster: EnemyId[]
  bosses: EnemyId[]
}> = [
  {
    from: 16,
    to: 22,
    roster: [
      'fire_elemental',
      'young_white_dragon',
      'troll',
      'mummy',
      'ghast',
      'basilisk',
      'vrock',
      'hezrou',
      'cornugon',
    ],
    bosses: ['fire_giant', 'young_white_dragon', 'troll'],
  },
  {
    from: 23,
    to: 29,
    roster: [
      'fire_elemental',
      'young_white_dragon',
      'troll',
      'mummy',
      'ghast',
      'basilisk',
      'vrock',
      'hezrou',
      'cornugon',
      'glabrezu',
      'nalfeshnee',
      'ice_devil',
    ],
    bosses: ['fire_giant', 'nalfeshnee', 'ice_devil', 'young_white_dragon'],
  },
  {
    from: 30,
    to: 9999,
    roster: [
      'fire_elemental',
      'young_white_dragon',
      'troll',
      'mummy',
      'ghast',
      'basilisk',
      'vrock',
      'hezrou',
      'cornugon',
      'glabrezu',
      'nalfeshnee',
      'ice_devil',
      'marilith',
      'death_knight',
      'pit_fiend',
    ],
    bosses: ['marilith', 'death_knight', 'pit_fiend', 'young_white_dragon'],
  },
]
export const ABYSS = { name: 'Бездна', n: [1, 2] } // имя/размер боя для этажей 16+ (как было)

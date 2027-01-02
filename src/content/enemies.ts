// ─── бестиарий (стат-блоки Monster Manual 5e, слегка адаптированы под игру) ───
// attacks[].count — число атак мультиатаки; onHit.save — спасбросок игрока.
export type MonsterDefinition = {
  name: string
  cr: string
  xp: number
  ac: number
  hp: number
  init: number
  attacks: Array<{
    name: string
    bonus: number
    dmg: string
    t: string
    onHit?: {
      save: { ab: string; dc: number }
      extra?: { d: string; t: string }
      note: string
      effect?: 'paralysis' | 'poisoned' | 'curse'
      dur?: number
      cname?: string
    }
    ranged?: number | boolean
    count?: number
    extra?: { d: string; t: string; note: string }
  }>
  sprite: string
  size: number
  gold: [number, number]
  tier: number
  traits: Array<string>
  pack?: number
  vuln?: Array<string>
  special?: Array<{
    type: 'regen' | 'breath' | 'song' | 'gaze' | 'fortitude' | 'dirtytrick' | 'cry'
    name?: string
    dc?: number
    save?: string
    once?: number
    note?: string
    cd?: number
    amt?: number
    dmg?: string
    t?: string
    recharge?: Array<number>
    healSelf?: number
  }>
  nameKind?: string
  boss?: number
  lucky?: number
  etype?: string
  immune?: Array<string>
  hellfire?: number
  resist?: Array<string>
}

export const DUNGEON_ENEMIES = {
  rat: {
    name: 'Крыса гигантская',
    cr: '1/4',
    xp: 50,
    ac: 10,
    hp: 7,
    init: 2,
    attacks: [
      {
        name: 'Укус',
        bonus: 4,
        dmg: '1d4+2',
        t: 'piercing',
        onHit: {
          save: { ab: 'con', dc: 11 },
          extra: { d: '1d4', t: 'poison' },
          note: 'Яд: при провале спасброска ТЕЛ ещё 1d4 урона ядом',
        },
      },
    ],
    sprite: 'rat',
    size: 0.8,
    gold: [1, 4],
    tier: 1,
    traits: ['CR 1/4 · Ядовитый укус (спасбросок ТЕЛ)'],
  },
  kobold: {
    name: 'Кобольд',
    cr: '1/8',
    xp: 25,
    ac: 9,
    hp: 5,
    init: 2,
    attacks: [{ name: 'Укус', bonus: 2, dmg: '1d4', t: 'piercing' }],
    pack: 1,
    sprite: 'kobold',
    size: 0.75,
    gold: [1, 4],
    tier: 1,
    traits: ['CR 1/8 · Стая: преимущество, пока жив хотя бы один союзник'],
  },
  bandit: {
    name: 'Бандит',
    cr: '1/8',
    xp: 25,
    ac: 10,
    hp: 11,
    init: 1,
    attacks: [
      { name: 'Скимитар', bonus: 3, dmg: '1d6+1', t: 'slashing' },
      { name: 'Лёгкий арбалет', bonus: 3, dmg: '1d8+1', t: 'piercing', ranged: 1 },
    ],
    sprite: 'bandit',
    size: 1,
    gold: [3, 8],
    tier: 1,
    traits: ['CR 1/8 · Бывший наёмник'],
  },
  skeleton: {
    name: 'Скелет',
    cr: '1/4',
    xp: 50,
    ac: 10,
    hp: 13,
    init: 2,
    attacks: [
      { name: 'Короткий меч', bonus: 4, dmg: '1d6+2', t: 'piercing' },
      { name: 'Короткий лук', bonus: 4, dmg: '1d6+2', t: 'piercing', ranged: 1 },
    ],
    vuln: ['bludgeoning'],
    sprite: 'skeleton',
    size: 1,
    gold: [2, 6],
    tier: 1,
    traits: ['CR 1/4 · Уязвимость к дробящему урону'],
  },
  zombie: {
    name: 'Зомби',
    cr: '1/4',
    xp: 50,
    ac: 8,
    hp: 22,
    init: -1,
    attacks: [{ name: 'Удар', bonus: 2, dmg: '1d6+1', t: 'bludgeoning' }],
    special: [{ type: 'fortitude' }],
    sprite: 'zombie',
    size: 1,
    gold: [2, 6],
    tier: 1,
    traits: [
      'CR 1/4 · Стойкость нежити: при 0 хитов спасбросок ТЕЛ (5 + полученный урон), чтобы остаться на 1 хите',
    ],
  },
  goblin: {
    name: 'Гоблин',
    cr: '1/4',
    xp: 50,
    ac: 11,
    hp: 7,
    init: 2,
    attacks: [
      { name: 'Скимитар', bonus: 4, dmg: '1d6+2', t: 'slashing' },
      { name: 'Короткий лук', bonus: 4, dmg: '1d6+2', t: 'piercing', ranged: 1 },
    ],
    sprite: 'goblin',
    size: 0.8,
    gold: [3, 8],
    tier: 1,
    traits: ['CR 1/4 · Ловкач'],
  },
  orc: {
    name: 'Орк',
    cr: '1/2',
    xp: 100,
    ac: 11,
    hp: 15,
    init: 1,
    attacks: [{ name: 'Секира', bonus: 5, dmg: '1d12+3', t: 'slashing' }],
    sprite: 'orc',
    size: 1.1,
    gold: [4, 10],
    tier: 2,
    traits: ['CR 1/2 · Агрессивный берсерк'],
  },
  hobgoblin: {
    name: 'Хобгоблин',
    cr: '1/2',
    xp: 100,
    ac: 12,
    hp: 18,
    init: 2,
    attacks: [{ name: 'Длинный меч', bonus: 3, dmg: '1d8+1', t: 'slashing' }],
    sprite: 'hobgoblin',
    size: 1,
    gold: [4, 10],
    tier: 2,
    traits: ['CR 1/2 · Дисциплинированный воин в кольчуге'],
  },
  ghoul: {
    name: 'Гуль',
    cr: '1',
    xp: 200,
    ac: 10,
    hp: 22,
    init: 2,
    attacks: [
      {
        name: 'Когти',
        bonus: 4,
        dmg: '1d4+2',
        t: 'slashing',
        count: 2,
        onHit: {
          save: { ab: 'con', dc: 11 },
          effect: 'paralysis',
          dur: 1,
          note: 'При провале спасброска ТЕЛ — парализован на ход',
        },
      },
    ],
    sprite: 'ghoul',
    size: 1,
    gold: [5, 12],
    tier: 2,
    traits: ['CR 1 · Парализующие когти (спасбросок ТЕЛ)'],
  },
  harpy: {
    name: 'Гарпия',
    cr: '1',
    xp: 200,
    ac: 10,
    hp: 38,
    init: 2,
    attacks: [{ name: 'Когти', bonus: 5, dmg: '1d4+3', t: 'slashing', count: 2 }],
    special: [
      {
        type: 'song',
        name: 'Завораживающая песня',
        dc: 11,
        save: 'wis',
        once: 1,
        note: 'Раз за бой: спасбросок МДР или вы очарованы и пропускаете следующий ход',
      },
    ],
    sprite: 'harpy',
    size: 1.05,
    gold: [5, 12],
    tier: 2,
    traits: ['CR 1 · Песня очаровывает раз за бой'],
  },
  anaconda: {
    name: 'Анаконда',
    cr: '1',
    xp: 200,
    ac: 11,
    hp: 30,
    init: 3,
    attacks: [{ name: 'Укус', bonus: 4, dmg: '1d10+4', t: 'piercing' }],
    sprite: 'anaconda',
    size: 1.3,
    gold: [5, 12],
    tier: 2,
    traits: ['CR 1 · Мощный удав'],
  },
  specter: {
    name: 'Призрак',
    cr: '1',
    xp: 200,
    ac: 11,
    hp: 22,
    init: 3,
    attacks: [{ name: 'Вытягивание жизни', bonus: 4, dmg: '3d6+2', t: 'necrotic' }],
    sprite: 'specter',
    size: 1,
    gold: [5, 12],
    tier: 2,
    traits: ['CR 1 · Некротическое вытягивание жизни'],
  },
  erinni: {
    name: 'Эриния',
    cr: '2',
    xp: 450,
    ac: 11,
    hp: 22,
    init: 3,
    attacks: [
      {
        name: 'Жало',
        bonus: 5,
        dmg: '1d4+4',
        t: 'poison',
        onHit: {
          save: { ab: 'con', dc: 12 },
          effect: 'poisoned',
          dur: 2,
          note: 'При провале спасброска ТЕЛ — отравлены: −2 к атакам на 2 хода',
        },
      },
    ],
    sprite: 'erinni',
    size: 0.95,
    gold: [8, 18],
    tier: 3,
    traits: ['CR 2 · Ядовитое жало (спасбросок ТЕЛ)'],
  },
  ghast: {
    name: 'Гуль-трупоед',
    cr: '2',
    xp: 450,
    ac: 12,
    hp: 39,
    init: 2,
    attacks: [
      {
        name: 'Когти',
        bonus: 4,
        dmg: '1d6+2',
        t: 'slashing',
        count: 2,
        onHit: {
          save: { ab: 'con', dc: 11 },
          effect: 'paralysis',
          dur: 1,
          note: 'При провале спасброска ТЕЛ — парализован на ход',
        },
      },
    ],
    sprite: 'ghast',
    size: 1.05,
    gold: [8, 18],
    tier: 3,
    traits: ['CR 2 · Парализующие когти (спасбросок ТЕЛ)'],
  },
  mummy: {
    name: 'Мумия',
    cr: '3',
    xp: 700,
    ac: 11,
    hp: 58,
    init: -1,
    attacks: [
      {
        name: 'Гнилостный удар',
        bonus: 5,
        dmg: '2d8+3',
        t: 'necrotic',
        onHit: {
          save: { ab: 'con', dc: 12 },
          effect: 'curse',
          dur: 10,
          note: 'Проклятие гнили: при провале спасброска ТЕЛ — −2 к атакам и спасброскам на 1 минуту',
        },
      },
    ],
    sprite: 'mummy',
    size: 1.1,
    gold: [10, 22],
    tier: 3,
    traits: ['CR 3 · Проклятие гнили (спасбросок ТЕЛ)'],
  },
  basilisk: {
    name: 'Василиск',
    cr: '3',
    xp: 700,
    ac: 12,
    hp: 45,
    init: 1,
    attacks: [{ name: 'Укус', bonus: 4, dmg: '1d8+2', t: 'piercing' }],
    special: [
      {
        type: 'gaze',
        name: 'Каменный взгляд',
        dc: 12,
        save: 'con',
        cd: 2,
        note: 'Каждый второй ход: спасбросок ТЕЛ или скованность на 1 ход (не чаще раза за бой)',
      },
    ],
    sprite: 'basilisk',
    size: 1,
    gold: [10, 22],
    tier: 3,
    traits: ['CR 3 · Каменный взгляд: скованность на ход (раз за бой)'],
  },
} satisfies Record<string, MonsterDefinition>

export const ABYSS_ENEMIES = {
  vrock: {
    name: 'Врок',
    cr: '6',
    xp: 1900,
    ac: 18,
    hp: 132,
    init: 2,
    etype: 'demon',
    attacks: [
      {
        name: 'Когти',
        bonus: 6,
        dmg: '1d10+4',
        t: 'slashing',
        count: 2,
        onHit: {
          save: { ab: 'con', dc: 13 },
          effect: 'poisoned',
          dur: 2,
          note: 'Споры: при провале спасброска ТЕЛ — отравлен: −2 к атакам на 2 хода',
        },
      },
    ],
    special: [
      {
        type: 'cry',
        name: 'Ошеломляющий крик',
        dc: 14,
        save: 'con',
        recharge: [5, 6],
        note: 'Перезарядка 5–6: спасбросок ТЕЛ или скован на ход (не чаще раза за бой)',
      },
    ],
    sprite: 'vrock',
    size: 1.4,
    gold: [30, 70],
    tier: 4,
    nameKind: 'demon',
    traits: ['CR 6 · Ошеломляющий крик (спасбросок ТЕЛ, перезарядка 5–6) · Ядовитые когти'],
  },
  hezrou: {
    name: 'Хезроу',
    cr: '7',
    xp: 2200,
    ac: 16,
    hp: 136,
    init: 0,
    etype: 'demon',
    attacks: [
      {
        name: 'Укус',
        bonus: 8,
        dmg: '2d10+5',
        t: 'piercing',
        onHit: {
          save: { ab: 'con', dc: 13 },
          effect: 'poisoned',
          dur: 2,
          note: 'Зловоние: при провале спасброска ТЕЛ — отравлен: −2 к атакам на 2 хода',
        },
      },
      { name: 'Когти', bonus: 8, dmg: '2d6+5', t: 'slashing', count: 2 },
    ],
    sprite: 'hezrou',
    size: 1.6,
    gold: [35, 80],
    tier: 4,
    nameKind: 'demon',
    traits: ['CR 7 · Зловоние (спасбросок ТЕЛ) · Мультиатака: укус и две когтяные рассечения'],
  },
  cornugon: {
    name: 'Корнагон',
    cr: '6',
    xp: 2000,
    ac: 16,
    hp: 148,
    init: 2,
    etype: 'devil',
    attacks: [{ name: 'Адские когти', bonus: 7, dmg: '1d10+4', t: 'slashing', count: 2 }],
    sprite: 'cornugon',
    size: 1.5,
    gold: [30, 75],
    tier: 4,
    nameKind: 'devil',
    traits: ['CR ≈6 · Мультиатака: два удара адскими когтями'],
  },
  glabrezu: {
    name: 'Глабрезу',
    cr: '9',
    xp: 2800,
    ac: 17,
    hp: 157,
    init: 2,
    etype: 'demon',
    attacks: [{ name: 'Панцирь-клешня', bonus: 9, dmg: '2d6+5', t: 'slashing', count: 2 }],
    special: [
      {
        type: 'dirtytrick',
        name: 'Кража силы',
        dc: 15,
        save: 'con',
        recharge: [5, 6],
        note: 'Перезарядка 5–6: демон вытягивает вашу силу — спасбросок ТЕЛ или скован на ход (не чаще раза за бой)',
      },
    ],
    sprite: 'glabrezu',
    size: 1.8,
    gold: [50, 110],
    tier: 4,
    nameKind: 'demon',
    traits: ['CR 9 · Кража силы (спасбросок ТЕЛ, перезарядка 5–6) · Клешни-мультиатака'],
  },
} satisfies Record<string, MonsterDefinition>

export const CLASS_MONSTERS = {
  // ─── Классовые враги (v=20261214l — см. CLASS_ENEMIES в bestiary.ts) ───
  // «Добыча» слабая и уязвима к урону класса (убивается в 1–2 попадания — меньше attrition
  // боёв); «контр» живучий и с сопротивлением оружию класса. Статы — допробные; финальная
  // калибровка по probe-classhunt + симам (early/levels). XP в карточке — резерв: при
  // спавне классовому врагу XP подменяется средним по ростеру этажа (engine.spawnEnemy).
  padalshchik: {
    name: 'Падальщик',
    cr: '1/8',
    xp: 50,
    ac: 10,
    hp: 8,
    init: -1,
    etype: 'beast',
    attacks: [{ name: 'Ржавые когти', bonus: 2, dmg: '1d4', t: 'slashing' }],
    vuln: ['piercing'],
    sprite: 'padalshchik',
    size: 0.85,
    gold: [2, 6],
    tier: 1,
    traits: ['CR 1/8 · Медлительный падальщик · Уязвим к колющему урону: рапира и лук бьют вдвое больнее'],
  },
  sirena: {
    name: 'Хрустальная сирена',
    cr: '2',
    xp: 450,
    ac: 12,
    hp: 34,
    init: 1,
    etype: 'monstrosity',
    attacks: [{ name: 'Осколочный ливень', bonus: 5, dmg: '1d6+2', t: 'piercing' }],
    vuln: ['psychic', 'thunder'],
    sprite: 'sirena',
    size: 1,
    gold: [8, 18],
    tier: 3,
    traits: ['CR 2 · Хрустальное тело резонирует чужой магией · Уязвимость к психическому и громовому урону'],
  },
  ashworm: {
    name: 'Пепельный червь',
    cr: '2',
    xp: 450,
    ac: 11,
    hp: 38,
    init: 0,
    etype: 'elemental',
    attacks: [{ name: 'Пасть', bonus: 5, dmg: '1d8+2', t: 'piercing' }],
    vuln: ['fire'],
    sprite: 'ashworm',
    size: 1.15,
    gold: [8, 18],
    tier: 3,
    traits: ['CR 2 · Глотает тлеющие угли — и лопается от них · Уязвимость к урону огнём'],
  },
  rustedbaron: {
    name: 'Ржавый барон',
    cr: '4',
    xp: 700,
    ac: 15,
    hp: 36,
    init: 0,
    etype: 'undead',
    attacks: [
      {
        name: 'Полуторный меч',
        bonus: 7,
        dmg: '1d8+3',
        t: 'slashing',
        onHit: {
          save: { ab: 'con', dc: 13 },
          effect: 'paralysis',
          dur: 1,
          note: 'Ржавый замок: при провале спасброска ТЕЛ — скован на ход (не чаще раза за бой)',
        },
      },
    ],
    resist: ['slashing'],
    sprite: 'rustedbaron',
    size: 1.3,
    gold: [10, 22],
    tier: 4,
    traits: [
      'CR 4 · Латы без тела: клинки скользят по ржавой броне (сопротивление рубящему) · Ржавый замок (спасбросок ТЕЛ)',
    ],
  },
  erarkh: {
    name: 'Падший ерарх',
    cr: '4',
    xp: 700,
    ac: 15,
    hp: 38,
    init: 0,
    etype: 'undead',
    attacks: [
      {
        name: 'Палица ереси',
        bonus: 7,
        dmg: '1d10+4',
        t: 'bludgeoning',
        onHit: {
          save: { ab: 'con', dc: 12 },
          effect: 'curse',
          dur: 10,
          cname: 'Анафема',
          note: 'Анафема: при провале спасброска ТЕЛ — −2 к атакам и спасброскам на 1 минуту',
        },
      },
    ],
    special: [
      {
        type: 'cry',
        name: 'Гимн пастыря',
        dc: 13,
        save: 'con',
        recharge: [5, 6],
        note: 'Перезарядка 5–6: спасбросок ТЕЛ или скован на ход (не чаще раза за бой)',
      },
    ],
    resist: ['bludgeoning'],
    sprite: 'erarkh',
    size: 1.3,
    gold: [10, 22],
    tier: 4,
    traits: ['CR 4 · Анафема при попадании · Гимн пастыря (перезарядка 5–6) · Сопротивление дробящему'],
  },
} satisfies Record<string, MonsterDefinition>

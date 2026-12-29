import type { ArmorId, ShieldId } from './armor'
import type { WeaponId } from './weapons'
import type { SpellId } from './spells'

export type ClassDefinition = {
  name: string
  ico: string
  hd: number
  saves: Array<string>
  armors: Array<string>
  tagline: string
  desc: string
  style?: { ac?: number; name: string; desc: string }
  features: Array<{ id: string; name: string; lvl: number; act: string; desc: string }>
  start: { weapon: WeaponId; armor?: ArmorId; shield?: ShieldId; gold: number; extra: Array<string> }
  spells: Record<number, SpellId[]>
  slots: Record<number, number[]>
  castAb?: string
}

const classes = {
  fighter: {
    name: 'Воин',
    ico: '⚔️',
    hd: 10,
    saves: ['str', 'con'],
    armors: ['light', 'medium', 'heavy'],
    tagline: 'Стойкий мастер оружия в латах',
    desc: 'Живая стена подземелья: высокая броня, второе дыхание, Пламенный клинок и взрывная скорость атак. Начинает с кольчугой, щитом и длинным мечом.',
    style: { name: 'Стиль боя: Оборона', desc: '+1 к КД' },
    features: [
      {
        id: 'secondwind',
        name: 'Второе дыхание',
        lvl: 1,
        act: 'bonus',
        desc: 'Бонусным действием: восстановите 1d10 + уровень хитов. 1 раз за привал.',
      },
      {
        id: 'flameblade',
        name: 'Пламенный клинок',
        lvl: 1,
        act: 'bonus',
        desc: 'Бонусным действием: воспламените оружие до конца боя — при каждом попадании дополнительно 1d4 урона огнём, +1 кубик за каждые два уровня. Два раза за привал.',
      },
      {
        id: 'actionsurge',
        name: 'Всплеск действий',
        lvl: 2,
        act: 'free',
        desc: 'Бесплатно: в этом ходу вы совершаете ещё одно действие (действие, умение или заклинание) — ничего не тратя. 1 раз за привал.',
      },
      {
        id: 'extraattack',
        name: 'Дополнительная атака',
        lvl: 5,
        act: 'passive',
        desc: 'Каждым действием атаки вы совершаете две атаки.',
      },
    ],
    start: { weapon: 'longsword', armor: 'chainmail', shield: 'shield', gold: 20, extra: ['heal'] },
    spells: {},
    slots: {},
  },
  paladin: {
    name: 'Паладин',
    ico: '🛡️',
    hd: 10,
    saves: ['str', 'cha'],
    castAb: 'cha',
    armors: ['light', 'medium', 'heavy'],
    tagline: 'Святой воин, несущий кару тьме',
    desc: 'Тяжёлая броня, божественная кара (тратит ячейки на +2d8 урона) и ладони света. Игровое правило: одна ячейка 1-го круга уже на 1-м уровне.',
    features: [
      {
        id: 'smite',
        name: 'Божественная кара',
        lvl: 1,
        act: 'onhit',
        desc: 'После попадания оружием по ближнему бою: бонусным действием потратьте ячейку — +2d8 урона излучением за её уровень; свыше 5-го — +1d8 за уровень. К урону добавляется модификатор заклинательной способности (ХАР).',
      },
      {
        id: 'layonhands',
        name: 'Возложение рук',
        lvl: 1,
        act: 'action',
        desc: 'Действие: излейте свет — восстановите хиты из запаса (5 × уровень). Запас восстанавливается после длинного отдыха.',
      },
      {
        id: 'extraattack',
        name: 'Дополнительная атака',
        lvl: 5,
        act: 'passive',
        desc: 'Каждым действием атаки вы совершаете две атаки.',
      },
    ],
    start: { weapon: 'warhammer', armor: 'chainmail', shield: 'shield', gold: 20, extra: ['heal'] },
    spells: {
      1: ['bless', 'shieldoffaith', 'divinefavor', 'curewounds'],
    },
    // ячеек: [1-й круг, 2-й круг, ...] — игровое правило: 1 ячейка на 1-м уровне
    slots: { 1: [1, 0], 2: [2, 0], 3: [3, 0], 4: [3, 0], 5: [4, 2] },
  },
  rogue: {
    name: 'Плут',
    ico: '🗡️',
    hd: 8,
    saves: ['dex', 'int'],
    armors: ['light', 'medium'],
    tagline: 'Тень в броне чужаков, удар из темноты',
    desc: 'Хрупкий, но смертоносный: засада добавляет кость урона, а ловкие действия дают прятки и отступления бонусным действием.',
    features: [
      {
        id: 'sneak',
        name: 'Засада',
        lvl: 1,
        act: 'passive',
        desc: 'Первое попадание каждым ходом кинжалом, рапирой или луком — +1d6 урона (с 3 ур. +2d6, с 5 ур. +3d6, свыше 5-го — +1d6 за уровень). Игровое упрощение: срабатывает всегда.',
      },
      {
        id: 'hide',
        name: 'Спрятаться',
        lvl: 2,
        act: 'bonus',
        desc: 'Ловкие действия: бонусным действием растворяетесь в тенях — следующая атака с преимуществом.',
      },
      {
        id: 'disengage',
        name: 'Отступить',
        lvl: 2,
        act: 'bonus',
        desc: 'Ловкие действия: бонусным действием отступаете — следующая атака врага по вам с помехой.',
      },
      {
        id: 'uncanny',
        name: 'Невероятный уклон',
        lvl: 5,
        act: 'reaction',
        desc: 'Реакция: автоматически уменьшает урон от одной физической атаки врага по вам вдвое (раз в раунд). Урон со спасброском (заклинания, дыхание) не уменьшается — по правилам D&D 5e уклон работает только по броскам атаки (v=20261214a).',
      },
      {
        id: 'extraattack',
        name: 'Дополнительная атака',
        lvl: 5,
        act: 'passive',
        desc: 'Каждым действием атаки вы совершаете две атаки.',
      },
    ],
    start: { weapon: 'rapier', armor: 'leather', extra: ['shortbow', 'heal'], gold: 25 },
    spells: {},
    slots: {},
  },
  bard: {
    name: 'Бард',
    ico: '🎵',
    hd: 8,
    saves: ['dex', 'cha'],
    castAb: 'cha',
    armors: ['light', 'medium'],
    tagline: 'Клинок и песня против тьмы',
    desc: 'Вдохновение добавляет кость к броскам, колкое слово глушит клинки врагов, а песни лечат. Полный заклинатель (ХАР).',
    features: [
      {
        id: 'recover',
        name: 'Медитация',
        lvl: 1,
        act: 'action',
        desc: 'Действие: успокаивающая мелодия — восстановите 1d8 (+1d8 за каждые 2 уровня) + уровень + ХАР хитов и одну ячейку заклинаний. 2 раза за привал.',
      },
      {
        id: 'inspiration',
        name: 'Вдохновение барда',
        lvl: 1,
        act: 'bonus',
        desc: 'Бонусным действием: бросьте кость вдохновения (d6) — добавьте её к следующему броску атаки или спасброска. Использований: модификатор ХАР (мин. 1) за длинный отдых.',
      },
      {
        id: 'inspiringsong',
        name: 'Вдохновляющая мелодия',
        lvl: 2,
        act: 'passive',
        desc: 'Когда вы используете «Вдохновение барда», мелодия также лечит вас на 1d4 + ваш уровень + мод. ХАР хитов.',
      },
      {
        id: 'cuttingwords',
        name: 'Колкое слово',
        lvl: 3,
        act: 'reaction',
        desc: 'Реакция (автоматически, раз в раунд): когда враг атакует вас, вычтите 1d4 из его броска атаки.',
      },
      {
        id: 'bidie',
        name: 'Кость вдохновения d8',
        lvl: 5,
        act: 'passive',
        desc: 'Кость вдохновения становится d8.',
      },
      {
        id: 'extraattack',
        name: 'Дополнительная атака',
        lvl: 5,
        act: 'passive',
        desc: 'Каждым действием атаки вы совершаете две атаки.',
      },
    ],
    start: { weapon: 'rapier', armor: 'leather', extra: ['heal'], gold: 25 },
    spells: {
      0: ['viciousmockery'],
      1: ['healingword', 'dissonantwhispers'],
      2: ['shatter', 'invisibility'],
      3: ['flameshield'],
    },
    slots: { 1: [2, 0, 0], 2: [3, 0, 0], 3: [4, 2, 0], 4: [4, 3, 0], 5: [4, 3, 2] },
  },
  sorcerer: {
    name: 'Чародей',
    ico: '✨',
    hd: 6,
    saves: ['con', 'cha'],
    castAb: 'cha',
    armors: ['light'],
    tagline: 'Магия крови, рождённая в бездне',
    desc: 'Хрупок, но несёт чистую стихийную мощь: огненные шары, отражения и очки колдовства — перегрузка заклинаний, переплавка ячеек и второе заклинание в том же ходу.',
    features: [
      {
        id: 'recover',
        name: 'Медитация',
        lvl: 1,
        act: 'action',
        desc: 'Действие: сосредоточение на магии крови — восстановите 1d8 (+1d8 за каждые 2 уровня) + уровень + ХАР хитов и одну ячейку заклинаний. 2 раза за привал.',
      },
      {
        id: 'fontmagic',
        name: 'Источник магии',
        lvl: 2,
        act: 'passive',
        desc: 'Очки колдовства = уровень, но не более 10 (восполняются привалом и отдыхом). «Перегрузка»: потратьте от 1 до всех очков (±селектор в окне заклинаний) — +1d6 силового урона за очко. «Переплавка»: 2 очка → ячейка 1-го круга (умение «Переплавка» в меню «Умения»). «Второе заклинание»: после первого заклинания в ходу потратьте очко — сотворите второе заклинание в том же ходу.',
      },
      {
        id: 'melt',
        name: 'Переплавка',
        lvl: 2,
        act: 'action',
        desc: 'Действие: переплавьте 2 очка колдовства в одну ячейку 1-го круга. Нужна хотя бы одна уже потраченная ячейка 1-го круга — пока все ячейки целы, переплавлять нечего.',
      },
      {
        id: 'quicken',
        name: 'Ускоренное заклинание',
        lvl: 3,
        act: 'action',
        desc: '1 раз за привал: сотворите заклинание 1-го круга бонусным действием.',
      },
    ],
    start: { weapon: 'dagger', extra: ['heal'], gold: 30 },
    spells: {
      0: ['firebolt'],
      1: ['shield', 'burninghands'],
      2: ['mistystep', 'abysschains'],
      3: ['fireball'],
    },
    slots: { 1: [2, 0, 0], 2: [3, 0, 0], 3: [4, 2, 0], 4: [4, 3, 0], 5: [4, 3, 2] },
  },
} satisfies Record<string, ClassDefinition>

export type HeroClass = keyof typeof classes
export const CLASSES: Readonly<Record<string, ClassDefinition>> = classes

export const FEATS: Record<string, { name: string; desc: string }> = {
  master_armor: { name: 'Мастер брони', desc: '+1 к КД.' },
  alert: { name: 'Бдительный', desc: '+5 к инициативе.' },
  tough: { name: 'Живучий', desc: '+2 к максимуму хитов за каждый уровень.' },
  weapon_master: { name: 'Мастер оружия', desc: '+2 к урону оружием.' },
  elemental_tough: {
    name: 'Стойкий к стихиям',
    desc: 'Сопротивление урону огнём и холодом — весь такой урон вдвое меньше.',
  },
  mage_slayer: {
    name: 'Магоубийца',
    desc: 'Преимущество на спасброски против особых атак и эффектов врагов (яд, паралич, взгляд, песня, дыхание, проклятие, заклинания Бездны).',
  },
  keen_caster: {
    name: 'Меткий заклинатель',
    desc: '+2 к броскам атаки заклинаниями и +1 к сложности их спасбросков.',
  },
  armor_light: {
    name: 'Лёгкая броня',
    desc: 'Умение носить лёгкую броню. Если класс уже владеет этим типом — вместо этого +1 к КД.',
  },
  armor_medium: {
    name: 'Средняя броня',
    desc: 'Умение носить среднюю броню. Если класс уже владеет этим типом — вместо этого +1 к КД.',
  },
  armor_heavy: {
    name: 'Тяжёлая броня',
    desc: 'Умение носить тяжёлую броню. Если класс уже владеет этим типом — вместо этого +1 к КД.',
  },
}
export const FEAT_CLASS_BAN: Record<string, HeroClass[]> = {
  elemental_tough: ['fighter', 'paladin', 'rogue'],
  keen_caster: ['fighter', 'paladin', 'rogue'],
  armor_light: ['fighter', 'paladin', 'bard', 'rogue'],
  armor_medium: ['fighter', 'paladin', 'sorcerer'],
  armor_heavy: ['bard', 'sorcerer', 'rogue'],
}

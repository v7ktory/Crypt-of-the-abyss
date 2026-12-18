import { useCopy, useSession } from '../app/session'
import { locale } from '../i18n/i18n'
import type { CombatOption } from './combatOptions'

// Short captions keep the sigils legible at the narrowest desktop width.
// Full names and rules are available to assistive technology and on hover.
const sigils: Record<string, [string, string, string, string]> = {
  secondwind: [
    'Дыхание',
    'Wind',
    '#88d6aa',
    'M3 9h11a3 3 0 1 0-3-3M2 13h16a3 3 0 1 0 0-6M5 17h8a2 2 0 1 1-2 2',
  ],
  flameblade: [
    'Клинок',
    'Blade',
    '#ff995c',
    'M5 16 17 4l5-2-2 5L8 19M3 14l7 7M7 17l-5 5M3 10c4-3 0-5 5-8-1 4 2 3 1 5',
  ],
  actionsurge: ['Всплеск', 'Surge', '#ffcf69', 'M14 2 4 14h7l-1 8 10-13h-7zM2 7h3m14 10h3'],
  hide: ['Скрыться', 'Hide', '#8ed8ca', 'M4 13 7 6l5-4 5 4 3 7 2 6-5 2-5-3-5 3-5-2zM7 12l3 2m4 0 3-2'],
  disengage: ['Отойти', 'Evade', '#95bbff', 'M12 5 5 12l7 7m7-14-7 7 7 7M2 4l3 2m-3 14 3-2'],
  smite: ['Кара', 'Smite', '#ffce72', 'M12 2l2 5-2 14-2-14zM6 9h12M4 3l2 2m14-2-2 2M2 15l4-2m16 2-4-2'],
  layonhands: ['Исцелить', 'Heal', '#9edc9e', 'M11 3h4v4h4v4h-4v4h-4v-4H7V7h4zM2 13l6 7h9l5-5M8 16l2 2h5'],
  inspiration: [
    'Муза',
    'Muse',
    '#f4bd6d',
    'M7 17V6l12-3v12M7 10l12-3M7 17a3 3 0 1 0-3 3q3 0 3-3m12-2a3 3 0 1 0-3 3q3 0 3-3',
  ],
  recover: ['Покой', 'Rest', '#a5d6c9', 'M12 20Q5 13 12 3q7 10 0 17ZM8 12 2 9q0 11 10 11T22 9l-6 3'],
  melt: ['Обмен', 'Melt', '#d3acfb', 'M12 2l5 6-5 7-5-7zM3 12l4 4 5 2 5-2 4-4M7 21h10'],
  quicken: ['Ускор.', 'Haste', '#99ccff', 'M5 3h14M5 21h14M7 3v4l10 10v4M17 3v4L7 17v4M9 7h6m-5 11h4'],
  bless: ['Дар', 'Bless', '#ffda7c', 'M12 2l2 8 7 2-7 2-2 8-2-8-7-2 7-2zM4 4l2 2m12 0 2-2M4 20l2-2m12 0 2 2'],
  shieldoffaith: ['Вера', 'Faith', '#ffd786', 'M12 2 3 6l2 9 7 7 7-7 2-9zM8 10h8m-4-4v11'],
  divinefavor: ['Милость', 'Favor', '#ffbf67', 'M12 20V4m-3 3 3-4 3 4M9 17Q2 14 2 5l7 5m6 7q7-3 7-12l-7 5'],
  curewounds: ['Лечение', 'Cure', '#95deac', 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z'],
  healingword: ['Слово', 'Word', '#95deac', 'M3 4h18v13H10l-6 4v-4H3zM9 10h6m-3-3v6'],
  viciousmockery: ['Смех', 'Mock', '#ef8da7', 'M3 4l9 3 9-3-1 10-8 8-8-8zm4 6 3 1m4 0 3-1m-8 5q3 3 6 0'],
  dissonantwhispers: ['Шёпот', 'Whisper', '#cc9cf8', 'M2 9v6m4-9v12m4-15v18m4-14v10m4-11v12m4-8v4'],
  shatter: ['Звон', 'Shatter', '#8fd6ff', 'M12 2 4 9l7 1-3 12 12-14h-8zM3 15l2-1m13 2 3 2M5 3l1 2'],
  invisibility: [
    'Морок',
    'Veil',
    '#aec5ff',
    'M3 17q-2-2-2-5 9-12 18-3m2 1 2 2q-7 10-17 5m-3 5L21 2M9 12a3 3 0 1 1 6 0',
  ],
  flameshield: ['Пламя', 'Flame', '#ff9761', 'M12 2 3 6l2 9 7 7 7-7 2-9zM12 8q-8 11 0 10 8-1 0-10'],
  firebolt: [
    'Снаряд',
    'Bolt',
    '#ffad64',
    'M4 18a5 5 0 1 1 7 1.5Q6 22 4 18ZM4 12l9-10m1 16 8-10m-9 3 8-9M6 16l2-2',
  ],
  shield: ['Щит', 'Shield', '#8ccafa', 'M12 2 3 6l2 9 7 7 7-7 2-9zM12 6v11l4-4 1-5z'],
  burninghands: [
    'Ладони',
    'Hands',
    '#ff9562',
    'M5 19 2 11l5 3V6l3 4 2-8 3 8 4-5-1 9 4-3-4 9-7 2zM10 18l2-5 2 5',
  ],
  mistystep: ['Шаг', 'Step', '#88dacb', 'M3 20h6v-5h6v-5h6V4M3 5h9M1 9h8M3 13h3'],
  abysschains: [
    'Оковы',
    'Chains',
    '#c19cff',
    'M8 11l5-6a4 4 0 1 1 6 6l-3 3M8 10l-3 3a4 4 0 1 0 6 6l5-6m-7 2 6-6',
  ],
  fireball: [
    'Шар',
    'Fireball',
    '#ff8146',
    'M12 2q1 6-3 10L6 8Q0 21 12 22q12-1 6-15l-1 3zM12 14q-7 7 0 8 7-1 0-8z',
  ],
}
function ActionKey({
  item,
  spell,
  locked,
  activate,
}: {
  item: CombatOption
  spell: boolean
  locked: boolean
  activate: (id: string) => void
}) {
  const t = useCopy()
  const { id, name, note, desc, pressed, badge } = item
  const [ru, en, color, path] = sigils[id] ?? [name, locale.tr(name), '#edc173', 'M12 2l7 10-7 10-7-10z']
  const label = locale.tr(name)
  const tip = [label, note && locale.tr(note), locale.tr(desc)].filter(Boolean).join('\n')
  return (
    <button
      className="hero-key"
      title={tip}
      aria-label={label}
      aria-pressed={pressed}
      disabled={locked || !!note}
      data-hero-spell={spell ? id : undefined}
      data-hero-skill={spell ? undefined : id}
      onClick={() => activate(id)}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={path} />
      </svg>
      <span className="sigil-short">{t(ru, en)}</span>
      {!spell && <span className="sigil-full">{label}</span>}
      {badge && <small>{badge}</small>}
    </button>
  )
}
export function HeroActions() {
  const model = useSession((s) => s.actions)
  const t = useCopy()
  if (!model) return null
  const { ready, secondCast, abilities, spells, showAbilities, showSpells, useAbility, cast } = model
  const skills = abilities.filter((f) => f.act !== 'reaction')
  const locked = !ready || secondCast
  return (
    <div className="hero-actions">
      {skills.length ? (
        <>
          <button
            className="hero-book"
            disabled={locked}
            onClick={(e) => {
              e.stopPropagation()
              showAbilities(e.currentTarget)
            }}
          >
            {t('Навыки', 'Skills')}
          </button>
          <div className="hero-skills">
            {skills.map((f) => (
              <ActionKey key={f.id} item={f} spell={false} locked={locked} activate={useAbility} />
            ))}
          </div>
        </>
      ) : (
        <span className="skill-unlock">
          {t('Активные навыки откроются на 2-м уровне', 'Active skills unlock at level 2')}
        </span>
      )}
      {!!spells.length && (
        <>
          <button className="hero-book" disabled={!ready} onClick={showSpells}>
            {t('Заклинания', 'Spells')}
          </button>
          <div className="hero-spells">
            {spells.map((sp) => (
              <ActionKey key={sp.id} item={sp} spell locked={!ready} activate={cast} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

import { togglePopup } from './Popup'
import { abilityRows } from './popupView'
import { useSession } from '../app/session'
import { HeroActions } from './HeroActions'

const icons = {
  attack:
    'M3 2l4 1 11 12-3 3L3 6zM14 19l5-5m-2 3 5 5m-3 0 3-3M14 8l4-5 4-1-1 4-4 5M10 15l-2 3-3-3 2-3M5 14l5 5m-3-2-5 5m0-3 3 3',
  smite: 'M12 2l2 5-2 14-2-14zM6 9h12M4 3l2 2m14-2-2 2M2 15l4-2m16 2-4-2',
  abilities: 'M3 9V4l5 1 4-3 4 3 5-1v5l-3 4-1 5-5 4-5-4-1-5zM7 10l3 2m7-2-3 2m-4 4h4l-2 2z',
  spells:
    'M12 9C10 6 6 6 2 6v13q6-1 10 2 4-3 10-2V6q-3 0-5 1m-5 2v12M5 10l4 1m-4 3 4 1m6-3 4-2m-4 6 4-2M14 1v5m-2-2.5h4',
  item: 'M9 3h6v3H9zM10 6v4l-5 5a4 4 0 0 0 4 6h6a4 4 0 0 0 4-6l-5-5V6M6 14q3-1 6 0t6 0m-9 3 1 1M4 6v4M2 8h4',
  flee: 'M4 9V4l10-2v20l-10-2v-5M14 5h5v3m0 8v3h-5M2 12h9M6 8l-4 4 4 4',
  endturn: 'M4 4l12 8-12 8zM20 4v16',
  advance: 'M4 9V4l10-2v20l-10-2v-5M7 12h15m-4-4 4 4-4 4',
  shortrest: 'M2 21l20-4M2 17l20 4M12 2q-1 5-4 7l-2-2Q3 16 12 16q9 0 6-10l-2 2zM12 10q-5 6 0 6t0-6',
  inv2: 'M6 7V5a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v2M4 8l3-3h10l3 3v13H4zM4 11h16m-10 0v3h4v-3m-7 6h10',
}

interface CommandProps {
  id: keyof typeof icons
  label: string
  extra?: string
  hidden?: boolean
  disabled?: boolean
  pressed?: boolean
  expanded?: boolean
  title?: string
  weapon?: string
  chance?: string
  activate?: (anchor: HTMLButtonElement) => void
}

function Command({
  id,
  label,
  extra = '',
  hidden,
  disabled,
  pressed,
  expanded,
  title,
  weapon,
  chance,
  activate,
}: CommandProps) {
  return (
    <button
      aria-controls={expanded !== undefined ? 'pop-panel' : undefined}
      aria-expanded={expanded}
      aria-pressed={pressed}
      id={'btn-' + id}
      type="button"
      className={'btn act ' + extra + (hidden ? ' hidden' : '') + (pressed ? ' on' : '')}
      aria-label={id === 'attack' ? (title ?? label) : label}
      title={title}
      disabled={disabled}
      onClick={activate && ((event) => activate(event.currentTarget))}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinejoin="round"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d={icons[id]} />
      </svg>
      <span className="command-name">
        {id === 'smite' ? 'Кара' : label}
        {id === 'attack' && <small id="attack-weapon">{weapon}</small>}
      </span>
      {id === 'attack' && <span id="attack-chance">{chance}</span>}
    </button>
  )
}

export function Commands() {
  const actions = useSession((s) => s.actions)
  const room = useSession((s) => s.room)
  const menu = useSession((s) => s.popup?.kind)
  return (
    <div className="hero-actions">
      <div id="act-combat" className={actions ? '' : 'hidden'}>
        <div className="primary-move">
          <Command
            id="attack"
            label="Атака"
            extra="gold"
            title={actions?.attackLabel}
            weapon={actions?.weapon}
            chance={actions?.chance}
            hidden={actions?.secondCast}
            disabled={!actions?.canAttack}
            activate={actions?.attack}
          />
          <Command
            id="smite"
            label="Божественная кара"
            hidden={!actions?.showSmite}
            title={actions?.smiteNote}
            pressed={actions?.smiteActive}
            disabled={!actions?.canSmite}
            activate={actions?.toggleSmite}
          />
          <Command
            id="endturn"
            label="Завершить ход"
            extra="gold"
            hidden={!actions?.secondCast}
            disabled={!actions?.canEndTurn}
            activate={actions?.endTurn}
          />
        </div>
        <Command
          id="abilities"
          label="Умения"
          extra="hero-book"
          expanded={menu === 'abilities'}
          disabled={!actions?.standard}
          activate={
            actions &&
            ((anchor) => togglePopup(anchor, 'abilities', abilityRows(actions.abilities, actions.useAbility)))
          }
        />
        <Command
          id="spells"
          label="Заклинания"
          extra={actions?.hasSpells ? 'hero-book' : ''}
          title={actions?.hasSpells ? undefined : 'Нет заклинаний'}
          disabled={!actions?.canCast}
          activate={actions?.showSpells}
        />
        <Command
          id="item"
          label="Предмет"
          expanded={menu === 'item'}
          disabled={!actions?.standard}
          activate={actions?.showItems}
        />
        <Command
          id="flee"
          label="Бежать"
          extra="red"
          title={actions?.retreat ?? undefined}
          disabled={!actions?.canFlee}
          activate={actions?.flee}
        />
      </div>
      {actions && <HeroActions model={actions} />}
      <div id="actionbar" className={room ? '' : 'hidden'}>
        <div id="act-explore">
          <Command
            id="advance"
            label="Идти дальше"
            extra="gold"
            disabled={!room || room.disabled}
            activate={(el) => room?.activate('advance', el)}
          />
          <Command
            id="shortrest"
            label="Привал"
            disabled={!room || room.disabled}
            activate={(el) => room?.activate('shortRest', el)}
          />
          <Command
            id="inv2"
            label="Инвентарь"
            disabled={!room || room.disabled}
            activate={(el) => room?.activate('inventory', el)}
          />
        </div>
        <div id="ctx-row">
          {room?.buttons.map(({ action, label }) => (
            <button
              type="button"
              className="btn ctx-btn"
              key={action}
              disabled={room.disabled}
              onClick={(e) => room.activate(action, e.currentTarget)}
            >
              {label}
            </button>
          ))}
        </div>
        <div id="act-hint">{room?.hint}</div>
      </div>
    </div>
  )
}

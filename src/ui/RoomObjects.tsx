import { Discovery } from './Discovery'
import { create } from 'zustand'
import { Sprites } from '../renderer/sprites'
import type { ActivateRoom, RoomObject, roomView } from './roomView'

export type ReelResult = { faces: string[]; win: boolean }
interface Scene {
  view: ReturnType<typeof roomView>
  activate: ActivateRoom
  result?: ReelResult
}
const useObjects = create<{ scene?: Scene }>(() => ({}))

// Обновляется по событию комнаты, отдельно от кнопок. Анимации работают со старым объектом до завершения.
export function showObjects(scene: Scene) {
  const door = document.getElementById('decor-door')
  if (door) door.style.display = scene.view.hideDoor ? 'none' : ''
  useObjects.setState({ scene })
}

function interaction(click?: (anchor: HTMLElement) => void) {
  if (!click) return {}
  return {
    role: 'button',
    tabIndex: 0,
    style: { cursor: 'pointer' },
    onClick: (e: React.MouseEvent<HTMLElement>) => click(e.currentTarget),
    onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        e.stopPropagation()
        click(e.currentTarget)
      }
    },
  }
}
function Prop({ prop, activate }: { prop: RoomObject; activate: ActivateRoom }) {
  const { sprite, style, title, action } = prop
  return (
    <div
      className="prop-wrap"
      title={title}
      aria-label={title}
      {...interaction(action ? (el) => activate(action, el) : undefined)}
    >
      <span
        style={{ display: 'contents' }}
        dangerouslySetInnerHTML={{ __html: Sprites.svg(sprite, 'prop-sp ' + style) }}
      />
      <div className="prop-label">{title}</div>
    </div>
  )
}

export function RoomObjects() {
  const scene = useObjects((s) => s.scene)
  if (!scene) return null
  const { view, activate, result } = scene
  if (view.find) return <Discovery find={view.find} activate={activate} />
  if (view.altar) {
    const { action, label } = view.altar
    return (
      <div className={'slot-machine' + (result ? (result.win ? ' sm-win' : ' sm-lose') : '')}>
        <div className="sm-top">АЛТАРЬ ЖАДНОСТИ</div>
        <div
          className="sm-dice"
          title={action ? 'бросить кубы' : label}
          {...interaction(action ? (el) => activate(action, el) : undefined)}
        >
          {[0, 1, 2].map((i) => (
            <div key={i} className="sm-die">
              <span>{result?.faces[i] ?? '❔'}</span>
            </div>
          ))}
        </div>
        <div className="sm-bet">{label}</div>
      </div>
    )
  }
  return (
    <>
      {view.props.map((prop, i) => (
        <Prop key={i} prop={prop} activate={activate} />
      ))}
    </>
  )
}

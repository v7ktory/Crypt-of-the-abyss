import { enemyContact } from './enemy-motion'

export type Defense = 'block' | 'parry' | 'dodge' | 'miss'
export type Impact = 'none' | 'immune' | 'resisted' | 'light' | 'heavy' | 'critical'
type Pose = [degrees: number, x?: number, y?: number]
type Frame = [ms: number, pose: Pose]

// Повороты в локальных координатах SVG. Ноги и тень не смещаются вместе
// с грудью. У разных видов противников набор подвижных суставов отличается.
function motion(root: Element, duration: number, speed: number) {
  const tracks: Animation[] = []
  function add(joint: Element, frames: Keyframe[]) {
    tracks.push(joint.animate(frames, { duration: duration / speed }))
  }
  function move(selector: string, ...poses: Frame[]) {
    const joint = root.querySelector(selector)
    if (!joint?.animate) return
    const frames: Frame[] = [[0, [0]], ...poses, [duration, [0]]]
    add(
      joint,
      frames.map(([ms, [angle, x = 0, y = 0]]) => ({
        offset: ms / duration,
        transform: `translate(${x}px,${y}px) rotate(${angle}deg)`,
        easing: 'cubic-bezier(.25,.05,.35,1)',
      })),
    )
  }
  return { add, move, tracks }
}

// Эти дорожки перематываются вместе с атакующим до кадра контакта.
// При дальнем выстреле тот же отсчёт ведёт браузер.
export function defend(
  root: Element | null,
  kind: Defense | undefined,
  speed: number,
  immediate = false,
): Animation[] {
  if (!root || !speed || !kind || kind === 'miss') return []
  const hero = !!root.querySelector('.ha-model')
  const side = hero ? -1 : 1
  const contact = immediate ? 100 : enemyContact
  const { add, move, tracks } = motion(root, contact + 290, speed)
  function brace(part: string, ready: Pose, recoil: Pose) {
    move(part, [Math.max(1, contact - 205), [0]], [contact, ready], [contact + 70, recoil])
  }
  const body = hero ? '.ha-chest' : '.be-body'
  const head = hero ? '.ha-head' : '.dd-head'
  if (kind === 'dodge') {
    brace(body, [side * 15, side * 17, 9], [side * 10, side * 14, 13])
    brace(head, [side * 6, side * 4, 2], [-side * 5, 0, 4])
    brace(hero ? '.ha-arm' : '.dd-arm-l', [side * 21], [side * 14])
    brace(hero ? '.ha-guard' : '.dd-arm-r', [-side * 23], [-side * 11])
    brace(hero ? '.ha-cape' : '.dd-tail', [-side * 9], [side * 7])
  } else {
    brace(body, [-side * 4, -side * 4, 5], [side * 4, side * 5, 7])
    brace(head, [-side * 5, 0, 5], [side * 6, 0, 4])
    if (kind === 'block') {
      if (hero) {
        brace('.ha-guard', [-74, 18, -5], [-63, 11, -4])
        brace('.ha-shield', [67], [49])
        brace('.ha-arm', [22], [16])
      } else {
        brace('.dd-arm-r', [24, -12, -4], [15, -4, 0])
        brace('.dd-arm-l', [-14], [-9])
      }
    } else if (hero) {
      root.querySelectorAll('.ha-playing, .ha-dueling').forEach((layer) => {
        const rest = layer.classList.contains('ha-playing') ? 1 : 0
        add(layer, [
          { opacity: rest },
          { opacity: 1 - rest, offset: 0.21 },
          { opacity: 1 - rest, offset: 0.83 },
          { opacity: rest },
        ])
      })
      brace('.ha-arm', [-29], [-17])
      brace('.ha-elbow', [18], [9])
      brace('.ha-wrist', [-20], [17])
      brace('.ha-guard', [15], [8])
    } else {
      brace('.dd-arm-l', [41, -5, -4], [30])
      brace('.be-elbow', [-12], [4])
      brace('.dd-arm-r', [-18], [-9])
    }
  }
  return tracks
}

const force = { resisted: 0.35, light: 0.7, heavy: 1.25, critical: 1.7 }

export function recoil(root: Element | null, impact: Impact, speed: number) {
  if (!root || !speed || impact === 'none' || impact === 'immune') return
  const hero = !!root.querySelector('.ha-model')
  const power = force[impact]
  const kick = hero ? -power : power
  const duration = 215 + 80 * power
  const { move, add } = motion(root, duration, speed)
  move(
    hero ? '.ha-chest' : '.be-body',
    [55, [kick * 7, kick * 9, 2 * power]],
    [duration * 0.64, [-kick, 0, 3 * power]],
  )
  move(hero ? '.ha-head' : '.dd-head', [87, [kick * 10, kick * 3, -power]], [duration * 0.7, [-kick * 2]])
  move(hero ? '.ha-arm' : '.dd-arm-l', [105, [-kick * 13]])
  move(hero ? '.ha-guard' : '.dd-arm-r', [83, [kick * 10]])
  move(hero ? '.ha-cape' : '.dd-tail', [118, [-kick * 9]])
  add(root, [
    { filter: `brightness(${1 + power * 0.77})` },
    { filter: 'brightness(1)', offset: 0.52 },
    { filter: 'brightness(1)' },
  ])
}

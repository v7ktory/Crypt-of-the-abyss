import { marks, embers, type Condition } from './condition-art'

const ns = 'http://www.w3.org/2000/svg'

// Слой рядом со спрайтом не попадёт в атлас Pixi и отбрасываемую тень.
// Существующие эффекты не перезапускаются при каждом обновлении панели.
function layer(sprite: SVGSVGElement) {
  const existing = sprite.parentElement!.querySelector<SVGSVGElement>(':scope > .condition-layer')
  if (existing) return existing
  const svg = document.createElementNS(ns, 'svg')
  svg.classList.add('condition-layer')
  svg.setAttribute('viewBox', '0 0 100 140')
  svg.setAttribute('aria-hidden', 'true')
  sprite.after(svg)
  return svg
}
export function showCondition(sprite: SVGSVGElement | null, key: Condition) {
  if (!sprite?.parentElement) return
  const svg = layer(sprite)
  if (svg.querySelector(`[data-condition="${key}"]`)) return
  const mark = document.createElementNS(ns, 'g')
  mark.dataset.condition = key
  // У приземистых существ голова находится на высоте пояса гуманоида.
  if (key === 'paralysis' && sprite.querySelector('.be-rat,.be-basilisk,.be-padalshchik,.be-kobold'))
    mark.setAttribute('transform', 'translate(9 42) scale(.82 .8)')
  mark.innerHTML = marks[key]
  svg.append(mark)
}
export function syncConditions(sprite: SVGSVGElement | null, active: Condition[]) {
  if (!sprite?.parentElement) return
  const svg = sprite.parentElement.querySelector('.condition-layer')
  if (svg) {
    for (const mark of svg.querySelectorAll<SVGGElement>('[data-condition]')) {
      if (!active.includes(mark.dataset.condition as Condition)) mark.remove()
    }
    if (!svg.childElementCount && !active.length) svg.remove()
  }
  for (const key of active) showCondition(sprite, key)
}

// Огонь — тип полученного урона. Вспышка не создаёт длительное состояние.
export function scorch(sprite: SVGSVGElement | null, speed: number) {
  if (!speed || !sprite?.parentElement) return
  const svg = layer(sprite)
  const burst = document.createElementNS(ns, 'g')
  burst.classList.add('cond-scorch')
  burst.innerHTML = embers
  svg.append(burst)
  const anim = burst.animate(
    [
      { opacity: 0, transform: 'translateY(12px)' },
      { opacity: 0.96, transform: 'translateY(0)', offset: 0.23 },
      { opacity: 0, transform: 'translateY(-42px)' },
    ],
    { duration: 480 / speed, easing: 'ease-out' },
  )
  const remove = () => {
    burst.remove()
    if (!svg.childElementCount) svg.remove()
  }
  void anim.finished.then(remove, remove)
}

// Plan in actor heights, so a short lunge on a phone takes the same time
// as the equivalent movement on a larger monitor.
export function travelPlan(dx: number, height: number, returning: boolean) {
  const lengths = Math.abs(dx) / Math.max(1, height)
  const cycles = Math.min(3, Math.max(1, Math.round(lengths / 1.15)))
  const ms = Math.min(690, 325 + 126 * lengths) * (returning ? 0.88 : 1)
  return { cycles, ms, strength: Math.min(1, lengths * 1.45) }
}

// Seek the joints by actual distance covered. A delayed frame or a shorter
// return trip cannot make the feet keep walking after the actor has stopped.
export function walkingPose(svg: SVGSVGElement, dx: number, plan: ReturnType<typeof travelPlan>) {
  const { cycles, strength } = plan
  const tracks: Animation[] = []
  const hero = svg.classList.contains('hero-sp')
  const kind = svg.querySelector<SVGGElement>('.be-model')?.dataset.kind
  const airborne = kind && ['harpy', 'vrock', 'erinni', 'specter', 'sirena', 'fireelemental'].includes(kind)
  const slides = kind && ['anaconda', 'ashworm', 'marilith'].includes(kind)
  const dir = Math.sign(dx)
  const samples = cycles * 12
  function add(selector: string, pose: (phase: number, weight: number) => [number, number]) {
    const parts = svg.querySelectorAll(selector)
    if (!parts.length) return
    const frames = Array.from({ length: samples + 1 }, (_, i) => {
      const p = i / samples
      const weight = strength * Math.min(1, Math.sin(Math.PI * p) * 3)
      const [angle, lift] = pose(p * cycles * Math.PI * 2, weight)
      return {
        offset: p,
        transform: `translateY(${(-lift * weight).toFixed(2)}px) rotate(${(angle * weight).toFixed(2)}deg)`,
      }
    })
    for (const node of parts) {
      const track = node.animate(frames, { duration: 1000, fill: 'both', composite: 'add' })
      track.pause()
      track.currentTime = 0
      tracks.push(track)
    }
  }
  const wave = (phase: number) => Math.sin(phase)
  if (!airborne && !slides) {
    const foot =
      (side: number) =>
      (phase: number): [number, number] => [
        -dir * side * 15 * wave(phase),
        Math.max(0, side * Math.cos(phase)) * 14,
      ]
    add('.ha-lead,.be-lead', foot(1))
    add('.ha-trail,.be-stride', foot(-1))
  }
  add(hero ? '.ha-pose' : '.be-body', (phase) => [
    dir * (slides ? 6 * wave(phase) : 4 + 1.6 * wave(phase)),
    airborne ? 16 + 7 * wave(phase) : slides ? 2 * wave(phase) : 5 * Math.sin(phase) ** 2,
  ])
  add('.ha-cape,.be-cloak', (phase) => [dir * (8 + 3 * wave(phase)), 0])
  add('.dd-wing-r,.dd-wing-l', (phase) => [12 * wave(phase), 0])
  add('.dd-tail', (phase) => [-7 * wave(phase), 0])
  add('.ha-guard,.dd-arm-r', (phase) => [dir * 9 * wave(phase), 0])
  return {
    seek(progress: number) {
      for (const track of tracks) track.currentTime = progress * 1000
    },
    stop() {
      for (const track of tracks) track.cancel()
    },
  }
}

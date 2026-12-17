import { gsap } from 'gsap'
import { patch } from '../app/session'
import type { GameEvent } from '../engine/types'

export class Playback {
  private pending = new Set<() => void>()
  private idle = true
  private skip = false
  private fastForward = false
  skipTurn() {
    this.fastForward = true
    this.cancel()
  }
  finishTurn() {
    this.fastForward = false
  }
  private generation = 0
  get instant() {
    return this.skip
  }
  get busy() {
    return !this.idle
  }
  cancel() {
    this.generation++
    this.skip = !this.idle
    for (const finish of [...this.pending]) finish()
  }
  private bounded(ms: number, start: (done: () => void) => void | (() => void)) {
    if (this.skip || ms <= 0) return Promise.resolve()
    return new Promise<void>((resolve) => {
      let cleanup: void | (() => void)
      let handle: ReturnType<typeof setTimeout>
      const finish = () => {
        if (!this.pending.delete(finish)) return
        clearTimeout(handle)
        try {
          cleanup?.()
        } finally {
          resolve()
        }
      }
      this.pending.add(finish)
      try {
        handle = setTimeout(finish, ms)
        cleanup = start(finish)
      } catch (error) {
        finish()
        console.error(error)
      }
    })
  }
  wait(ms: number) {
    return this.bounded(ms, () => {})
  }
  tween(node: { x: number }, to: number, ms: number, draw: () => void) {
    const token = this.generation
    return this.bounded(ms + 250, (done) => {
      const timeline = gsap.timeline({ onComplete: done, onUpdate: draw })
      timeline.to(node, { x: to, duration: ms / 1000, ease: 'power2.inOut' })
      return () => {
        timeline.kill()
        // The wall clock can outrun the ticker on a throttled tab. Complete
        // travel before starting impact, but never move a cancelled actor.
        if (this.generation === token && node.x !== to) {
          node.x = to
          draw()
        }
      }
    })
  }
  async play(events: GameEvent[], show: (event: GameEvent) => Promise<void>) {
    if (!this.idle) throw Error('Overlapping playback')
    this.idle = false
    const token = this.generation
    patch({ busy: true })
    try {
      for (const event of events) {
        this.skip = this.fastForward || token !== this.generation
        patch({ event: event.t })
        try {
          await show(event)
        } catch (error) {
          console.error('Presentation', event.t, error)
        }
      }
    } finally {
      this.cancel()
      this.idle = true
      this.skip = false
      patch({ busy: false, event: '' })
    }
  }
}
export const playback = new Playback()

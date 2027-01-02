import { gsap } from 'gsap'
import { patch } from '../app/session'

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
  private bounded(
    ms: number,
    start: (done: () => void, progress: (timeout: number) => void) => void | (() => void),
  ) {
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
      // A stalled tab must release the queue. An active but slow device
      // gets to finish its remaining frames without a jump to the end.
      let deadline = performance.now() + ms
      const check = () => {
        const remaining = deadline - performance.now()
        if (remaining > 0) handle = setTimeout(check, Math.ceil(remaining))
        else finish()
      }
      this.pending.add(finish)
      try {
        handle = setTimeout(check, ms)
        cleanup = start(finish, (timeout) => {
          deadline = performance.now() + timeout
        })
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
    const from = node.x
    const ease = gsap.parseEase('sine.inOut')
    return this.frames(ms, (p) => {
      node.x = p === 1 ? to : from + (to - from) * ease(p)
      draw()
    })
  }
  frames(ms: number, draw: (progress: number) => void) {
    const token = this.generation
    if (!ms || this.skip) return Promise.resolve()
    let elapsed = 0
    // A long rendering frame must not consume the whole approach. Let the
    // motion stretch briefly on slower GPUs, with a bounded watchdog.
    const stallMs = 5000
    return this.bounded(Math.max(ms + 250, stallMs), (done, progress) => {
      let last = performance.now()
      const tick = () => {
        const now = performance.now()
        if (now <= last) return
        elapsed = Math.min(ms, elapsed + Math.min(ms / 10, now - last))
        last = now
        draw(elapsed / ms)
        if (elapsed === ms) done()
        else {
          // A first draw of the next combatant can block software WebGL for
          // longer than the entire walk. Once moving, time out only after a
          // sustained stall. Skip and tab visibility still cancel immediately.
          progress(stallMs)
        }
      }
      gsap.ticker.add(tick)
      return () => {
        gsap.ticker.remove(tick)
        // The wall clock can outrun the ticker on a throttled tab. Complete
        // travel before starting impact, but never move a cancelled actor.
        if (this.generation === token && elapsed < ms) draw(1)
      }
    })
  }
  // Возврат бойца можно совместить с уроном и следующим сразу за ним
  // падением. Спасбросок, смена цели или ход всегда ждут окончания отхода.
  // Следующее действие начнётся только после завершения обоих движений.
  private transition?: { event: string; run: () => Promise<void>; through?: string }
  alongsideNext(event: string, run: () => Promise<void>, through?: string) {
    this.transition = { event, run, through }
  }
  async play<E extends { t: string }>(events: E[], show: (event: E, index: number) => Promise<void>) {
    if (!this.idle) throw Error('Overlapping playback')
    this.idle = false
    const token = this.generation
    patch({ busy: true })
    try {
      for (const [index, event] of events.entries()) {
        const tail = this.transition
        this.transition = undefined
        if (tail && event.t !== tail.event) await tail.run()
        this.skip = this.fastForward || token !== this.generation
        patch({ event: event.t })
        const parallel = tail?.event === event.t ? tail.run() : undefined
        try {
          await show(event, index)
        } catch (error) {
          console.error('Presentation', event.t, error)
        } finally {
          if (parallel && tail?.through && events[index + 1]?.t === tail.through && !this.transition)
            this.alongsideNext(tail.through, () => parallel)
          else await parallel
        }
      }
      await this.transition?.run()
    } finally {
      this.transition = undefined
      this.cancel()
      this.idle = true
      this.skip = false
      patch({ busy: false, event: '' })
    }
  }
}
export const playback = new Playback()

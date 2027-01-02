import { gameRect } from '../app/desktop'
import { Application, Container, Graphics, RendererType } from 'pixi.js'
import { useEffect } from 'react'
import { patch, useSession } from '../app/session'
import { playback } from './playback'
import { Actor } from './atlas'
import { travelPlan, walkingPose } from './travel'
import type { Weight } from './melee'
// Дистанция до цели в долях высоты каждой модели. У длинного оружия
// точка удара дальше от корпуса, короткий выпад требует сближения.
const reachByWeight = {
  light: { hero: 0.37, enemy: 0.26 },
  normal: { hero: 0.44, enemy: 0.32 },
  heavy: { hero: 0.47, enemy: 0.43 },
}
export function distance(dx: number, heroHeight: number, foeHeight: number, hero: boolean, weight: Weight) {
  const range = reachByWeight[weight]
  const reach = hero
    ? heroHeight * range.hero + foeHeight * 0.17
    : heroHeight * 0.13 + foeHeight * range.enemy
  return Math.sign(dx) * Math.max(Math.abs(dx) * 0.18, Math.abs(dx) - reach)
}
class Stage {
  private app = new Application()
  private actors = new Map<SVGSVGElement, Actor>()
  private camera = new Container()
  private current?: Actor
  private stopped = false
  private hasGPU = false
  private dust = new Graphics()
  private scene: HTMLElement
  private observer: ResizeObserver
  private models: MutationObserver
  private crypt?: ReturnType<typeof import('./crypt').createCrypt>
  private triedCrypt = false
  private frame = 0
  private roomWidth = 0
  private roomHeight = 0
  private unwatch: () => void
  constructor(scene: HTMLElement) {
    this.scene = scene
    this.models = new MutationObserver(() => this.sync())
    this.observer = new ResizeObserver(() => {
      cancelAnimationFrame(this.frame)
      this.frame = requestAnimationFrame(() => {
        // ResizeObserver also delivers initial and subpixel notifications.
        if (this.roomWidth === this.scene.clientWidth && this.roomHeight === this.scene.clientHeight) return
        if (this.current) this.stop()
        this.resize()
      })
    })
    this.unwatch = useSession.subscribe((s, last) => {
      if (s.screen !== last.screen || s.settings.quality !== last.settings.quality) {
        this.stop()
        this.resize()
        this.sync()
      }
    })
  }
  async mount() {
    try {
      await this.app.init({
        preference: 'webgl',
        backgroundAlpha: 0,
        antialias: true,
        autoStart: false,
        // CSS owns the canvas bounds. Only its backing store follows the device resolution.
        autoDensity: false,
      })
      if (this.stopped) {
        this.app.destroy(true)
        return
      }
      const canvas = this.app.canvas
      canvas.addEventListener('webglcontextlost', this.lost)
      canvas.addEventListener('webglcontextrestored', this.recover)
      canvas.setAttribute('aria-hidden', 'true')
      this.scene.append(canvas)
      this.app.stage.addChild(this.camera)
      this.camera.addChild(this.dust)
      this.app.ticker.maxFPS = 30
      this.app.ticker.add(() => {
        this.current?.draw()
        this.dust.y = -((performance.now() / 40) % 80)
      })
      this.hasGPU = true
      patch({ renderer: this.app.renderer.type === RendererType.WEBGL ? 'WebGL' : 'Canvas' })
    } catch {
      patch({ renderer: 'SVG' })
    }
    if (this.stopped) return
    this.observer.observe(this.scene)
    for (const id of ['sc-hero', 'sc-enemies'])
      this.models.observe(document.getElementById(id)!, { childList: true })
    this.sync()
    this.resize()
  }
  private lost = (event: Event) => {
    event.preventDefault()
    this.hasGPU = false
    this.stop()
    this.app.stop()
    this.app.canvas.hidden = true
    patch({ renderer: 'SVG' })
  }
  private recover = () => {
    this.hasGPU = true
    this.app.canvas.hidden = false
    patch({ renderer: this.app.renderer.type === RendererType.WEBGL ? 'WebGL' : 'Canvas' })
    this.resize()
  }
  private resize() {
    this.roomWidth = this.scene.clientWidth
    this.roomHeight = this.scene.clientHeight
    const high = useSession.getState().settings.quality === 'high'
    this.crypt?.update(high)
    if (high && !this.triedCrypt && this.scene.clientWidth && this.hasGPU) {
      this.triedCrypt = true
      void import('./crypt')
        .then(({ createCrypt }) => {
          if (this.stopped) return
          this.crypt = createCrypt(this.scene)
          this.crypt?.update(useSession.getState().settings.quality === 'high')
        })
        .catch(() => {
          this.scene.classList.remove('has-crypt')
        })
    }
    if (!this.hasGPU) return
    const w = this.scene.clientWidth,
      h = this.scene.clientHeight
    const { quality } = useSession.getState().settings
    if (!w || !h || document.hidden) {
      this.app.stop()
      return
    }
    this.app.renderer.resize(
      w,
      h,
      Math.min(devicePixelRatio, quality === 'high' ? 2 : 1, 4096 / Math.max(w, h)),
    )
    this.dust.clear()
    if (quality === 'high' && !this.scene.classList.contains('no-anim')) {
      for (let i = 0; i < 60; i++)
        this.dust
          .circle((i * 829) % w, (i * 269) % (h + 80), (i % 3) * 0.38 + 0.45)
          .fill({ color: 0xffce73, alpha: 0.11 + (i % 6) * 0.05 })
    }
    if (quality === 'low' || this.scene.classList.contains('no-anim')) {
      this.app.stop()
      this.app.render()
    } else this.app.start()
  }
  private sync() {
    const nodes =
      useSession.getState().screen === 'scr-game'
        ? [...this.scene.querySelectorAll<SVGSVGElement>('.hero-sp,.enemy-sp')]
        : []
    for (const [node, actor] of this.actors)
      if (!nodes.includes(node)) {
        if (actor === this.current) this.stop()
        this.actors.delete(node)
        actor.destroy()
      }
    for (const node of nodes)
      if (!this.actors.has(node)) {
        const actor = new Actor(node)
        this.actors.set(node, actor)
        this.camera.addChild(actor.root)
        if (this.hasGPU)
          void actor.load().catch(() => {
            node.dataset.fallback = 'svg'
          })
      }
  }
  visibility = () => {
    if (document.hidden) this.stop()
    this.resize()
  }
  skip() {
    playback.skipTurn()
    this.stop()
  }
  stop() {
    playback.cancel()
    if (this.current) this.current.svg.dataset.offset = '0'
    const wasProjected = this.current?.root.visible
    this.current?.end()
    if (wasProjected && this.hasGPU && !this.stopped) this.app.render()
    if (this.current) this.crypt?.shadows.place(this.current.svg)
    if (this.hasGPU) this.app.ticker.maxFPS = 30
    this.current = undefined
    for (const animation of this.scene.getAnimations({ subtree: true }))
      if (!('animationName' in animation)) animation.cancel()
    // WebKit может пропустить cancel, если пропуск нажат до первого кадра.
    for (const layer of this.scene.querySelectorAll('[data-technique],[data-guard-fx]')) layer.remove()
    this.scene.querySelector('#sc-fx')?.replaceChildren()
    this.scene.querySelector('#sc-banner-host')?.replaceChildren()
  }
  private async travel(actor: Actor, to: number, speed: number, returning: boolean) {
    const from = actor.motion.x
    const dx = to - from
    if (!speed || !dx || playback.instant) return
    const plan = travelPlan(dx, actor.svg.clientHeight, returning)
    const pose = walkingPose(actor.svg, dx, plan)
    try {
      await playback.tween(actor.motion, to, plan.ms / speed, () => {
        if (actor !== this.current) return
        pose.seek((actor.motion.x - from) / dx)
        if (!actor.root.visible) actor.draw()
        this.crypt?.shadows.place(actor.svg, actor.root.visible ? actor.motion.x : 0)
        if (import.meta.env.DEV || navigator.webdriver) actor.svg.dataset.offset = String(actor.motion.x)
      })
    } finally {
      pose.stop()
    }
  }
  async approach(from: SVGSVGElement, to: SVGSVGElement, hero: boolean, speed: number, weight: Weight) {
    if (!speed || !from || !to || playback.instant) return false
    // В середине серии сохраняем и позицию, и выбранный слой отрисовки.
    if (this.current?.svg === from) return true
    // При быстром клике после загрузки первый ResizeObserver может прийти уже
    // во время шага. Сохраняем видимые границы до начала движения.
    if (this.roomWidth !== this.scene.clientWidth || this.roomHeight !== this.scene.clientHeight)
      this.resize()
    this.sync()
    const actor = this.actors.get(from)
    if (!actor) return false
    this.current = actor
    const a = gameRect(from),
      b = gameRect(to)
    const dx = distance(
      b.left + b.width / 2 - a.left - a.width / 2,
      hero ? a.height : b.height,
      hero ? b.height : a.height,
      hero,
      weight,
    )
    const webgl = this.hasGPU && useSession.getState().settings.quality === 'high'
    actor.begin(gameRect(this.scene), webgl)
    if (this.hasGPU) this.app.ticker.maxFPS = 60
    if (actor.root.visible) {
      // Draw the first pose in the same frame in which the SVG is hidden.
      actor.draw()
      this.app.render()
    }
    if (import.meta.env.DEV || navigator.webdriver) from.dataset.layer = actor.root.visible ? 'pixi' : 'svg'
    await this.travel(actor, dx, speed, false)
    return this.current === actor
  }
  async back(speed: number) {
    const actor = this.current
    if (!actor) return
    try {
      await this.travel(actor, 0, speed, true)
    } finally {
      const wasProjected = actor.root.visible
      actor.end()
      if (wasProjected && this.hasGPU) this.app.render()
      this.crypt?.shadows.place(actor.svg)
      if (this.hasGPU) this.app.ticker.maxFPS = 30
      if (import.meta.env.DEV || navigator.webdriver) actor.svg.dataset.offset = '0'
      this.current = undefined
    }
  }
  dispose() {
    this.stopped = true
    this.stop()
    this.unwatch()
    cancelAnimationFrame(this.frame)
    this.crypt?.dispose()
    this.observer.disconnect()
    this.models.disconnect()
    for (const actor of this.actors.values()) actor.destroy()
    if (this.app.renderer) {
      this.app.canvas.removeEventListener('webglcontextlost', this.lost)
      this.app.canvas.removeEventListener('webglcontextrestored', this.recover)
      this.app.destroy(true, { children: true })
    }
  }
}
export let stage: Stage
export function useStage() {
  useEffect(() => {
    stage = new Stage(document.getElementById('scene')!)
    void stage.mount()
    document.addEventListener('visibilitychange', stage.visibility)
    return () => {
      document.removeEventListener('visibilitychange', stage.visibility)
      stage.dispose()
    }
  }, [])
}

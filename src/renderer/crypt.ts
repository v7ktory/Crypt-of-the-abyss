import { lightVolume } from './lightVolume'
import { FloorShadows } from './floorShadows'
import {
  Color,
  FogExp2,
  HemisphereLight,
  PerspectiveCamera,
  PointLight,
  Scene,
  SpotLight,
  Vector3,
  WebGLRenderer,
  PCFSoftShadowMap,
} from 'three'
import { hallAt } from './hall'
import { hallGeometry } from './hallGeometry'
import { cryptGeometry, fires } from './cryptGeometry'

export function createCrypt(host: HTMLElement) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'low-power' })
  if (!context) return
  const renderer = new WebGLRenderer({ canvas, context })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap
  // Light positions and architecture are fixed in world space.
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const room = cryptGeometry()
  let details: ReturnType<typeof hallGeometry> | undefined
  let drawnDepth = 0
  const scene = new Scene()
  scene.background = new Color('#11162a')
  scene.fog = new FogExp2('#16162c', 0.024)
  scene.add(room.group)
  const camera = new PerspectiveCamera(46, 1, 0.2, 48)
  camera.position.set(0, 3, 10)
  const ambient = new HemisphereLight('#b7cfff', '#9a736f', 0.54)
  const shaft = new SpotLight('#a3d8ff', 147, 30, 0.97, 0.62)
  shaft.position.set(-1.6, 8.35, 1.8)
  shaft.target.position.set(0.9, 0, -3.9)
  shaft.castShadow = true
  shaft.shadow.mapSize.set(1024, 1024)
  shaft.shadow.normalBias = 0.025
  shaft.shadow.bias = -0.00022
  const deep = new PointLight('#44abff', 54, 7)
  deep.position.set(0, 3.8, -8)
  const gate = new SpotLight('#6acfff', 270, 16, 0.68, 0.66)
  gate.position.set(0, 4.7, -8)
  gate.target.position.set(0, 0, -0.8)
  gate.castShadow = true
  gate.shadow.mapSize.set(1024, 1024)
  gate.shadow.bias = -0.00015
  gate.shadow.normalBias = 0.018
  const volume = lightVolume(gate.position, gate.color)
  scene.add(ambient, shaft, shaft.target, deep, gate, gate.target, volume.mesh)
  const layer = document.createElement('div')
  layer.className = 'crypt-3d'
  layer.setAttribute('aria-hidden', 'true')
  layer.append(canvas)
  const shadows = new FloorShadows(host, layer)
  const lamps = fires.map((x) => {
    const light = new PointLight('#ff8c35', 21, 7.8)
    light.position.set(x, 4.27, -2.93)
    scene.add(light)
    const flame = document.createElement('div')
    flame.className = 'crypt-fire'
    flame.style.animationDelay = x * 0.13 + 's'
    const glow = document.createElement('div')
    glow.className = 'torch-aura'
    glow.style.animationDelay = flame.style.animationDelay
    layer.append(glow, flame)
    return { flame, glow, light, x }
  })
  host.prepend(layer)
  let frame = 0,
    last = '',
    lost = false
  function draw() {
    const w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h || document.hidden || lost || layer.hidden) return
    const scale = Math.min(devicePixelRatio, 1.6, 1920 / w, 1280 / h)
    const tint = host.style.getPropertyValue('--tint') || '#2a2015'
    const accent = host.style.getPropertyValue('--accent') || '#c98f3c'
    const cursed = host.classList.contains('cursed')
    const depth = Number(host.dataset.depth) || 1
    const hTheme = hallAt(depth)
    const key = [w, h, scale, tint, accent, cursed, depth].join('/')
    if (key === last) return
    if (depth !== drawnDepth) {
      const panels = host.querySelectorAll<HTMLCanvasElement>('.hall-niche')
      if (panels.length !== 2) return
      const next = hallGeometry(hTheme, depth, panels)
      if (details) {
        scene.remove(details.group)
        details.dispose()
      }
      details = next
      scene.add(details.group)
      room.stone.color.set('#ffffff').lerp(new Color(hTheme.rock), 0.4)
      room.metal.color.set('#ffffff').lerp(new Color(hTheme.trim), 0.29)
      scene.background = new Color('#090714').lerp(new Color(hTheme.gate), 0.032)
      scene.fog!.color.set('#141221').lerp(new Color(hTheme.rock), 0.18)
      renderer.shadowMap.needsUpdate = true
      drawnDepth = depth
      layer.dataset.depth = String(depth)
    }
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    // A curse or floor change only needs a redraw, not a new drawing buffer.
    const width = Math.round(w * scale)
    const height = Math.round(h * scale)
    if (canvas.width !== width || canvas.height !== height) renderer.setSize(width, height, false)
    ambient.color.set(hTheme.sky).lerp(new Color(tint), 0.24)
    deep.color.set(cursed ? '#ff3035' : hTheme.gate)
    gate.color.set(cursed ? '#ff3e1a' : hTheme.gate)
    shaft.color.set(cursed ? '#fe7568' : hTheme.sky)
    for (const { flame, glow, light, x } of lamps) {
      light.color.set(cursed ? '#ff3725' : hTheme.torch)
      glow.style.background = 'radial-gradient(closest-side,' + light.color.getStyle() + ', transparent)'
      const p = new Vector3(x, 3.9, -3.18).project(camera)
      flame.style.left = (p.x + 1) * 50 + '%'
      flame.style.top = (1 - p.y) * 50 + '%'
      flame.style.height = h * 0.094 + 'px'
      glow.style.left = flame.style.left
      glow.style.top = flame.style.top
      glow.style.height = h * 0.43 + 'px'
    }
    renderer.render(scene, camera)
    last = key
    host.classList.add('has-crypt')
    shadows.enable(true)
  }
  function schedule() {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(draw)
  }
  const theme = new MutationObserver(schedule)
  theme.observe(host, { attributes: true, attributeFilter: ['class', 'style', 'data-depth'] })
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    shadows.enable(false)
    lost = true
    host.classList.remove('has-crypt')
  })
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false
    renderer.shadowMap.needsUpdate = true
    last = ''
    schedule()
  })
  return {
    shadows,
    update(enabled: boolean) {
      shadows.enable(enabled && !lost && !!last)
      layer.hidden = !enabled
      if (!enabled) host.classList.remove('has-crypt')
      else if (!lost) {
        if (last) host.classList.add('has-crypt')
        schedule()
      }
    },
    dispose() {
      cancelAnimationFrame(frame)
      shadows.enable(false)
      theme.disconnect()
      host.classList.remove('has-crypt')
      layer.remove()
      shaft.shadow.dispose()
      gate.shadow.dispose()
      volume.dispose()
      details?.dispose()
      room.dispose()
      renderer.dispose()
    },
  }
}

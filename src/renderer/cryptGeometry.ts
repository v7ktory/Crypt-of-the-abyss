import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  TorusGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Geometry is built once. A local sequence gives stone and damage variation
// without advancing the run's loot or combat generator.
function sequence() {
  let state = 183
  return () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296
}

function stoneTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const random = sequence()
  ctx.fillStyle = '#bbbbbb'
  ctx.fillRect(0, 0, 256, 256)
  for (const size of [32, 16, 8, 4, 2, 1]) {
    for (let y = 0; y < 256; y += size)
      for (let x = 0; x < 256; x += size) {
        const value = Math.floor(random() * 255)
        ctx.fillStyle = `rgba(${value},${value},${value},${size > 4 ? 0.11 : 0.26})`
        ctx.fillRect(x, y, size, size)
      }
  }
  for (let i = 0; i < 350; i++) {
    ctx.fillStyle = random() > 0.36 ? '#22160d66' : '#ffffff65'
    ctx.fillRect(random() * 256, random() * 256, 1 + random() * 7, 1 + random() * 2)
  }
  const map = new CanvasTexture(canvas)
  map.wrapS = map.wrapT = RepeatWrapping
  return map
}

export const fires = [-11, -3.65, 3.65, 11]
export function cryptGeometry() {
  const group = new Group()
  const random = sequence()
  const map = stoneTexture()
  const stone = new MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.042,
    roughness: 0.79,
    vertexColors: true,
  })
  const metal = new MeshStandardMaterial({ metalness: 0.46, roughness: 0.49, vertexColors: true })
  const cloth = new MeshStandardMaterial({ side: DoubleSide, vertexColors: true, roughness: 1 })
  const batches = new Map<MeshStandardMaterial, BufferGeometry[]>()
  // Merge the hundreds of individual blocks into one draw call per material.
  function add(
    shape: BufferGeometry,
    x: number,
    y: number,
    z: number,
    color: string,
    material = stone,
    angle = 0,
  ) {
    const geometry = shape.index ? shape.toNonIndexed() : shape
    if (shape !== geometry) shape.dispose()
    geometry.rotateZ(angle).translate(x, y, z)
    const rgb = new Color(color).multiplyScalar(0.82 + random() * 0.29)
    const colors = new Float32Array(geometry.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i)
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
    if (!batches.has(material)) batches.set(material, [])
    batches.get(material)!.push(geometry)
    return geometry
  }
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    r = 0.055,
    material = stone,
  ) {
    return add(r ? new RoundedBoxGeometry(w, h, d, 1, r) : new BoxGeometry(w, h, d), x, y, z, color, material)
  }
  const granite = '#827d80',
    trim = '#aaa196',
    iron = '#61565a',
    brass = '#cf9350'
  // An open arch, with a second gallery beyond it.
  for (const side of [-1, 1]) {
    block(15 * side, 5, -5.85, 26, 10, 0.5, '#302b34', 0)
    for (let row = 0; row < 11; row++) {
      let edge = 2
      for (let col = 0; col < 10; col++) {
        const w = col === 0 && row % 2 ? 1 : 1.75 + random() * 0.66
        block(
          side * (edge + w / 2),
          row * 0.97 + 0.48,
          -5.42 + random() * 0.11,
          w - 0.024,
          0.95,
          0.65,
          granite,
          0.07,
        )
        edge += w
      }
    }
    for (let i = 0; i < 7; i++) {
      block(2.26 * side, 0.36 + 0.72 * i, -4.99, 0.64, 0.706, 1.14, trim)
      block(1.48 * side, 0.29 + 0.58 * i, -9.6, 0.59, 0.56, 1, granite)
    }
    block(2.25 * side, 4.87, -4.99, 0.91, 0.32, 1.52, trim)
    block(2.3 * side, 3, -8, 0.6, 6, 6, granite, 0)
  }
  function arch(z: number, y: number, r: number, width: number) {
    for (let i = 0; i < 15; i++) {
      const a = ((i + 0.5) * Math.PI) / 15
      const key = i === 7
      const voussoir = block(0, 0, 0, 1, 1, 1, trim, key ? 0.08 : 0.05)
      const v = voussoir.attributes.position
      const height = key ? width * 1.35 : width
      for (let j = 0; j < v.count; j++) {
        const radius = r + v.getY(j) * height
        v.setXYZ(j, v.getX(j) * (radius * 0.21 - 0.016), radius, v.getZ(j) * (key ? 1.54 : 1.25))
      }
      voussoir.rotateZ(a - Math.PI / 2).translate(0, y, z)
    }
  }
  arch(-5, 5, 2.25, 0.68)
  arch(-9.6, 4, 1.49, 0.6)
  block(0, 9, -5.5, 4, 4, 1, granite)
  for (let step = 0; step < 7; step++)
    block(0, 0.1 + step * 0.19, -6 - step * 0.69, 4.2, 0.22, 0.71, trim, 0.035)
  for (let i = -5; i <= 5; i++) {
    const x = i * 0.34
    block(x, 3.46, -5.17, 0.071, 6.51, 0.1, iron, 0.014, metal)
    add(new ConeGeometry(0.12, 0.43, 4), x, 0.22, -5.17, iron, metal, Math.PI)
  }
  for (const y of [0.64, 3.64, 4, 5.25]) block(0, y, -5.04, 4, 0.114, 0.11, iron, 0.02, metal)
  // Deep side pillars, plinths, bronze collars, wall-mounted fire bowls.
  for (const x of fires) {
    for (let i = 0; i < 8; i++) block(x, i * 1.25 + 0.625, -4.49, 1.15, 1.236, 1.27, granite, 0.075)
    for (const y of [0.25, 0.61, 5.92, 6.29, 6.63]) {
      const w = y === 0.25 || y === 6.63 ? 1.92 : 1.57
      block(x, y, -4.49, w, y === 0.25 ? 0.5 : 0.31, w, trim)
    }
    for (const y of [0.83, 2.55, 5.69, 6.46]) block(x, y, -4.49, 1.33, 0.1, 1.44, brass, 0.019, metal)
    block(x, 3.64, -3.8, 0.44, 1.16, 0.19, iron, 0.04, metal)
    block(x, 3.38, -3.51, 0.19, 0.16, 0.84, iron, 0.025, metal)
    add(new CylinderGeometry(0.36, 0.15, 0.4, 8), x, 3.67, -3.18, iron, metal)
    for (const y of [3.59, 3.88])
      add(
        new CylinderGeometry(y > 3.8 ? 0.41 : 0.26, y > 3.8 ? 0.41 : 0.26, 0.085, 8),
        x,
        y,
        -3.18,
        brass,
        metal,
      )
  }
  for (const side of [-1, 1]) {
    const x = side * 5.58
    block(x, 6.8, -4.51, 2.4, 0.1, 0.13, brass, 0.025, metal)
    const banner = new PlaneGeometry(1.77, 4.45, 20, 10)
    const vertices = banner.attributes.position
    for (let j = 0; j < vertices.count; j++) {
      const dx = vertices.getX(j)
      vertices.setZ(j, Math.cos(11 * dx) * 0.085)
      if (vertices.getY(j) < -2) vertices.setY(j, -2.61 + Math.abs(dx) * 0.58 + random() * 0.17)
    }
    banner.computeVertexNormals()
    add(banner, x, 4.55, -4.56, '#9b2936', cloth)
    add(new TorusGeometry(0.39, 0.036, 5, 12), x, 5.05, -4.42, brass, metal)
    add(new ConeGeometry(0.19, 1.16, 4), x, 5.21, -4.4, brass, metal)
    for (let j = 0; j < 20; j++) {
      const link = new TorusGeometry(0.097, 0.024, 4, 9).scale(1, 1.54, 1)
      if (j % 2) link.rotateY(0.99)
      add(link, side * 1.17, 9.3 - j * 0.239, -4.13, iron, metal)
    }
  }
  // Flagstones cover the foreground up to the camera's near edge.
  block(0, -0.24, 0, 56, 0.3, 25, '#211d26', 0)
  for (let row = 0; row < 9; row++)
    for (let i = -10; i <= 10; i++) {
      const x = (i + 0.5 * (row % 2)) * 2.18,
        z = row * 1.42 - 5.26
      block(x, -0.107 + random() * 0.014, z, 2.164, 0.2, 1.403, '#78747b', 0.036)
    }
  for (const radius of [1.32, 1.45, 1.98]) {
    const ring = new TorusGeometry(radius, 0.019, 4, 64).rotateX(Math.PI / 2)
    add(ring, 0, 0.012, -0.62, brass, metal)
  }
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12
    const mark = new ConeGeometry(i % 3 ? 0.07 : 0.14, i % 3 ? 0.22 : 0.41, 3).rotateX(Math.PI / 2).rotateY(a)
    add(mark, Math.sin(a) * 1.71, 0.015, Math.cos(a) * 1.71 - 0.62, brass, metal)
  }
  for (let i = 0; i < 60; i++) {
    const size = 0.07 + random() * 0.26
    const rock = new BoxGeometry(size, size * 0.7, size * 0.91).rotateY(random() * 3)
    add(
      rock,
      (i % 2 ? 1 : -1) * (2.2 + random() * 8),
      size * 0.29,
      -4.4 + random() * 1.5,
      granite,
      stone,
      random() * 0.9,
    )
  }
  for (const [material, parts] of batches) {
    const mesh = new Mesh(mergeGeometries(parts), material)
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
    parts.forEach((p) => p.dispose())
  }
  return {
    group,
    dispose() {
      map.dispose()
      for (const mesh of group.children)
        if (mesh instanceof Mesh) {
          mesh.geometry.dispose()
          mesh.material.dispose()
        }
    },
  }
}

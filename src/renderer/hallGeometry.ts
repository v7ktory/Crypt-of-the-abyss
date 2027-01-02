import { sceneryRandom } from './sceneryRandom'
import {
  BoxGeometry,
  type BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  CatmullRomCurve3,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Hall } from '../content/halls'

// Сменный декор. Отдельно объединяем камень и огоньки свечей, оставляем две текстуры стен.
export function hallGeometry(h: Hall, depth: number, panels: NodeListOf<HTMLCanvasElement>) {
  const group = new Group()
  const flames: BufferGeometry[] = []
  const parts: BufferGeometry[] = []
  const { rock, trim, gate, motif, air } = h
  const frost = air === 'snow'
  const random = sceneryRandom(depth * 9721)
  function add(shape: BufferGeometry, x: number, y: number, z: number, color: string, angle = 0) {
    const g = shape.index ? shape.toNonIndexed() : shape
    if (g !== shape) shape.dispose()
    g.rotateZ(angle).translate(x, y, z)
    const tint = new Color(color)
    const colors = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i)
    g.setAttribute('color', new Float32BufferAttribute(colors, 3))
    parts.push(g)
  }
  function spike(x: number, y: number, z: number, w: number, len: number, angle: number, color: string) {
    add(new ConeGeometry(w, len, 5).translate(0, len / 2, 0), x, y, z, color, angle)
  }
  function skull(x: number, y: number, z: number, s: number) {
    const bone = frost ? '#abd4d6' : '#dfcdb1'
    add(new DodecahedronGeometry(0.42 * s, 1).scale(1, 0.94, 0.71), x, y, z, bone)
    add(new BoxGeometry(0.44 * s, 0.23 * s, 0.36 * s), x, y - 0.32 * s, z + 0.06 * s, bone)
    for (const side of [-1, 1]) {
      add(
        new DodecahedronGeometry(0.123 * s).scale(1, 0.83, 0.62),
        x + side * 0.157 * s,
        y - 0.04 * s,
        z + 0.258 * s,
        '#20171b',
        0.26 * side,
      )
      for (let tooth = 1; tooth < 4; tooth++)
        add(
          new BoxGeometry(0.055 * s, 0.138 * s, 0.07 * s),
          x + side * (tooth - 0.5) * 0.069 * s,
          y - 0.405 * s,
          z + 0.248 * s,
          bone,
        )
    }
    spike(x, y - 0.23 * s, z + 0.292 * s, 0.06 * s, 0.119 * s, 0, '#281b20')
  }
  panels.forEach((canvas, i) => {
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    const mesh = new Mesh(new PlaneGeometry(2.42, 6.05), new MeshBasicMaterial({ map, alphaTest: 0.36 }))
    mesh.position.set(i ? 5.68 : -5.68, 4.818, -4.65)
    group.add(mesh)
  })
  // Замковый камень над решёткой.
  const crest = 7.15
  add(new CylinderGeometry(0.7, 0.74, 0.24, 10).rotateX(Math.PI / 2), 0, crest, -4.01, rock)
  add(new TorusGeometry(0.61, 0.052, 6, 16), 0, crest, -3.86, trim)
  if (motif === 'bones' || motif === 'gate') skull(0, crest + 0.04, -3.8, 1.18)
  else {
    const count = motif === 'glass' ? 8 : motif === 'roots' ? 5 : 6
    for (let i = 0; i < count; i++) {
      const a = (2 * Math.PI * i) / count
      spike(0, crest, -3.77, 0.107, 0.56, a, i % 2 ? trim : gate)
    }
    add(new DodecahedronGeometry(0.169), 0, crest, -3.68, trim)
  }
  for (const side of [-1, 1]) {
    // Опоры и свод дают локальные тени от выступающей породы.
    if (frost || motif === 'crystal' || motif === 'forge') {
      for (let i = 0; i < 17; i++) {
        const x = side * (0.4 + i * 0.407)
        const long = i < 6 ? 0.42 : 1
        const len = (0.38 + random() * 1.7) * long
        spike(
          x,
          8.52,
          -3.68,
          0.09 + random() * 0.29,
          len,
          Math.PI + random() * 0.26 - 0.13,
          i % 3 ? rock : trim,
        )
      }
      for (const x of [2.83, 4.57, 6.33]) {
        for (let j = 0; j < 7; j++) {
          const w = 0.08 + random() * 0.21
          const height = (0.35 + random() * 1.41) * (x < 3 ? 0.69 : 1)
          spike(
            side * (x + random() * 0.43),
            -0.04,
            -3.58 + random() * 0.73,
            w,
            height,
            side * (random() - 0.5),
            j % 3 === 0 ? gate : rock,
          )
        }
      }
    }
    if (motif === 'roots') {
      for (let j = 0; j < 16; j++) {
        const x = (j % 2 ? 2.16 : 4.54) + (random() - 0.5) * 1.44
        const length = random() * 3.7 + 0.8
        const points = Array.from(
          { length: 8 },
          (_, k) =>
            new Vector3(
              side * (x + Math.sin(k * 1.1 + j) * 0.21),
              8.83 - (length * k) / 7,
              -3.6 + Math.cos(k + j) * 0.2,
            ),
        )
        add(
          new TubeGeometry(new CatmullRomCurve3(points), 15, 0.02 + random() * 0.065, 5, false),
          0,
          0,
          0,
          j % 3 ? rock : trim,
        )
        for (let k = 3; k < 8; k++) {
          const { x, y, z } = points[k]
          add(
            new DodecahedronGeometry(0.084).scale(0.8, 2, 0.48),
            x + 0.065,
            y,
            z,
            k % 2 ? '#627542' : '#94ad4e',
            random() * 2 - 1,
          )
        }
      }
    }
    if (motif === 'bones' || motif === 'glass' || motif === 'gate') {
      for (const y of [0, 1.785]) {
        const x = y ? 5.62 : 3.64
        for (let i = 0; i < 7; i++) {
          const height = 0.14 + random() * 0.42
          const px = side * (x + (i - 3) * 0.153)
          const pz = y ? -4.54 : -3.27 + random() * 0.14
          add(new CylinderGeometry(0.062, 0.076, height, 7), px, y + height / 2, pz, '#e0c29f')
          flames.push(new ConeGeometry(0.039, 0.12, 6).translate(px, y + height + 0.06, pz))
        }
      }
      if (motif === 'bones') {
        skull(side * 2.88, 0.27, -3.51, 0.59)
        skull(side * 4.76, 0.36, -3.97, 0.78)
        skull(side * 5.24, 0.19, -3.63, 0.43)
      }
      if (motif === 'gate') {
        for (let i = 0; i < 5; i++) {
          const a = (i - 2) * 0.24
          spike(
            side * (2.15 * Math.cos(a)),
            4.97 + 2.15 * Math.sin(a),
            -4.1,
            0.14,
            0.62,
            side * (Math.PI / 2 + a),
            '#d0bfa4',
          )
        }
      }
    }
  }
  if (flames.length) {
    group.add(new Mesh(mergeGeometries(flames), new MeshBasicMaterial({ color: '#ffdc80' })))
    flames.forEach((p) => p.dispose())
  }
  const solid = new Mesh(
    mergeGeometries(parts),
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.72, flatShading: true }),
  )
  solid.castShadow = solid.receiveShadow = true
  group.add(solid)
  parts.forEach((p) => p.dispose())
  return {
    group,
    dispose() {
      for (const mesh of group.children)
        if (mesh instanceof Mesh) {
          mesh.geometry.dispose()
          mesh.material.map?.dispose()
          mesh.material.dispose()
        }
    },
  }
}

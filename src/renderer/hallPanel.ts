import { sceneryRandom } from './sceneryRandom'
import type { Hall } from '../content/halls'

// Ниша на стене. Одна текстура для материала Three и облегчённой сцены.
export function paintNiche(canvas: HTMLCanvasElement, h: Hall, depth: number, side: number) {
  canvas.width = 384
  canvas.height = 960
  const c = canvas.getContext('2d')!
  c.scale(2, 2)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  const rand = sceneryRandom(depth * 319 + side * 137)
  const { trim, rock, gate } = h
  const black = '#0a090f'
  const dark = '#15131e'
  function path(d: string, fill: string, stroke = '', w = 1) {
    const p = new Path2D(d)
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    if (stroke) {
      c.lineWidth = w
      c.strokeStyle = stroke
      c.stroke(p)
    }
  }
  function dot(x: number, y: number, r: number, color: string, ry = r) {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, y, r, ry, 0, 0, 2 * Math.PI)
    c.fill()
  }
  function glow(x: number, y: number, r: number, color: string) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, color.slice(0, 7) + '00')
    c.fillStyle = g
    c.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  function skull(x: number, y: number, s: number) {
    c.save()
    c.translate(x, y)
    c.rotate((rand() - 0.5) * 0.51)
    c.scale(s, s)
    path('M-16 -2 Q-19 -20 1 -21 Q20 -19 16 -1 L13 4 14 9 9 10 7 17 -8 17 -10 10 -15 8Z', rock, black, 2)
    path('M-15 -5 Q-11 -24 9 -17 L15 -10 11 -7 2 -6 -2 -1 -10 -5Z M-11 5 -4 9 -9 9Z M-6 10H6L5 15H-5Z', trim)
    path('M-12 -3 Q-2 -3 -3 4 Q-14 10 -12 -3 M3 3 Q3 -3 12 -4 Q14 6 4 6Z M-3 9 0 3 3 9Z', black)
    path('M-3 -19 1 -14 -2 -12 2 -9 M-3 17V13 M0 17V12 M3 17V13', '', dark, 1.3)
    if (rand() > 0.82)
      for (const x of [-7, 8]) {
        glow(x, 1, 7, gate + 'af')
        dot(x, 1, 1.5, '#fffbc3')
      }
    c.restore()
  }
  function rosette(x: number, y: number, r: number, n: number) {
    c.save()
    c.translate(x, y)
    dot(0, 0, r + 4, trim)
    dot(0, 0, r + 2, black)
    for (let i = 0; i < n; i++) {
      c.rotate((2 * Math.PI) / n)
      path(
        `M0 -4 Q${r * -0.41} ${-r * 0.65} 0 ${-r} Q${r * 0.41} ${-r * 0.65} 0 -4`,
        i % 2 ? gate : rock,
        black,
        2,
      )
      dot(0, -r * 0.68, r * 0.047, '#fff4c7', r * 0.16)
    }
    dot(0, 0, r * 0.26, black)
    dot(0, 0, r * 0.2, trim)
    dot(0, 0, r * 0.12, '#fff9dd')
    glow(0, 0, r * 1.35, gate + '68')
    c.restore()
  }
  const arch = 'M8 475 V133 Q8 58 96 10 Q184 58 184 133 V475Z'
  path(arch, black, rock, 15)
  path(arch, '', trim, 2)
  c.save()
  c.clip(new Path2D(arch))
  glow(96, 206, 214, gate + '40')
  if (h.motif === 'bones') {
    for (let row = 0; row < 5; row++) {
      const y = 188 + row * 61
      for (let j = 0; j < 16; j++) {
        c.save()
        c.translate(20 + rand() * 152, y - 4 - rand() * 40)
        c.rotate(rand() * Math.PI)
        path('M-21 -2L-15 0 15 -1 20 -4 21 3 16 2 -17 3 -21 5Z', rock + '99')
        c.restore()
      }
      for (let j = 0; j < 4; j++) skull(34 + j * 41, y - 20 - rand() * 6, 0.93 + rand() * 0.28)
      path(`M10 ${y} h172v10H10Z`, dark, rock, 2)
      path(`M13 ${y}h166`, '', trim, 2)
    }
    rosette(96, 92, 32, 8)
  } else if (h.motif === 'roots') {
    for (let j = 0; j < 25; j++) {
      const x = rand() * 192,
        y = 80 + rand() * 390
      const d = `M${x} 0 C${x - 75} 95 ${x + 78} ${y * 0.6} ${x} ${y}l-9 -23`
      path(d, '', black, 5 + rand() * 12)
      path(d, '', rock, 2 + rand() * 4)
      for (let k = 0; k < 8; k++) {
        const a = x - 9 + rand() * 18,
          b = y - 48 + rand() * 44
        path(`M${a} ${b} q17 -6 15 -17 q-14 0 -15 17`, rand() > 0.5 ? trim + '88' : rock)
      }
    }
    for (let i = 0; i < 55; i++) {
      const x = rand() * 180,
        y = 80 + rand() * 370
      glow(x, y, rand() * 17, gate + '90')
      dot(x, y, rand() * 2, gate)
    }
    for (let k = 0; k < 7; k++) {
      const x = 30 + rand() * 132,
        y = 355 + rand() * 84
      path(`M${x + 11} 485 Q${x - 4} 410 ${x} ${y}`, '', trim, 4)
      dot(x, y, 21, rock, 11)
      dot(x, y + 3, 22, gate, 4)
      glow(x, y, 32, gate + '5a')
    }
  } else if (h.motif === 'glass') {
    for (const x of [44, 96, 148]) {
      for (let j = 0; j < 8; j++) {
        c.save()
        c.translate(x, 175 + j * 39)
        path('M-24 0 0 -31 24 0 0 31Z', rand() > 0.23 ? gate : dark, black, 4)
        path('M-16 0 0 -19 16 0 0 19Z', rock, trim, 1)
        dot(0, 0, 4, trim, 10)
        c.restore()
      }
      path(`M${x - 24} 457V196 q0 -25 24 -41 q24 16 24 41V457`, '', black, 6)
    }
    rosette(96, 114, 62, 12)
    path(
      'M8 319 54 277 42 233 83 200 47 238 63 282 27 307 44 351 18 315Z M184 402 132 366 105 373 152 344 138 362Z',
      black,
    )
    glow(96, 228, 207, gate + '60')
  } else if (h.motif === 'gate') {
    for (let i = 0; i < 6; i++) path(`M${21 + i * 30} 485V70`, '', rock, 24)
    for (const y of [136, 219, 362, 423]) {
      path(`M4 ${y}h184`, '', black, 23)
      path(`M4 ${y - 8}h184`, '', trim, 2)
      for (let i = 0; i < 6; i++) dot(22 + i * 30, y, 4, trim)
    }
    for (const x of [38, 154]) {
      c.save()
      c.translate(x, 282)
      c.scale(x > 96 ? -1 : 1, 1)
      path('M0 16 Q-28 -52 23 -132 Q1 -58 43 -6Z', trim, black, 4)
      c.restore()
    }
    skull(96, 284, 2.7)
    rosette(96, 103, 34, 6)
  } else {
    for (let i = 0; i < 23; i++) {
      const x = rand() * 192,
        y = rand() * 380 + 80
      const d = `M${x} ${y}l-24 38 16 36 -25 36 8 52 -21 30`
      path(d, '', rock, 10)
      path(d, '', gate, rand() * 3)
      glow(x - 16, y + 70, 54, gate + '55')
    }
    if (h.motif === 'forge') {
      for (let i = 0; i < 7; i++) path(`M${15 + i * 27} 480V10`, '', black, 12)
      for (const y of [170, 295, 419]) path(`M0 ${y}h192`, '', dark, 19)
      glow(96, 421, 145, gate + 'd0')
      rosette(96, 129, 46, 8)
    } else {
      for (let i = 0; i < 16; i++) {
        c.save()
        c.translate(rand() * 192, 480)
        c.rotate((rand() - 0.5) * 0.55)
        c.scale(0.54 + rand(), 0.35 + rand())
        path('M-15 0 -20 -121 0 -173 19 -120 14 0Z', rock, black, 3)
        path('M-20 -121 0 -173 -4 -107 1 0 -8 0Z', gate + '96')
        path('M0 -173 19 -120 -4 -107Z', trim)
        c.restore()
      }
    }
  }
  for (let i = 0; i < 5000; i++) {
    c.fillStyle = i % 2 ? '#ffffff18' : '#0a010430'
    c.fillRect(rand() * 192, rand() * 480, rand() * 2, rand() * 2.5)
  }
  const shade = c.createLinearGradient(0, 0, 192, 0)
  shade.addColorStop(0, '#000a')
  shade.addColorStop(0.4, '#0000')
  shade.addColorStop(0.7, '#0001')
  shade.addColorStop(1, '#000b')
  c.fillStyle = shade
  c.fillRect(0, 0, 192, 480)
  c.restore()
}

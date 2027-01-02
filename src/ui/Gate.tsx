import { memo } from 'react'
const series = (n: number) => Array.from({ length: n }, (_, i) => i)
const stone = ['#30343a', '#252b32', '#272c33', '#303239', '#27292e', '#38373a']
// All perspective and masonry are local to the illustration, independent of the run seed.
export const Gate = memo(function Gate() {
  return (
    <svg viewBox="0 0 840 960" className="gate" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="depth" cy=".72" r=".72">
          <stop stopColor="#b6f2e7" />
          <stop offset=".18" stopColor="#57939a" />
          <stop offset=".52" stopColor="#234556" />
          <stop offset="1" stopColor="#070c15" />
        </radialGradient>
        <radialGradient id="fire">
          <stop stopColor="#fff99e" />
          <stop offset=".16" stopColor="#ff9d30" stopOpacity=".84" />
          <stop offset=".46" stopColor="#ec5515" stopOpacity=".29" />
          <stop offset="1" stopColor="#ff5900" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="step" x2="0" y2="1">
          <stop stopColor="#68605a" />
          <stop offset=".18" stopColor="#34363c" />
          <stop offset=".24" stopColor="#11141b" />
          <stop offset="1" stopColor="#222026" />
        </linearGradient>
        <linearGradient id="metal">
          <stop stopColor="#0b1017" />
          <stop offset=".78" stopColor="#24232a" />
          <stop offset="1" stopColor="#739195" />
        </linearGradient>
        <pattern id="wall" width="370" height="242" patternUnits="userSpaceOnUse">
          {series(12).map((i) => (
            <g
              key={i}
              transform={`translate(${(i % 3) * 124 - (i % 6 < 3 ? 0 : 56)} ${Math.floor(i / 3) * 61})`}
            >
              <path
                d="M2 5 7 1H115L121 7V53L116 58H6L1 51Z"
                fill={stone[(i * 5) % 6]}
                stroke="#090b11"
                strokeWidth="4"
              />
              <path d="M4 47V7L8 4H114M105 4l-10 8 4 9-9 5" stroke="#595355" fill="none" opacity=".58" />
            </g>
          ))}
        </pattern>
        <pattern id="bars" width="40" height="700" patternUnits="userSpaceOnUse">
          <path d="M2 0H14V700H2Z" fill="url(#metal)" />
          <path d="M14 455L28 490 40 455M14 400L28 365 40 400" fill="none" stroke="#14181e" strokeWidth="6" />
        </pattern>
        <filter id="grit">
          <feTurbulence baseFrequency=".36" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <path id="arch" d="M190 712V391Q193 211 420 107Q647 211 650 391V712Z" />
        <g id="brazier">
          <circle r="192" fill="url(#fire)" className="glow" />
          <path d="M-11 138L-4 178 6 138 14 33H-14Z" fill="#100f13" stroke="#8e572a" strokeWidth="3" />
          <path
            className="flame"
            d="M-21 25Q-48-2-26-33L-20-9Q4-40-7-84Q23-50 13-27L30-44Q47-1 20 24Z"
            fill="#ff981a"
          />
          <path className="flame" d="M-13 25Q-25 3-10-12L-7-5 5-49Q6-19 18-7L15 25Z" fill="#fff5aa" />
          <path d="M-38 15H38L18 60H-18Z" fill="url(#metal)" stroke="#d99045" strokeWidth="3" />
          <path d="M-27 21L-10 51 0 22 9 51 26 21" stroke="#a56f3d" strokeWidth="3" fill="none" />
          {series(11).map((i) => (
            <circle key={i} cy={-i * 12} cx={Math.sin(i * 3.4) * 32} r={(i % 3) + 1} fill="#ffd675" />
          ))}
        </g>
      </defs>
      <rect width="840" height="960" fill="#131619" />
      <rect width="840" height="960" fill="url(#wall)" />
      {[156, 124, 104, 75, 60, 27].map((w, i) => (
        <use
          key={w}
          href="#arch"
          stroke={['#111319', '#343438', '#1a1b22', '#474443', '#151921', '#303336'][i]}
          strokeWidth={w}
          fill="none"
          strokeDasharray={i === 3 ? '58 4' : undefined}
        />
      ))}
      <use href="#arch" fill="url(#depth)" />
      {series(5).map((i) => (
        <use
          key={i}
          href="#arch"
          transform={`translate(420 612) scale(${0.92 - i * 0.154}) translate(-420 -612)`}
          stroke="#05121c"
          opacity={0.6 - i * 0.096}
          strokeWidth={24 - i * 3}
          fill="none"
        />
      ))}
      <path d="M190 712V391Q193 211 420 107Q647 211 650 391V712L475 676V353L369 353V676Z" fill="url(#bars)" />
      {[1, -1].map((f) => (
        <g key={f} transform={`translate(420 0) scale(${f} 1)`}>
          <path
            d="M-53 691V321L-40 298 -60 246 -81 298 -68 321V695M-232 525L-60 515V534L-232 547M-232 666L-60 640V652L-232 682"
            fill="url(#metal)"
            stroke="#080f18"
            strokeWidth="4"
          />
          <path
            d="M-225 388L-62 422 -231 706M-59 660L-222 399"
            fill="none"
            stroke="#12161d"
            strokeWidth="9"
          />
          <path d="M-320 703V356L-280 309 -238 356V703Z" fill="url(#step)" stroke="#101016" strokeWidth="7" />
          {series(4).map((i) => (
            <path
              key={i}
              transform={`translate(0 ${351 + i * 87})`}
              d="M-331 0H-227L-236 17H-320Z"
              fill="#382f2f"
              stroke="#645147"
              strokeWidth="2"
            />
          ))}
          <use href="#brazier" x="-280" y="426" />
        </g>
      ))}
      <g transform="translate(420 232)" fill="#131a21" stroke="#907654" strokeWidth="4">
        <path d="M0-102L35-34 91 0 35 33 0 107 -35 33 -91 0 -35-34Z" />
        <circle r="53" />
        <circle r="46" />
        <path d="M-19 16Q-52-33 0-35Q52-33 19 16L15 31H-15Z" fill="#ad936c" />
        <path
          d="M-25-10L-6-4 -14 5 -24 2ZM25-10L6-4 14 5 24 2ZM0 2L5 12H-5ZM-8 22V31M0 22V31M8 22V31"
          stroke="#15191d"
        />
      </g>
      {series(10).map((i) => (
        <path
          key={i}
          d={`M${236 - i * 34} ${675 + i * 17 + i * i * 1.6}h${368 + i * 68}l19 ${19 + i * 3.2}H${217 - i * 34}Z`}
          fill="url(#step)"
          stroke="#090c12"
          strokeWidth="2"
        />
      ))}
      <rect width="840" height="960" filter="url(#grit)" opacity=".15" style={{ mixBlendMode: 'overlay' }} />
    </svg>
  )
})

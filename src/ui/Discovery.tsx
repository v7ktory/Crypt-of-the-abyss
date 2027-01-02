import type { ActivateRoom, roomView } from './roomView'

type Find = NonNullable<ReturnType<typeof roomView>['find']>

function Barrel() {
  return (
    <>
      <path
        fill="#392129"
        d="M92 159L86 125 107 136 120 114 130 140 151 121 166 144 205 119 200 162Q150 185 92 159Z"
      />
      <g className="staves">
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const x = 94 + i * 18
          const bend = (i - 3) * 7
          return (
            <g key={i}>
              <path
                d={`M${x} 39q${bend} 58 0 119h18q${bend + 7} -61 0 -119Z`}
                fill={['#79432b', '#be7838', '#a05a2d', '#854224', '#5f3025', '#43252a'][i]}
              />
              <path
                d={`M${x + 5} 52q${bend * 0.82} 37 2 63m2 -35l1 14`}
                fill="none"
                stroke="#f8be68"
                strokeOpacity=".44"
                strokeWidth="1.5"
              />
            </g>
          )
        })}
      </g>
      <g className="hoops">
        {[57, 120, 146].map((y, i) => (
          <g key={y} transform={`translate(150 ${y}) scale(${i === 1 ? 1.07 : 1} 1)`}>
            <path fill="url(#find-iron)" d="M-59 -3Q0 15 56 -3L55 10Q0 31 -59 10Z" />
            <path fill="none" stroke="#d7bb8d" strokeWidth="2" d="M-56 -1Q0 17 53 -1" />
            {[-43, -16, 16, 43].map((x) => (
              <circle
                key={x}
                cx={x}
                cy={Math.abs(x) > 30 ? 7 : 13}
                r="2.6"
                fill="#c69d63"
                strokeWidth="1.2"
              />
            ))}
          </g>
        ))}
        <ellipse cx="149" cy="40" rx="56" ry="15" fill="#93522e" strokeWidth="5" />
        <ellipse cx="149" cy="37" rx="52" ry="12" fill="#59342a" stroke="#e5a354" strokeWidth="3" />
        <path d="M111 43L133 27M137 48L164 28M165 48L188 32" fill="none" strokeWidth="2" />
        <path d="M124 80L177 111M126 112L176 80" stroke="#462024" strokeWidth="7" />
        <path d="M123 79L177 109M125 110L175 79" stroke="#ecad55" strokeWidth="3" />
      </g>
      <g className="remains">
        <path
          d="M64 161l-34 -21 42 5 38 14 -10 8ZM178 163l44 -26 28 1 -47 31ZM114 171l53 -11 9 10 -36 9Z"
          fill="#91522b"
        />
        <ellipse cx="122" cy="163" rx="66" ry="14" fill="none" stroke="#756977" strokeWidth="6" />
      </g>
    </>
  )
}
function Stone({ tomb }: { tomb: boolean }) {
  return (
    <g transform={tomb ? 'translate(0 0)' : 'translate(0 58)'}>
      {tomb && (
        <>
          <path d="M41 96L232 96 220 166 59 166Z" fill="url(#find-stone)" />
          <path d="M232 96L266 74 250 140 220 166Z" fill="#262635" />
          <path d="M59 166L220 166 251 139 252 151 224 176 54 176Z" fill="#55505b" />
          {[74, 180].map((x) => (
            <g key={x} transform={`translate(${x} 108)`}>
              <path d="M0 0H18L15 48H4Z" fill="#857770" />
              <path d="M-4 0H23V9H-4ZM0 46H20V54H0Z" fill="#b08042" />
            </g>
          ))}
          <path
            fill="none"
            stroke="#24202d"
            strokeWidth="2"
            d="M56 126l14 5 -11 8 9 10M216 109l-11 13 9 4 -9 16 6 12M101 155l14 -7 32 12 23 -16"
          />
          <path d="M62 167H217M236 112L256 94" strokeWidth="2" stroke="#b09b7b" />
          <g className="gilding">
            <path d="M106 113L136 99 167 113 158 143 136 163 115 143Z" fill="url(#find-brass)" />
            <path d="M113 116L136 105 159 116 152 139 136 153 121 139Z" fill="#471926" />
            <path
              className="find-rune"
              d="M136 111L145 131 136 145 127 131Z"
              fill="#ff6436"
              stroke="#ffc76c"
            />
          </g>
        </>
      )}
      <path d="M30 99L77 46H278L235 101Z" fill="#120d1b" stroke="#5d524e" strokeWidth="7" />
      <g className="lid">
        <path fill="url(#find-stone)" d="M27 89L82 45H278V66L237 110H31Z" />
        <path fill="#292734" d="M238 88L278 45V66L237 109Z" />
        <path fill="#79727b" d="M27 89L77 42H278L238 89Z" />
        <path d="M47 82L84 49H257L230 82Z" fill="#454252" stroke={tomb ? '#deb269' : '#999488'} />
        <path d="M31 91H237M52 77L84 50H249" fill="none" stroke="#ecd29b" strokeWidth="2" />
        <path fill="none" d="M81 43L126 54 113 68 141 88 136 101M209 88L184 75 210 66 200 58" />
        {tomb ? (
          <g>
            <path d="M95 45L157 12 224 45 202 63H77Z" fill="url(#find-stone)" />
            <path d="M110 52L80 43 118 36 153 47 183 32 215 41 175 56Z" fill="#bd9146" />
            <path d="M129 47Q127 17 152 14Q182 15 174 47L165 54 161 66H141L137 53Z" fill="#c6b59b" />
            <path
              d="M135 37L147 43 144 49 136 47ZM168 37L157 43 159 49 167 47ZM152 48L155 55H149Z"
              fill="#211626"
            />
            <path
              fill="#8a7567"
              stroke="none"
              d="M156 18Q174 22 171 43L165 52L159 54L163 47L169 34L149 27Z"
            />
            <path d="M149 15l4 6 -7 4 5 5M147 59V65M154 59V65" fill="none" strokeWidth="2" />
          </g>
        ) : (
          <path
            className="find-rune"
            d="M77 42L127 57 112 67 142 89 136 101M179 54L156 68 192 76 208 59Z"
            fill="none"
            stroke="#75fbe1"
            strokeWidth="3"
          />
        )}
      </g>
    </g>
  )
}
export function Discovery({ find, activate }: { find: Find; activate: ActivateRoom }) {
  const { kind, trap, spent, action, min, max } = find
  const label = spent
    ? spent === 'salvage'
      ? 'Позолота снята'
      : kind === 'barrel'
        ? 'Обломки бочки'
        : 'Пусто'
    : action
  return (
    <div className="discovery" data-find={kind} data-spent={spent}>
      <button
        type="button"
        className="find-target"
        disabled={!!spent}
        aria-label={label}
        aria-describedby={spent ? undefined : 'find-detail'}
        onClick={(e) => activate('search', e.currentTarget)}
      >
        <svg
          viewBox="0 0 300 192"
          aria-hidden="true"
          stroke="#170f19"
          strokeWidth="3.5"
          strokeLinejoin="round"
        >
          <defs>
            {[
              ['iron', '#d6ba88', '#72676a', '#342f3d'],
              ['stone', '#9b8778', '#5f5960', '#373443'],
              ['brass', '#ffdf8a', '#c98634', '#613525'],
            ].map(([id, a, b, c]) => (
              <linearGradient key={id} id={'find-' + id} x2=".95" y2=".35">
                <stop stopColor={a} />
                <stop offset=".52" stopColor={b} />
                <stop offset="1" stopColor={c} />
              </linearGradient>
            ))}
          </defs>
          <ellipse
            cx="150"
            cy="167"
            rx={kind === 'barrel' ? 85 : 134}
            ry="17"
            fill="#080611aa"
            stroke="none"
          />
          {kind === 'barrel' ? <Barrel /> : <Stone tomb={kind === 'tomb'} />}
        </svg>
        <span className="find-label">
          {label}
          {!spent && (
            <small id="find-detail">
              {min}–{max} зол.
              {trap && (
                <strong>
                  {' '}
                  · Игла · ЛОВ {trap.dc} · до {trap.damage} урона
                </strong>
              )}
            </small>
          )}
        </span>
      </button>
      {!spent && (
        <div className="find-burst" aria-hidden="true">
          {Array.from({ length: 16 }, (_, i) => (
            <i key={i} />
          ))}
        </div>
      )}
    </div>
  )
}

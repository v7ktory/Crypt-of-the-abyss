// Shared by the room prop and its close-up. The hinge sits at (50, 89).
export const chestDefs = `
<linearGradient id="coffer-gold" x2="0" y2="1">
 <stop stop-color="#fff5a8"/><stop offset=".23" stop-color="#d99438"/>
 <stop offset=".48" stop-color="#ffe595"/><stop offset=".55" stop-color="#ae5d21"/><stop offset="1" stop-color="#603016"/>
</linearGradient>
<linearGradient id="coffer-wood" x2=".12" y2="1">
 <stop stop-color="#ba6031"/><stop offset=".48" stop-color="#79311d"/><stop offset="1" stop-color="#300f16"/>
</linearGradient>`

export function chestArt() {
  return `<g class="coffer" stroke="#170e16" stroke-width="2" stroke-linejoin="round">
<g class="inner-lid">
<path fill="url(#coffer-gold)" d="M8 90 5 55Q50 42 95 55L92 90Z"/>
<path fill="#321629" d="M13 86 11 59Q50 49 89 59L87 86Z"/>
<path fill="#160f1d" stroke="#915330" d="M16 82V62H84V82Z"/>
<path fill="#c28543" d="M30 72 44 69 50 61 56 69 70 72 56 75 50 83 44 75Z"/>
</g>
<path fill="#120c17" stroke="#e5a450" d="M8 94 13 83H87L92 94Z"/>
<g class="coffer-lid">
<path fill="url(#coffer-wood)" d="M6 90V75Q6 58 22 58H78Q94 58 94 75V90Z"/>
<path d="M7 78H93M10 67H90M32 84 54 82M47 72H68" stroke="#481b19"/>
<path d="M9 75H91M17 62H83" stroke="#e79046" opacity=".65"/>
<path fill="url(#coffer-gold)" d="M5 89V75Q5 57 20 57H32Q23 63 23 76V89ZM95 89V75Q95 57 80 57H68Q77 63 77 76V89ZM45 89V60H55V89Z"/>
<path fill="url(#coffer-gold)" d="M4 84H96V91H4Z"/>
<path stroke="#63391c" fill="#ffeb88" d="m14 68 4 5-4 5-4-5Zm72 0 4 5-4 5-4-5Z"/>
</g>
<path fill="url(#coffer-wood)" d="M8 92H92L90 130H10Z"/>
<path stroke="#321019" d="M9 105H91M10 117H90M19 111 42 109M59 123 82 120"/>
<path fill="url(#coffer-gold)" d="M6 92H94V99H90V124L94 127V134H77V130H23V134H6V127L10 124V99H6ZM22 99V124H78V99Z" fill-rule="evenodd"/>
<path fill="#382737" stroke="#eeaa52" d="M16 101 21 111 16 121 11 111ZM84 101 89 111 84 121 79 111Z"/>
<path fill="url(#coffer-gold)" d="M26 96H74L63 103 58 115 50 121 42 115 37 103Z"/>
<path fill="#1d1421" d="M47 106a4 4 0 1 1 6 0l1 7h-8Z"/>
<g class="coffer-lock">
<path fill="url(#coffer-gold)" d="M35 83 50 71 65 83 61 95 50 103 39 95Z"/>
<path fill="#8d1531" d="M41 85 50 77 59 85 50 97Z"/>
<path fill="#ff6652" stroke="none" d="M42 85 50 78 54 82 49 88Z"/>
<path stroke="#fff1ba" d="m45 84 5-4"/>
</g></g>`
}

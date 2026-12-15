// Original landscapes for the fictional Riverside House walkthrough.
function scene(sky: string, layers: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="384">
    <rect width="960" height="384" fill="${sky}"/>${layers}
  </svg>`;
}

function gulls(x: number, y: number, color: string) {
  return `<g transform="translate(${x},${y})" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round">
    <path d="M0 0q13 -5 22 6q6 -13 20 -14 M56 17q8 -3 15 4q4 -9 13 -9 M-18 32q7 -4 13 2q4 -7 12 -9"/>
  </g>`;
}

function hills(revised: boolean) {
  // Keep the sun and meadow in place. Lower and soften the ridgeline for the title.
  const ridge = revised
    ? 'M0 209L136 160L274 213L445 142L540 187L720 160L828 208L960 140'
    : 'M0 125L136 20L274 135L445 36L540 103L720 77L828 126L960 45';
  return scene('#f7e7cd', `
    <circle cx="714" cy="135" r="76" fill="#ed915f"/>
    <path fill="#dfa07a" d="${ridge}V384H0Z"/>
    <path fill="#bb735d" d="M0 150Q134 173 260 226T527 214T960 184V384H0Z"/>
    <path fill="#596f64" d="M0 273Q190 151 385 260T766 264T960 244V384H0Z"/>
    <path fill="#253f40" d="M0 232Q157 265 258 320T618 307Q828 224 960 229V384H0Z"/>
    <path fill="#f3c98c" d="M604 278C661 301 286 308 465 384H568C324 307 710 311 604 278"/>
    <path fill="#253f40" d="M92 296l28 -121 29 121M143 301l19 -84 22 84M835 280l28 -145 32 145M805 286l18 -99 25 99"/>
    ${gulls(305, 75, '#69473c')}`);
}

function coast(revised: boolean) {
  const [sky, sun, far, sea, land, cliff, light] = revised
    ? ['#d9eeea', '#ffe4a8', '#8cbbb6', '#4e9f9c', '#245455', '#397577', '#e2f4dc']
    : ['#565575', '#ffb374', '#4b5172', '#303e60', '#16273c', '#26324b', '#c49a98'];
  return scene(sky, `
    <circle cx="${revised ? 663 : 568}" cy="${revised ? 116 : 161}" r="78" fill="${sun}"/>
    <path fill="${far}" d="M0 177L142 143L284 187L428 160L530 196L825 171L960 105V290H0Z"/>
    <path fill="${sea}" d="M0 193H960V384H0Z"/>
    <path fill="${light}" d="M522 209H748L577 216ZM404 234H708L499 241ZM681 256H907L840 262ZM518 306H744L614 312Z"/>
    <path fill="${cliff}" d="M0 109L192 133L310 164L366 227L473 263H0Z"/>
    <path fill="${light}" d="M0 250H437Q99 279 634 337L407 384H0Z"/>
    <path fill="${land}" d="M0 172L130 195L218 267L432 319L543 384H0ZM960 277L833 298L671 384H960Z"/>
    <path fill="#fff2d7" d="M206 151L217 61H240L251 154Z"/>
    <path fill="#d46644" d="M212 101H245L247 120H210ZM206 55L228 38L252 55V64H206Z"/>
    <path fill="${land}" d="M210 59H247V80H210Z"/>
    <path fill="#ffda8b" d="M218 62H239V76H218Z"/>
    ${gulls(413, 83, revised ? land : light)}`);
}

export const illustrations = {
  dawn: hills(false),
  hills: hills(true),
  dusk: coast(false),
  coast: coast(true),
  river: scene('#fae5bf', `
    <circle cx="552" cy="144" r="94" fill="#df8250"/>
    <path fill="#c7996d" d="M0 173L204 77L442 212L754 120L960 163V384H0Z"/>
    <path fill="#739084" d="M0 127Q220 226 456 221T960 120V384H0Z"/>
    <path fill="#296463" d="M0 170Q183 294 498 237T960 220V384H0Z"/>
    <path fill="#f9e5b8" d="M416 224C864 242 56 294 501 384H708C-4 290 1003 250 416 224Z"/>
    <path fill="#184549" d="M0 202L161 266L318 384H0ZM960 194L859 250L733 384H960Z"/>
    ${gulls(278, 96, '#5e4b38')}`),
};

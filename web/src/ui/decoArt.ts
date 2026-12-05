/**
 * Art for the wearable decorations («прикраси»): one 100x100 SVG per id (shop cards, menu overlay and
 * the race textures). Hats and back items attach at the bottom-centre (50,100) of the viewBox.
 * Trail ids hold an icon cluster; TRAIL_PARTICLE holds a single shape of that trail.
 */

const INK = '#2a2344';
const O = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (body: string): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${body}</svg>`;

/** Four-pointed star centred at (x,y), radius r. */
const star = (x: number, y: number, r: number, fill: string, sw = 4): string => {
  const k = r * 0.28;
  return `<path d="M${x} ${y - r}Q${x + k} ${y - k} ${x + r} ${y}Q${x + k} ${y + k} ${x} ${y + r}Q${x - k} ${y + k} ${x - r} ${y}Q${x - k} ${y - k} ${x} ${y - r}Z" fill="${fill}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>`;
};
/** Heart centred at (x,y), width ~ s. */
const heart = (x: number, y: number, s: number, fill: string, sw = 4): string =>
  `<path transform="translate(${x} ${y}) scale(${s / 100})" d="M0 38C-48 8 -34 -40 0 -16C34 -40 48 8 0 38Z" fill="${fill}" stroke="${INK}" stroke-width="${(sw * 100) / s}" stroke-linejoin="round"/>` +
  `<ellipse cx="${x - s * 0.2}" cy="${y - s * 0.17}" rx="${s * 0.07}" ry="${s * 0.05}" transform="rotate(-35 ${x - s * 0.2} ${y - s * 0.17})" fill="#fff" opacity=".85"/>`;
const bubble = (x: number, y: number, r: number, sw = 4): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#bfeaff" fill-opacity=".75" stroke="${INK}" stroke-width="${sw}"/>` +
  `<path d="M${x - r * 0.55} ${y - r * 0.1}A${r * 0.6} ${r * 0.6} 0 0 1 ${x - r * 0.05} ${y - r * 0.55}" fill="none" stroke="#fff" stroke-width="${Math.max(2, r * 0.16)}" stroke-linecap="round"/>`;
const note = (x: number, y: number, s: number, fill: string): string =>
  `<g transform="translate(${x} ${y}) scale(${s / 100})"><path d="M-8 32V-34L34 -44V-8" fill="none" stroke="${INK}" stroke-width="30" stroke-linejoin="round" stroke-linecap="round"/>` +
  `<path d="M-8 32V-34L34 -44V-8" fill="none" stroke="${fill}" stroke-width="14" stroke-linejoin="round" stroke-linecap="round"/>` +
  `<ellipse cx="-22" cy="34" rx="22" ry="17" fill="${fill}" stroke="${INK}" stroke-width="10"/><ellipse cx="20" cy="-6" rx="22" ry="17" fill="${fill}" stroke="${INK}" stroke-width="10"/></g>`;

const BANDS = ['#ff5a5a', '#ff9d3c', '#ffe24a', '#5bd66a', '#4aa8ff', '#9a6bff'];

export const DECO_SVG: Record<string, string> = {
  flower: svg(
    `<path d="M50 100V82" ${O} fill="none"/>` +
      [0, 1, 2, 3, 4]
        .map((i) => {
          const a = (i * 72 - 90) * (Math.PI / 180);
          return `<circle cx="${50 + Math.cos(a) * 19}" cy="${58 + Math.sin(a) * 19}" r="14" fill="#ff7eb6" ${O}/>`;
        })
        .join('') +
      `<circle cx="50" cy="58" r="12" fill="#ffd93d" ${O}/><circle cx="46" cy="54" r="3.5" fill="#fff" opacity=".8"/>`,
  ),
  bow: svg(
    `<path d="M50 70C34 40 8 44 10 66C12 86 34 88 50 70Z" fill="#ff5fa2" ${O}/>` +
      `<path d="M50 70C66 40 92 44 90 66C88 86 66 88 50 70Z" fill="#ff5fa2" ${O}/>` +
      `<path d="M22 56C28 52 34 54 38 60" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>` +
      `<circle cx="50" cy="70" r="11" fill="#ff8cc2" ${O}/>`,
  ),
  party: svg(
    `<path d="M50 14L20 94Q50 104 80 94Z" fill="#a66bff" ${O}/>` +
      `<path d="M41 38L65 52M33 60L72 76" stroke="#ffe24a" stroke-width="7" stroke-linecap="round"/>` +
      `<circle cx="44" cy="84" r="4" fill="#ff7eb6"/><circle cx="60" cy="88" r="4" fill="#5bd66a"/>` +
      `<circle cx="50" cy="12" r="10" fill="#ff5fa2" ${O}/><path d="M36 76L44 40" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/>`,
  ),
  cap: svg(
    `<path d="M14 94C10 54 30 30 52 30C74 30 88 54 86 94Z" fill="#3f8cff" ${O}/>` +
      `<path d="M52 32C46 52 46 74 50 94" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" opacity=".5"/>` +
      `<path d="M26 82C24 62 32 46 46 40" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>` +
      `<path d="M62 84H88C98 84 100 94 92 97H62Z" fill="#2a6ad8" ${O}/>` +
      `<circle cx="52" cy="29" r="6" fill="#ffe24a" ${O}/>`,
  ),
  crown: svg(
    `<path d="M14 96L8 34L34 56L50 18L66 56L92 34L86 96Z" fill="#ffc933" ${O}/>` +
      `<path d="M20 76H80" stroke="${INK}" stroke-width="4" opacity=".35"/>` +
      `<path d="M22 86H78V96H22Z" fill="#ffb21e"/>` +
      `<path d="M14 96L8 34L34 56L50 18L66 56L92 34L86 96Z" fill="none" ${O}/>` +
      `<circle cx="50" cy="66" r="8" fill="#ff4d6d" ${O}/><circle cx="28" cy="72" r="5.5" fill="#4aa8ff" ${O}/><circle cx="72" cy="72" r="5.5" fill="#5bd66a" ${O}/>` +
      `<circle cx="8" cy="32" r="6" fill="#fff6c2" ${O}/><circle cx="50" cy="16" r="6" fill="#fff6c2" ${O}/><circle cx="92" cy="32" r="6" fill="#fff6c2" ${O}/>` +
      `<path d="M24 54L16 42" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>`,
  ),
  balloon: svg(
    `<path d="M50 70C44 80 56 86 50 100" fill="none" ${O} style="stroke-width:3.5"/>` +
      `<path d="M50 66L42 76H58Z" fill="#e8344f" ${O}/>` +
      `<ellipse cx="50" cy="36" rx="28" ry="33" fill="#ff4d6d" ${O}/>` +
      `<path d="M30 30C30 20 36 14 44 12" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/>`,
  ),
  flag: svg(
    `<path d="M50 100V8" ${O} fill="none" style="stroke-width:6"/>` +
      `<circle cx="50" cy="8" r="6" fill="#ffd93d" ${O}/>` +
      `<path d="M53 16Q70 8 78 18T98 18V52Q88 60 78 52T53 54Z" fill="#ff5a5a" ${O}/>` +
      `<path d="M53 36Q70 28 78 38T98 38" fill="none" stroke="#fff" stroke-width="7"/>`,
  ),
  kite: svg(
    `<path d="M50 62C40 72 60 82 48 100" fill="none" ${O} style="stroke-width:3.5"/>` +
      `<path d="M50 4L80 34L50 66L20 34Z" fill="#ff9d3c" ${O}/>` +
      `<path d="M50 4L80 34L50 34Z" fill="#ffd24a"/><path d="M50 66L20 34L50 34Z" fill="#ff7a3c"/>` +
      `<path d="M50 4L80 34L50 66L20 34Z" fill="none" ${O}/>` +
      `<path d="M50 4V66M20 34H80" stroke="${INK}" stroke-width="3"/>` +
      `<path d="M50 66C60 72 52 80 62 84C70 88 66 94 74 94" fill="none" ${O} style="stroke-width:3.5"/>` +
      `<path d="M58 74l-5 8 8-1zM66 88l-4 8 7-2z" fill="#4aa8ff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
  ),
  sparkles: svg(star(34, 62, 28, '#ffe24a') + star(72, 30, 20, '#7ee8ff') + star(76, 76, 15, '#ff9ed2')),
  hearts: svg(heart(36, 42, 46, '#ff5fa2') + heart(70, 66, 40, '#ff8a5a') + heart(30, 82, 24, '#c26bff')),
  bubbles: svg(bubble(38, 60, 28) + bubble(74, 32, 17) + bubble(78, 76, 12)),
  notes: svg(note(36, 56, 50, '#a66bff') + note(72, 38, 38, '#ff5fa2')),
  rainbow: svg(
    [...BANDS]
      .map((c, i) => `<path d="M${6 + i * 6} 90A${44 - i * 6} ${44 - i * 6} 0 0 1 ${94 - i * 6} 90" fill="none" stroke="${c}" stroke-width="7"/>`)
      .join('') +
      `<path d="M3 90A47 47 0 0 1 97 90" fill="none" stroke="${INK}" stroke-width="3" opacity=".0"/>` +
      `<g fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"><circle cx="14" cy="88" r="9"/><circle cx="28" cy="90" r="8"/><circle cx="86" cy="88" r="9"/><circle cx="72" cy="90" r="8"/></g>`,
  ),
};

/** Single particle shape per trail (menu drifters and race particle textures). Rainbow has none. */
export const TRAIL_PARTICLE: Record<string, string> = {
  sparkles: svg(star(50, 50, 44, '#ffe24a', 6)),
  hearts: svg(heart(50, 48, 84, '#ff5fa2', 6)),
  bubbles: svg(bubble(50, 50, 40, 5)),
  notes: svg(note(50, 50, 84, '#a66bff')),
};

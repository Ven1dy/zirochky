/** Inline SVG icons (strings). All use the ink outline of the sticker look. */

const INK = '#3a2b4d';
const wrap = (vb: string, body: string): string =>
  `<svg viewBox="${vb}" aria-hidden="true" focusable="false">${body}</svg>`;
const stroke = `stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;

export const starIcon = wrap(
  '0 0 24 24',
  `<path d="M12 2.4l3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 18.3 5.7 21.8 7 14.7 1.8 9.8l7.1-.9z" fill="#ffd23f" ${stroke}/>` +
    `<path d="M9.2 8.6l2.8-4.4" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".75"/>`,
);

export const noteIcon = wrap(
  '0 0 24 24',
  `<path d="M9 18V6l10-2v12" fill="none" ${stroke} stroke-width="5"/>` +
    `<path d="M9 18V6l10-2v12" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<ellipse cx="6.8" cy="18" rx="3.4" ry="2.8" fill="#ff8fab" ${stroke}/>` +
    `<ellipse cx="16.8" cy="16" rx="3.4" ry="2.8" fill="#ff8fab" ${stroke}/>` +
    `<path class="slash" d="M3 3l18 18" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>` +
    `<path class="slash" d="M3 3l18 18" fill="none" stroke="#ff4d5a" stroke-width="2.6" stroke-linecap="round"/>`,
);

/** A speaker with sound waves: «Звуки» (everything but the music). */
export const speakerIcon = wrap(
  '0 0 24 24',
  `<path d="M3 9.200h3.800L12 4.800v14.400l-5.200-4.400H3z" fill="#7fd6ff" ${stroke} stroke-width="1.800"/>` +
    `<path d="M15.200 9a4.200 4.200 0 0 1 0 6M18 6.400a8 8 0 0 1 0 11.200" fill="none" ${stroke} stroke-width="1.800"/>` +
    `<path class="slash" d="M3 3l18 18" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>` +
    `<path class="slash" d="M3 3l18 18" fill="none" stroke="#ff4d5a" stroke-width="2.6" stroke-linecap="round"/>`,
);

/** A road in perspective with `n` lanes (dashed white dividers). */
export const roadIcon = (n: number): string => {
  const top = (i: number): number => 11 + (10 * i) / n;
  const bot = (i: number): number => 2 + (28 * i) / n;
  let lines = '';
  for (let i = 1; i < n; i++) {
    lines += `<path d="M${top(i).toFixed(2)} 4L${bot(i).toFixed(2)} 21" stroke="#fff" stroke-width="1.5" stroke-dasharray="3 2.4" stroke-linecap="round"/>`;
  }
  return wrap('0 0 32 24', `<path d="M11 3h10l10 19H1z" fill="#6b6280" ${stroke}/>` + lines);
};

export const homeIcon = wrap(
  '0 0 24 24',
  `<path d="M3 11.5L12 3l9 8.5" fill="none" ${stroke} stroke-width="5"/>` +
    `<path d="M5.5 11v9.5h13V11L12 5.2z" fill="#fff6e6" ${stroke}/>` +
    `<path d="M3 11.5L12 3l9 8.5" fill="none" stroke="#ff4d5a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<rect x="10" y="14" width="4" height="6.5" rx="1" fill="#ffd23f" ${stroke} stroke-width="1.5"/>`,
);

export const playIcon = wrap(
  '0 0 24 24',
  `<path d="M7 3.5v17l14-8.5z" fill="#fff" ${stroke} stroke-width="2.6"/>`,
);

/** Left chevron; the right one is mirrored in CSS. */
export const arrowIcon = wrap(
  '0 0 24 24',
  `<path d="M15 4L7 12l8 8" fill="none" ${stroke} stroke-width="8"/>` +
    `<path d="M15 4L7 12l8 8" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
);

const chev = (d: string): string =>
  `<path d="${d}" fill="none" ${stroke} stroke-width="8"/>` +
  `<path d="${d}" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;

export const gasIcon = wrap('0 0 24 24', chev('M5 12l7-6 7 6') + chev('M5 20l7-6 7 6'));
export const brakeIcon = wrap('0 0 24 24', chev('M5 8l7 8 7-8'));

const HEART = 'M12 21.2s-8.7-5.3-8.7-11.6C3.3 6.3 5.6 4.2 8.2 4.2c1.6 0 3 .8 3.8 2.1.8-1.3 2.2-2.1 3.8-2.1 2.6 0 4.9 2.1 4.9 5.4 0 6.3-8.7 11.6-8.7 11.6z';

export const heartIcon = wrap(
  '0 0 24 24',
  `<path d="${HEART}" fill="#ff4d6a" ${stroke}/>` +
    `<path d="M6 8.2c.5-1.4 1.6-2 2.8-1.9" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>`,
);

export const heartGreyIcon = wrap('0 0 24 24', `<path d="${HEART}" fill="#cfc7d9" ${stroke} opacity=".75"/>`);

export const heartCrackIcon = wrap(
  '0 0 24 24',
  `<path d="M12 5.5l-2 4 3 2.4-2.6 3.2 1.6 5.4" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`,
);

export const rainbowIcon = wrap(
  '0 0 24 24',
  `<path d="M2.5 18a9.5 9.5 0 0 1 19 0" fill="none" ${stroke} stroke-width="9"/>` +
    `<path d="M2.5 18a9.5 9.5 0 0 1 19 0" fill="none" stroke="#ff4d5a" stroke-width="5"/>` +
    `<path d="M4.9 18a7.1 7.1 0 0 1 14.2 0" fill="none" stroke="#ffd23f" stroke-width="2.4"/>` +
    `<path d="M6.9 18a5.1 5.1 0 0 1 10.2 0" fill="none" stroke="#4fd35f" stroke-width="2.2"/>` +
    `<ellipse cx="4" cy="19" rx="3.6" ry="2.4" fill="#fff" ${stroke} stroke-width="1.6"/>` +
    `<ellipse cx="20" cy="19" rx="3.6" ry="2.4" fill="#fff" ${stroke} stroke-width="1.6"/>`,
);

export const trophyIcon = wrap(
  '0 0 24 24',
  `<path d="M7 5H3.5c0 4 1.5 6 4 6.4M17 5h3.5c0 4-1.5 6-4 6.4" fill="none" ${stroke} stroke-width="2.4"/>` +
    `<path d="M6.5 3h11v5.5c0 3.4-2.4 5.6-5.5 5.6S6.5 11.900 6.500 8.500z" fill="#ffd23f" ${stroke}/>` +
    `<path d="M10.500 14h3v3.500h-3z" fill="#e0a800" ${stroke} stroke-width="1.6"/>` +
    `<rect x="7" y="17.500" width="10" height="3.500" rx="1.200" fill="#ff8a3d" ${stroke}/>` +
    `<path d="M9 5.200v3.500" stroke="#fff" stroke-width="1.700" stroke-linecap="round" opacity=".8"/>`,
);

export const gearIcon = wrap(
  '0 0 24 24',
  `<path d="M10.300 2.800h3.400l.6 2.500 1.800.8 2.200-1.300 2.400 2.400-1.300 2.200.8 1.800 2.500.6v3.400l-2.500.6-.8 1.800 1.300 2.200-2.400 2.400-2.200-1.300-1.800.8-.6 2.500h-3.400l-.6-2.500-1.800-.8-2.200 1.300-2.400-2.400 1.300-2.200-.8-1.800-2.500-.6v-3.400l2.500-.6.8-1.800-1.300-2.200 2.400-2.400 2.200 1.300 1.800-.8z" fill="#b9a7e8" ${stroke} stroke-width="1.700"/>` +
    `<circle cx="12" cy="12" r="3.400" fill="#fff" ${stroke} stroke-width="1.800"/>`,
);

/** One raised finger. */
export const handIcon = wrap(
  '0 0 24 24',
  `<path d="M9 11V4.500a1.600 1.600 0 0 1 3.200 0V11l4.200.8c1.400.3 2.100 1.200 1.900 2.600l-.7 4.600c-.2 1.400-1.200 2.200-2.600 2.200H11c-1 0-1.700-.4-2.300-1.200L5 14.600c-.6-.9.4-2 1.400-1.500L9 14.200z" fill="#ffd9a8" ${stroke} stroke-width="1.700"/>`,
);

/** A tilted tablet. */
export const tiltIcon = wrap(
  '0 0 24 24',
  `<g transform="rotate(-18 12 12)"><rect x="4" y="6.500" width="16" height="11" rx="2.200" fill="#7fd6ff" ${stroke} stroke-width="1.800"/><circle cx="18" cy="12" r=".9" fill="${INK}"/></g>` +
    `<path d="M3 20.500c4 2 14 2 18 0" fill="none" ${stroke} stroke-width="1.800"/>`,
);

export const vibeIcon = wrap(
  '0 0 24 24',
  `<rect x="8" y="3.500" width="8" height="17" rx="2.200" fill="#ffd23f" ${stroke} stroke-width="1.800"/>` +
    `<path d="M4.500 8v8M2 10v4M19.500 8v8M22 10v4" fill="none" ${stroke} stroke-width="1.800"/>`,
);

/** A round arrow: «Почати спочатку» (wipe progress). */
export const resetIcon = wrap(
  '0 0 24 24',
  `<circle cx="12" cy="12" r="10" fill="#ffb3b3" ${stroke} stroke-width="1.800"/>` +
    `<path d="M16.600 9.300A5.400 5.400 0 1 0 17.200 14" fill="none" ${stroke} stroke-width="2.200"/>` +
    `<path d="M17.400 5.600l-.5 4.100-4.100-.5" fill="none" ${stroke} stroke-width="2.200"/>`,
);

/** A globe: «Мова» (language). */
export const globeIcon = wrap(
  '0 0 24 24',
  `<circle cx="12" cy="12" r="9.600" fill="#8fd3ff" ${stroke} stroke-width="1.800"/>` +
    `<path d="M5.200 7.500c2 .6 3.300 0 4.300 1.300s-.4 2.700.9 3.700 2.700.2 3.200 1.900-1 3-1 5.100M15 3.400c-.6 1.300-.2 2.500 1.200 3s2.600-.3 3.500.6" fill="#9be7a8" ${stroke} stroke-width="1.500"/>` +
    `<path d="M8.200 4.500a3 1.500 -30 0 1 2.400-1.300" fill="none" stroke="#fff" stroke-width="1.500" stroke-linecap="round" opacity=".8"/>`,
);

/** A speedometer: «Плавність» (FPS cap). */
export const fpsIcon = wrap(
  '0 0 24 24',
  `<path d="M2.800 17.500a9.200 9.200 0 1 1 18.400 0z" fill="#9be7a8" ${stroke} stroke-width="1.800"/>` +
    `<path d="M6 13.200l1 .6M12 8.300v1.200M18 13.200l-1 .6" fill="none" ${stroke} stroke-width="1.600"/>` +
    `<path d="M12 17l4.200-5.200" fill="none" stroke="#ff4d5a" stroke-width="2.200" stroke-linecap="round"/>` +
    `<circle cx="12" cy="17" r="1.700" fill="#fff" ${stroke} stroke-width="1.500"/>`,
);

export const albumIcon = wrap(
  '0 0 24 24',
  `<path d="M4.500 4.500h12.500a2.500 2.500 0 0 1 2.500 2.500v12.500H7a2.500 2.500 0 0 1-2.500-2.500z" fill="#ff8ab8" ${stroke}/>` +
    `<path d="M4.500 17a2.500 2.500 0 0 1 2.500-2.500h12.500" fill="none" ${stroke} stroke-width="1.800"/>` +
    `<path d="M12 7.200l1.300 2.600 2.900.4-2.100 2 .5 2.900-2.600-1.400-2.600 1.400.5-2.900-2.100-2 2.900-.4z" fill="#ffe14a" ${stroke} stroke-width="1.400"/>`,
);

/** «Крамниця» button: a cute shopping bag with a star. */
export const shopIcon = wrap(
  '0 0 24 24',
  `<path d="M9 8V6.500a3 3 0 0 1 6 0V8" fill="none" ${stroke} stroke-width="1.800"/>` +
    `<path d="M4.500 8h15l1 12.500a1 1 0 0 1-1 1.100H4.500a1 1 0 0 1-1-1.100z" fill="#ff8ab8" ${stroke} stroke-width="1.800"/>` +
    `<path d="M12 11.600l1.200 2.400 2.700.4-2 1.900.5 2.700-2.400-1.300-2.400 1.300.5-2.700-2-1.900 2.700-.4z" fill="#ffe14a" ${stroke} stroke-width="1.300"/>`,
);

/** Four corner brackets pointing out: «На весь екран». */
export const fullscreenIcon = wrap(
  '0 0 24 24',
  `<rect x="3" y="3" width="18" height="18" rx="4" fill="#9be7a8" ${stroke} stroke-width="1.800"/>` +
    `<path d="M6.500 10V6.500H10M14 6.500h3.500V10M17.500 14v3.500H14M10 17.500H6.500V14" fill="none" ${stroke} stroke-width="2.400"/>`,
);

/** Four corner brackets pointing in: «Вийти з повного екрана». */
export const fullscreenExitIcon = wrap(
  '0 0 24 24',
  `<rect x="3" y="3" width="18" height="18" rx="4" fill="#ffd23f" ${stroke} stroke-width="1.800"/>` +
    `<path d="M10 6.500V10H6.500M17.500 10H14V6.500M14 17.500V14h3.500M6.500 14H10v3.500" fill="none" ${stroke} stroke-width="2.400"/>`,
);

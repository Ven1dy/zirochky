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

export const lanesIcon = wrap(
  '0 0 24 24',
  `<path d="M8 3h8l6 18H2z" fill="#6b6280" ${stroke}/>` +
    `<path d="M12 5v3M12 11v3M12 17v3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
);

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

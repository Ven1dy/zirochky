/** «Подорож» icons: the mode flag and one picture per destination (inline SVG, same sticker look as icons.ts). */

import { parkIcon, shopIcon } from './tripIconsMore';
import { aquaIcon, spaceIcon, zooIcon } from './tripIconsNew';

const INK = '#3a2b4d';
const wrap = (body: string): string => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
const st = `stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"`;

/** Mode button: a winding road ending in a flag. */
export const tripIcon = wrap(
  `<path d="M3 21.500l5-8h8l5 8z" fill="#6b6280" ${st}/>` +
    `<path d="M12 20v-1.600M12 17.200v-1.600" stroke="#fff" stroke-width="1.800" stroke-linecap="round"/>` +
    `<path d="M12 12.500V2.800" fill="none" ${st}/>` +
    `<path d="M12 3l8 2.800-8 2.800z" fill="#ff4d5a" ${st}/>`,
);

const grandma = wrap(
  `<path d="M3 11.500L12 4l9 7.500" fill="none" ${st} stroke-width="4.800"/>` +
    `<rect x="5" y="10.500" width="14" height="10" rx="1" fill="#fff1d6" ${st}/>` +
    `<path d="M3 11.500L12 4l9 7.500" fill="none" stroke="#ff4d5a" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<rect x="10" y="14" width="4" height="6.500" rx="1.600" fill="#9b6a43" ${st} stroke-width="1.400"/>` +
    `<circle cx="7.600" cy="14.200" r="1.500" fill="#ff5d8f"/><circle cx="16.400" cy="14.200" r="1.500" fill="#ffd23f"/>`,
);

const sea = wrap(
  `<path d="M3 17.500c2.500-2 4.500 2 7 0s4.500 2 7 0 3 .5 4 0V22H3z" fill="#4fb8ff" ${st}/>` +
    `<path d="M12 3v11" stroke="${INK}" stroke-width="1.800" stroke-linecap="round"/>` +
    `<path d="M12.500 4l6 9h-6z" fill="#fff" ${st}/><path d="M11.500 6.500l-5 6.500h5z" fill="#ffd23f" ${st}/>` +
    `<path d="M5 14.500h14l-2 3H7z" fill="#ff8a3d" ${st}/>`,
);

const castle = wrap(
  `<path d="M4 21V9h3V7h2v2h2V6h2v3h2V7h2v2h3v12z" fill="#e8defa" ${st}/>` +
    `<path d="M2.800 9h4.400L5 4zM16.800 9h4.400L19 4z" fill="#e65c9c" ${st}/>` +
    `<path d="M9.500 21v-5a2.500 2.500 0 0 1 5 0v5z" fill="#4b3466" ${st}/>` +
    `<path d="M12 6V2.200l3 1-3 1" fill="#ff4d5a" ${st} stroke-width="1.400"/>`,
);

const candy = wrap(
  `<path d="M12 12.500V22" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>` +
    `<path d="M12 12.500V22" stroke="#fff1d6" stroke-width="2.200" stroke-linecap="round"/>` +
    `<circle cx="12" cy="9" r="7.500" fill="#ff6b9a" ${st}/>` +
    `<path d="M12 9m0 0a1.800 1.800 0 0 1 3.600 0 3.600 3.600 0 0 1-7.200 0 5.400 5.400 0 0 1 10.800 0" fill="none" stroke="#fff" stroke-width="1.800" stroke-linecap="round"/>`,
);

const farm = wrap(
  `<path d="M3 21V11l4-5h10l4 5v10z" fill="#d9433f" ${st}/>` +
    `<path d="M7 21v-7h10v7z" fill="#b23a3a" ${st} stroke-width="1.400"/>` +
    `<path d="M7 14l10 7M17 14L7 21M12 14v7" stroke="#fff" stroke-width="1.600" stroke-linecap="round"/>` +
    `<path d="M9.500 9.500h5" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
);

/** Destination id -> icon. */
export const DEST_ICONS: Readonly<Record<string, string>> = { grandma, sea, castle, candy, farm, shop: shopIcon, park: parkIcon,
  space: spaceIcon, zoo: zooIcon, aqua: aquaIcon,
};

export const checkIcon = wrap(
  `<path d="M5 12.500l4.500 4.500L19 7" fill="none" ${st} stroke-width="6"/>` +
    `<path d="M5 12.500l4.500 4.500L19 7" fill="none" stroke="#4fd35f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
);

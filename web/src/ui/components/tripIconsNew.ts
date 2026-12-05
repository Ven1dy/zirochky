/** «Подорож» icons for the spaceport, the zoo and the water park (same sticker look as tripIcons.ts). */

const INK = '#3a2b4d';
const wrap = (body: string): string => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
const st = `stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"`;

export const spaceIcon = wrap(
  `<path d="M12 23 L9.400 17.500 H14.600 Z" fill="#ffb02e" ${st} stroke-width="1.300"/>` +
    `<path d="M8.500 12 L4.500 16 V19 L9 16.500 Z M15.500 12 L19.500 16 V19 L15 16.500 Z" fill="#ff4d5a" ${st}/>` +
    `<path d="M12 1.800 C16 4.500 16.500 10 15.600 17 H8.400 C7.500 10 8 4.500 12 1.800 Z" fill="#fff" ${st}/>` +
    `<path d="M12 1.800 C13.600 2.900 14.700 4.300 15.200 6 H8.800 C9.300 4.300 10.400 2.900 12 1.800 Z" fill="#ff4d5a" ${st} stroke-width="1.400"/>` +
    `<circle cx="12" cy="10.500" r="2.300" fill="#6ec6ff" ${st} stroke-width="1.500"/>`,
);

export const zooIcon = wrap(
  `<circle cx="5.200" cy="7" r="2.200" fill="#ffb347" ${st} stroke-width="1.500"/>` +
    `<circle cx="18.800" cy="7" r="2.200" fill="#ffb347" ${st} stroke-width="1.500"/>` +
    `<circle cx="12" cy="13" r="9.500" fill="#ff8a1f" ${st}/>` +
    `<circle cx="12" cy="13.500" r="6" fill="#ffd36b" ${st} stroke-width="1.500"/>` +
    `<circle cx="9.600" cy="12" r="0.900" fill="${INK}"/><circle cx="14.400" cy="12" r="0.900" fill="${INK}"/>` +
    `<path d="M10.600 14 H13.400 L12 15.400 Z" fill="#ff6f8f" ${st} stroke-width="1.200"/>` +
    `<path d="M12 15.400 V16.200 M12 16.200 Q10.600 17.600 9.400 16.600 M12 16.200 Q13.400 17.600 14.600 16.600" fill="none" ${st} stroke-width="1.200"/>`,
);

export const aquaIcon = wrap(
  `<path d="M3.800 8 V19 M8 8 V19 M3.800 12 H8 M3.800 15.500 H8" fill="none" ${st} stroke-width="1.500"/>` +
    `<path d="M2 8.500 L5.900 3.500 L9.800 8.500 Z" fill="#ff4d5a" ${st}/>` +
    `<path d="M8 9 C15 6.500 9 12.500 14.500 13.500 C18 14.200 17.500 16 18 17.500" fill="none" ${st} stroke-width="6"/>` +
    `<path d="M8 9 C15 6.500 9 12.500 14.500 13.500 C18 14.200 17.500 16 18 17.500" fill="none" stroke="#ff6fa5" stroke-width="3.800" stroke-linecap="round"/>` +
    `<path d="M8 9 C15 6.500 9 12.500 14.500 13.500 C18 14.200 17.500 16 18 17.500" fill="none" stroke="#ffd23f" stroke-width="1.300" stroke-linecap="round"/>` +
    `<path d="M1.500 19.500 C1.500 17 7 16.800 12 18 C17 16.800 22.500 17 22.500 19.500 V21 Q22.500 22.800 20.500 22.800 H3.500 Q1.500 22.800 1.500 21 Z" fill="#4fb8ff" ${st}/>` +
    `<circle cx="17.500" cy="17.200" r="2.200" fill="#fff" ${st} stroke-width="1.400"/><circle cx="21" cy="14.800" r="1" fill="#fff" ${st} stroke-width="1.200"/><circle cx="14.200" cy="15.200" r="0.900" fill="#fff" ${st} stroke-width="1.200"/>` +
    `<path d="M5 20.800 q1.500-1 3 0" fill="none" stroke="#fff" stroke-width="1.200" stroke-linecap="round"/>`,
);

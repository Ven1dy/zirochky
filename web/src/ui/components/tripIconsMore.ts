/** «Подорож» icons for the shop and the amusement park (same sticker look as tripIcons.ts). */

const INK = '#3a2b4d';
const wrap = (body: string): string => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
const st = `stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"`;

export const shopIcon = wrap(
  `<rect x="4" y="10" width="16" height="11" rx="1" fill="#fff1d6" ${st}/>` +
    `<rect x="10" y="14" width="4" height="7" rx="0.5" fill="#6ec6ff" ${st}/>` +
    `<rect x="5.6" y="13.6" width="3" height="3" fill="#ffd23f"/><rect x="15.4" y="13.6" width="3" height="3" fill="#ffd23f"/>` +
    `<path d="M3 11 L5 3.5 H19 L21 11 Q19.5 13 18 11 Q16.5 13 15 11 Q13.5 13 12 11 Q10.5 13 9 11 Q7.5 13 6 11 Q4.5 13 3 11 Z" fill="#ff4d5a" ${st}/>` +
    `<path d="M9 3.5 L8.5 11.2 M15 3.5 L15.5 11.2 M12 3.5 V11.5" stroke="#fff" stroke-width="1.8" stroke-linecap="round" fill="none"/>`,
);

export const parkIcon = wrap(
  `<path d="M12 11 L6 21 M12 11 L18 21" fill="none" ${st}/>` +
    `<circle cx="12" cy="10" r="7.5" fill="#ffe3ef" ${st}/>` +
    `<path d="M12 2.5 V17.5 M4.5 10 H19.5 M6.7 4.7 L17.3 15.3 M17.3 4.7 L6.7 15.3" fill="none" stroke="#ff6fa5" stroke-width="1.2" stroke-linecap="round"/>` +
    `<circle cx="12" cy="2.9" r="1.9" fill="#ffd23f" ${st}/>` +
    `<circle cx="19.2" cy="10" r="1.9" fill="#4db8ff" ${st}/>` +
    `<circle cx="4.8" cy="10" r="1.9" fill="#5fd37a" ${st}/>` +
    `<circle cx="12" cy="10" r="2" fill="#ff6fa5" ${st}/>`,
);

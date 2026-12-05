/** Seasons: the world palette changes every STARS_PER_SEASON stars. */

import { t } from '../i18n';

export type SeasonId = 'summer' | 'autumn' | 'winter' | 'spring';
/** Falling weather particles per season. */
export type WeatherFx = '' | 'leaves' | 'snow' | 'petals';

export interface ThemeColors {
  sky_top: number;
  sky_bot: number;
  hill_far: number;
  hill_near: number;
  ground: number;
  ground2: number;
  verge: number;
  field_a: number;
  field_b: number;
  water: number;
  sand: number;
}

export interface Theme extends ThemeColors {
  id: SeasonId;
  name: string;
  fx: WeatherFx;
  /** Foliage, darkest to lightest. In winter the last one is snow white. */
  leaf: [number, number, number, number];
}

export const THEMES: readonly Theme[] = [
  {
    id: 'summer', get name() { return t('world.seasonSummer'); }, fx: '',
    sky_top: 0x46acff, sky_bot: 0xd4f0ff, hill_far: 0xa6dc8f, hill_near: 0x72c65c,
    ground: 0x86d461, ground2: 0x7acb56, verge: 0x5eae49,
    leaf: [0x2f9a48, 0x3fb257, 0x55c768, 0x8fe06a],
    field_a: 0xf4d35e, field_b: 0xa8d86a, water: 0x4cb8f2, sand: 0xf7e2a3,
  },
  {
    id: 'autumn', get name() { return t('world.seasonAutumn'); }, fx: 'leaves',
    sky_top: 0x6fb3e8, sky_bot: 0xffe3c2, hill_far: 0xe2bf72, hill_near: 0xd39a4b,
    ground: 0xcdc35e, ground2: 0xc2b752, verge: 0xa89a3e,
    leaf: [0xe0561f, 0xec842b, 0xf5ad3c, 0xffd166],
    field_a: 0xc98f4e, field_b: 0xe6b85c, water: 0x4b9ccc, sand: 0xe9cf95,
  },
  {
    id: 'winter', get name() { return t('world.seasonWinter'); }, fx: 'snow',
    sky_top: 0x8ec2ec, sky_bot: 0xeef6ff, hill_far: 0xe4eef8, hill_near: 0xcfe0ef,
    ground: 0xf2f8fd, ground2: 0xe6eff8, verge: 0xcddff0,
    leaf: [0x2e6b4f, 0x3b7f5f, 0x4f9672, 0xffffff],
    field_a: 0xf7fbff, field_b: 0xe4eef7, water: 0xcfe7f5, sand: 0xeef4fa,
  },
  {
    id: 'spring', get name() { return t('world.seasonSpring'); }, fx: 'petals',
    sky_top: 0x7cc8ff, sky_bot: 0xffe9f4, hill_far: 0xbde79f, hill_near: 0x8fd677,
    ground: 0x9ce177, ground2: 0x8fd76a, verge: 0x68bb58,
    leaf: [0xee7fab, 0xf69cbf, 0xfac1d6, 0xffe3ee],
    field_a: 0xc79a6a, field_b: 0xa5e07c, water: 0x59c3f0, sand: 0xf6e4b0,
  },
];

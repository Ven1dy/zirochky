/** The roster. Sprites live in public/heroes/<id>/ (back_N = race view, front_N = menu view). */
import { t } from '../i18n';

export interface HeroDef {
  id: string;
  name: string;
  /** Runners (animals, kid) run on a dirt path instead of a tarmac road. */
  run: boolean;
  /** Kids on bikes: taller sprite, narrower shadow. */
  tall?: boolean;
  color: number;
  /** Speech bubble text. */
  say: string;
  /** Voice notes in Hz (0 = rest) and total duration in seconds. */
  snd: number[];
  dur: number;
}

/**
 * Heroes in sections; the roster puts an unlabelled divider between sections and tints each one.
 * Order inside a section is the order on the strip and in the shop.
 */
const SECTIONS: readonly (readonly HeroDef[])[] = [
  // Wheels
  [
    { id: 'car', get name() { return t('heroes.car'); }, run: false, color: 0xff4d5a, get say() { return t('heroes.carSay'); }, snd: [660, 0, 660], dur: 0.36 },
    { id: 'race', get name() { return t('heroes.race'); }, run: false, color: 0x3d8bff, get say() { return t('heroes.raceSay'); }, snd: [300, 380, 460, 540, 620, 700, 780], dur: 0.42 },
    { id: 'taxi', get name() { return t('heroes.taxi'); }, run: false, color: 0xffd23f, get say() { return t('heroes.taxiSay'); }, snd: [587, 0, 587], dur: 0.3 },
    { id: 'police', get name() { return t('heroes.police'); }, run: false, color: 0xf7f8fb, get say() { return t('heroes.policeSay'); }, snd: [988, 740, 988, 740], dur: 0.7 },
    { id: 'fire', get name() { return t('heroes.fire'); }, run: false, color: 0xe23b3b, get say() { return t('heroes.fireSay'); }, snd: [880, 660, 880, 660], dur: 0.8 },
    { id: 'bus', get name() { return t('heroes.bus'); }, run: false, color: 0xff9f1c, get say() { return t('heroes.busSay'); }, snd: [392, 330], dur: 0.5 },
    { id: 'truck', get name() { return t('heroes.truck'); }, run: false, color: 0x4aa3df, get say() { return t('heroes.truckSay'); }, snd: [262, 0, 262], dur: 0.5 },
    { id: 'icecream', get name() { return t('heroes.icecream'); }, run: false, color: 0xff9ecf, get say() { return t('heroes.icecreamSay'); }, snd: [1047, 1319, 1568, 1319, 1760], dur: 0.6 },
    { id: 'tractor', get name() { return t('heroes.tractor'); }, run: false, color: 0x3cb44a, get say() { return t('heroes.tractorSay'); }, snd: [165, 0, 165, 0, 165, 0, 165], dur: 0.42 },
    { id: 'digger', get name() { return t('heroes.digger'); }, run: false, color: 0xffb81a, get say() { return t('heroes.diggerSay'); }, snd: [110, 0, 147, 0, 988, 0, 988], dur: 0.7 },
    { id: 'train', get name() { return t('heroes.train'); }, run: false, color: 0x2fbf71, get say() { return t('heroes.trainSay'); }, snd: [0, 0, 587, 494], dur: 0.8 },
  ],
  // Kids
  [
    { id: 'bike', get name() { return t('heroes.bike'); }, run: false, tall: true, color: 0x7d5cff, get say() { return t('heroes.bikeSay'); }, snd: [1568, 0, 1568], dur: 0.3 },
    { id: 'girl_bike', get name() { return t('heroes.girlBike'); }, run: false, tall: true, color: 0xff6fae, get say() { return t('heroes.girlBikeSay'); }, snd: [1319, 0, 1760, 0, 1319], dur: 0.42 },
    { id: 'boy_bmx', get name() { return t('heroes.boyBmx'); }, run: false, tall: true, color: 0xff7a1a, get say() { return t('heroes.boyBmxSay'); }, snd: [523, 784, 1047], dur: 0.34 },
    { id: 'girl_trike', get name() { return t('heroes.girlTrike'); }, run: false, tall: true, color: 0xffc61a, get say() { return t('heroes.girlTrikeSay'); }, snd: [1760, 1568, 1760, 1568], dur: 0.4 },
    { id: 'boy_mtb', get name() { return t('heroes.boyMtb'); }, run: false, tall: true, color: 0x13b8a6, get say() { return t('heroes.boyMtbSay'); }, snd: [392, 523, 659, 784], dur: 0.4 },
    { id: 'girl_scooter', get name() { return t('heroes.girlScooter'); }, run: false, tall: true, color: 0xa66bff, get say() { return t('heroes.girlScooterSay'); }, snd: [600, 800, 1000, 1200], dur: 0.4 },
    { id: 'kid', get name() { return t('heroes.kid'); }, run: true, color: 0xff8fab, get say() { return t('heroes.kidSay'); }, snd: [523, 659, 784], dur: 0.36 },
  ],
  // Pets and farm
  [
    { id: 'dog', get name() { return t('heroes.dog'); }, run: true, color: 0xe0a15a, get say() { return t('heroes.dogSay'); }, snd: [440, 330, 0, 440, 330], dur: 0.45 },
    { id: 'cat', get name() { return t('heroes.cat'); }, run: true, color: 0xf3a35c, get say() { return t('heroes.catSay'); }, snd: [700, 900, 800, 600], dur: 0.5 },
    { id: 'bunny', get name() { return t('heroes.bunny'); }, run: true, color: 0xfff7ef, get say() { return t('heroes.bunnySay'); }, snd: [800, 1000, 1200], dur: 0.22 },
    { id: 'duck', get name() { return t('heroes.duck'); }, run: true, color: 0xffe14a, get say() { return t('heroes.duckSay'); }, snd: [600, 500, 0, 600, 500], dur: 0.4 },
    { id: 'pig', get name() { return t('heroes.pig'); }, run: true, color: 0xffa8c0, get say() { return t('heroes.pigSay'); }, snd: [220, 196, 0, 220, 196], dur: 0.45 },
    { id: 'frog', get name() { return t('heroes.frog'); }, run: true, color: 0x62d26f, get say() { return t('heroes.frogSay'); }, snd: [300, 0, 300], dur: 0.32 },
  ],
  // Wild animals
  [
    { id: 'hedgehog', get name() { return t('heroes.hedgehog'); }, run: true, color: 0xa0703c, get say() { return t('heroes.hedgehogSay'); }, snd: [900, 0, 900], dur: 0.3 },
    { id: 'fox', get name() { return t('heroes.fox'); }, run: true, color: 0xff7a3c, get say() { return t('heroes.foxSay'); }, snd: [900, 700], dur: 0.24 },
    { id: 'bear', get name() { return t('heroes.bear'); }, run: true, color: 0xc68642, get say() { return t('heroes.bearSay'); }, snd: [233, 220, 208], dur: 0.5 },
    { id: 'panda', get name() { return t('heroes.panda'); }, run: true, color: 0xf4f4f4, get say() { return t('heroes.pandaSay'); }, snd: [523, 587, 0, 523, 587], dur: 0.45 },
    { id: 'monkey', get name() { return t('heroes.monkey'); }, run: true, color: 0xb07040, get say() { return t('heroes.monkeySay'); }, snd: [440, 523, 659, 784], dur: 0.6 },
    { id: 'elephant', get name() { return t('heroes.elephant'); }, run: true, color: 0x9fb6d9, get say() { return t('heroes.elephantSay'); }, snd: [330, 440, 523, 440], dur: 0.6 },
    { id: 'penguin', get name() { return t('heroes.penguin'); }, run: true, color: 0x2b2b2b, get say() { return t('heroes.penguinSay'); }, snd: [1000, 1200, 0, 1000, 1200], dur: 0.36 },
  ],
  // Make-believe
  [
    { id: 'dino', get name() { return t('heroes.dino'); }, run: true, color: 0x6bcb77, get say() { return t('heroes.dinoSay'); }, snd: [196, 185, 175, 165], dur: 0.55 },
    { id: 'unicorn', get name() { return t('heroes.unicorn'); }, run: true, color: 0xf7f0ff, get say() { return t('heroes.unicornSay'); }, snd: [880, 1047, 1319, 1568, 2093], dur: 0.7 },
    { id: 'robot', get name() { return t('heroes.robot'); }, run: true, color: 0x5ac8fa, get say() { return t('heroes.robotSay'); }, snd: [1320, 0, 660], dur: 0.3 },
  ],
];

export const HEROES: readonly HeroDef[] = SECTIONS.flat();

/** Section index of each hero, parallel to HEROES. */
export const HERO_SECTION: readonly number[] = SECTIONS.flatMap((s, k) => s.map(() => k));

export const SECTION_COUNT = SECTIONS.length;

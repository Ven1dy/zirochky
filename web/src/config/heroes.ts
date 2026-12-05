/** The roster. Sprites live in public/heroes/<id>/ (back_N = race view, front_N = menu view). */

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

export const HEROES: readonly HeroDef[] = [
  { id: 'car', name: 'Машинка', run: false, color: 0xff4d5a, say: 'Біп-біп!', snd: [660, 0, 660], dur: 0.36 },
  { id: 'race', name: 'Гоночна', run: false, color: 0x3d8bff, say: 'Вжу-у-ух!', snd: [300, 380, 460, 540, 620, 700, 780], dur: 0.42 },
  { id: 'taxi', name: 'Таксі', run: false, color: 0xffd23f, say: 'Біп!', snd: [587, 0, 587], dur: 0.3 },
  { id: 'bus', name: 'Автобус', run: false, color: 0xff9f1c, say: 'Ту-ту!', snd: [392, 330], dur: 0.5 },
  { id: 'tractor', name: 'Трактор', run: false, color: 0x3cb44a, say: 'Тр-тр-тр!', snd: [165, 0, 165, 0, 165, 0, 165], dur: 0.42 },
  { id: 'fire', name: 'Пожежна', run: false, color: 0xe23b3b, say: 'Іу-іу!', snd: [880, 660, 880, 660], dur: 0.8 },
  { id: 'police', name: 'Поліція', run: false, color: 0xf7f8fb, say: 'Віу-віу!', snd: [988, 740, 988, 740], dur: 0.7 },
  { id: 'bike', name: 'Велик', run: false, color: 0x7d5cff, say: 'Дзінь-дзінь!', snd: [1568, 0, 1568], dur: 0.3 },
  { id: 'girl_bike', name: 'Соня', run: false, tall: true, color: 0xff6fae, say: 'Дзінь! Привіт!', snd: [1319, 0, 1760, 0, 1319], dur: 0.42 },
  { id: 'boy_bmx', name: 'Максим', run: false, tall: true, color: 0xff7a1a, say: 'Йо-хо!', snd: [523, 784, 1047], dur: 0.34 },
  { id: 'girl_trike', name: 'Марійка', run: false, tall: true, color: 0xffc61a, say: 'Дзінь-дзілінь!', snd: [1760, 1568, 1760, 1568], dur: 0.4 },
  { id: 'boy_mtb', name: 'Тарасик', run: false, tall: true, color: 0x13b8a6, say: 'Вперед!', snd: [392, 523, 659, 784], dur: 0.4 },
  { id: 'truck', name: 'Вантажівка', run: false, color: 0x4aa3df, say: 'Ду-ду!', snd: [262, 0, 262], dur: 0.5 },
  { id: 'kid', name: 'Малюк', run: true, color: 0xff8fab, say: 'Ура!', snd: [523, 659, 784], dur: 0.36 },
  { id: 'dog', name: 'Песик', run: true, color: 0xe0a15a, say: 'Гав-гав!', snd: [440, 330, 0, 440, 330], dur: 0.45 },
  { id: 'cat', name: 'Киця', run: true, color: 0xf3a35c, say: 'Мяу!', snd: [700, 900, 800, 600], dur: 0.5 },
  { id: 'bunny', name: 'Зайчик', run: true, color: 0xfff7ef, say: 'Стриб!', snd: [800, 1000, 1200], dur: 0.22 },
  { id: 'duck', name: 'Качка', run: true, color: 0xffe14a, say: 'Кря-кря!', snd: [600, 500, 0, 600, 500], dur: 0.4 },
  { id: 'dino', name: 'Динозавр', run: true, color: 0x6bcb77, say: 'Р-р-р!', snd: [196, 185, 175, 165], dur: 0.55 },
  { id: 'bear', name: 'Ведмедик', run: true, color: 0xc68642, say: 'Гр-р-р!', snd: [233, 220, 208], dur: 0.5 },
  { id: 'frog', name: 'Жабка', run: true, color: 0x62d26f, say: 'Ква-ква!', snd: [300, 0, 300], dur: 0.32 },
  { id: 'fox', name: 'Лисичка', run: true, color: 0xff7a3c, say: 'Тяф!', snd: [900, 700], dur: 0.24 },
  { id: 'panda', name: 'Панда', run: true, color: 0xf4f4f4, say: 'Ням-ням!', snd: [523, 587, 0, 523, 587], dur: 0.45 },
  { id: 'penguin', name: 'Пінгвін', run: true, color: 0x2b2b2b, say: 'Пі-пі!', snd: [1000, 1200, 0, 1000, 1200], dur: 0.36 },
];

/** Index of the first runner: the roster shows riders, a divider, then runners. */
export const RIDE_COUNT = HEROES.findIndex((h) => h.run);

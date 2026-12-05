/** The funny reaction to driving into each kind of obstacle (Godot `_ob_react`). */

import type { SfxName } from '../audio/types';
import { hsv, lighten } from '../core/color';
import { randf, randRange } from '../core/math';
import type { Race } from './Race';
import type { Obstacle } from './types';

const BALLOON_PAL = [0xff4d5a, 0x3d8bff, 0xffd23f, 0x3cb44a, 0xc084fc];

/** Returns true when the obstacle should disappear from the road. */
export function reactObstacle(r: Race, ob: Obstacle): boolean {
  const fx = r.fx;
  const gx = r.obstacleX(ob);
  const gy = r.carY + 4;
  let dir = Math.sign(gx - r.carX);
  if (Math.abs(gx - r.carX) < 8) dir = randf() < 0.5 ? -1 : 1;
  const mx = gx;
  const my = gy - 34;
  const say = (txt: string, snd: SfxName | '') => {
    fx.float(r.carX, r.carY - 120, txt, 1);
    if (snd) r.audio.play(snd);
  };
  const soft = (amp: number) => {
    r.hurtCd = 0.3;
    r.wobble = Math.max(r.wobble, 0.5);
    r.shakeAmp = Math.max(r.shakeAmp, amp);
  };

  switch (ob.kind) {
    case 'puddle':
      ob.hit = true;
      fx.blobs(gx, gy - 12, 26, 0x5ec8ff, 0xc4ecff, 430, 8);
      r.slow(0.72);
      r.shakeAmp = Math.max(r.shakeAmp, 3);
      say('Плюх!', 'splash');
      return false;
    case 'ball':
      soft(4);
      fx.fly('fly_ball', gx, gy, dir * 300, -700, dir * 6, 1.5, { cy: 26, bounce: 0.62 });
      say('Бо-о-інь!', 'boing');
      break;
    case 'molehill':
      ob.hit = true;
      r.bump(true);
      fx.blobs(mx, my, 10, 0x8a5a36, 0xb07a4a, 280, 5.5);
      fx.fly('fly_mole', gx, gy - 6, dir * 240, -560, dir * 3, 1.1, { cy: 44 });
      say('Ой!', 'boing');
      return false;
    case 'log':
      r.bump();
      fx.blobs(mx, my, 8, 0x9b6a43, 0xe9be8a, 240, 4.5);
      fx.fly('fly_log', gx, gy, dir * 420, -280, dir * 5, 1.2, { cy: 17, bounce: 0.3 });
      say('Бух!', '');
      break;
    case 'hedgehog':
      r.bump(true);
      fx.fly('fly_hedgehog', gx, gy, dir * 380, -320, dir * 9, 1.3, { cy: 26, bounce: 0.5 });
      say('Пих-пих!', 'boing');
      break;
    case 'leaves': {
      r.slow(0.88);
      r.shakeAmp = Math.max(r.shakeAmp, 2);
      const lc = r.world.season === 'autumn' ? [0xe0561f, 0xec842b, 0xf5ad3c, 0xffd166] : [0x4f9a3c, 0x7cc25a, 0xb5a04a, 0xc9803a];
      fx.bits(mx, my, 24, 'leaf', lc, 420, 9);
      say('Шурх!', 'rustle');
      break;
    }
    case 'rock':
      if (r.world.winter) {
        r.bump(true);
        fx.blobs(mx, my, 22, 0xffffff, 0xdbe8f6, 380, 7);
        say('Бац!', 'puff');
      } else {
        r.bump();
        fx.fly('fly_rock', gx, gy, dir * 300, -260, dir * 4, 1.2, { cy: 24, bounce: 0.35 });
        say('Бам!', '');
      }
      break;
    case 'goat':
      r.bump(true);
      fx.fly('fly_goat', gx, gy, dir * 340, -420, 0, 1.3, { face: dir, hop: 420 });
      say('Ме-е-е!', 'meh');
      break;
    case 'ducks':
      r.bump(true);
      fx.bits(mx, my, 10, 'feather', [0xfffaf3, 0xffe14a], 280, 7);
      fx.fly('fly_duck', gx, gy, dir * 300, -380, 0, 1.3, { face: dir, hop: 380 });
      fx.fly('fly_duckling', gx, gy, -dir * 260, -340, 0, 1.3, { face: -dir, hop: 330, sc: 0.85 });
      fx.fly('fly_duckling', gx, gy, dir * 140, -460, 0, 1.3, { face: dir, hop: 360, sc: 0.85 });
      say('Кря-кря!', 'quack');
      break;
    case 'ring':
      soft(4);
      fx.fly('fly_ring', gx, gy, dir * 260, -740, dir * 5, 1.5, { cy: 15, bounce: 0.6 });
      say('Стриб!', 'boing');
      break;
    case 'geese':
      r.bump(true);
      fx.bits(mx, my - 20, 14, 'feather', [0xffffff, 0xece8e0], 320, 8);
      fx.fly('fly_goose', gx, gy, dir * 280, -520, 0, 1.4, { face: dir, hop: 500, grav: 900 });
      say('Га-га-га!', 'honk');
      break;
    case 'barrow':
      r.bump();
      for (let j = 0; j < 5; j++) {
        fx.fly('fly_apple', mx + randRange(-20, 20), my + 10, randRange(-320, 320), randRange(-660, -400), randRange(-8, 8), 1.3, {
          variant: j % 3 === 2 ? 1 : 0, cy: 9, bounce: 0.5, floor: gy + randRange(-10, 20),
        });
      }
      fx.fly('fly_barrow', gx, gy, dir * 260, -220, dir * 3, 1.1, { cy: 25, bounce: 0.3 });
      say('Ой, яблучка!', '');
      break;
    case 'hay':
      r.slow(0.85);
      r.shakeAmp = Math.max(r.shakeAmp, 3);
      fx.bits(mx, my, 26, 'straw', [0xf2cc62, 0xe2b046, 0xffe08a], 420, 7);
      fx.fly('fly_chick', gx, gy - 50, dir * 160, -420, 0, 1.3, { face: dir, hop: 300, floor: gy });
      say('Шурх!', 'rustle');
      break;
    case 'pumpkin':
      r.bump();
      fx.fly('fly_pumpkin', gx, gy, dir * 340, -400, dir * 6, 1.3, { cy: 23, bounce: 0.45 });
      say('Бум!', 'boing');
      break;
    case 'piglet': {
      ob.hit = true;
      r.bump(true);
      const mud = r.world.winter ? 0xeef6ff : 0x8a5a36;
      fx.blobs(mx, my, 16, mud, lighten(mud, 0.2), 340, 6.5);
      fx.fly('fly_pig', gx, gy - 4, dir * 300, -380, 0, 1.3, { face: dir, hop: 360 });
      say('Рох-рох!', 'oink');
      return false;
    }
    case 'sheep':
      r.bump(true);
      fx.blobs(mx, my, 14, 0xffffff, 0xf4efe6, 240, 8, 160);
      fx.fly('fly_sheep', gx, gy, dir * 300, -420, 0, 1.3, { face: dir, hop: 400 });
      say('Бе-е-е!', 'baa');
      break;
    case 'blocks':
      r.bump();
      for (let j = 0; j < 3; j++) {
        fx.fly('fly_block', mx - 15 + 15 * j, my, randRange(-340, 340), randRange(-660, -420), randRange(-9, 9), 1.3, {
          variant: j, cy: 14, bounce: 0.45, floor: gy,
        });
      }
      say('Бах!', '');
      break;
    case 'barrier':
      r.bump();
      fx.fly('fly_barrier', gx, gy, dir * 300, -320, dir * 5, 1.1, { cy: 30, bounce: 0.3 });
      say('Бум!', '');
      break;
    case 'balloons':
      r.shakeAmp = Math.max(r.shakeAmp, 2);
      for (let j = 0; j < 34; j++) {
        fx.confetti(gx + randRange(-30, 30), gy + randRange(-110, -60), randRange(-240, 240), randRange(-260, 40), randRange(0.9, 1.5), randRange(5, 9), BALLOON_PAL[j % BALLOON_PAL.length]);
      }
      fx.fly('fly_balloon', gx + dir * 40, gy - 90, dir * 150, -150, 0.4 * dir, 1.6, {
        variant: 2, grav: -120, cy: 19, floor: 99999, fv: 0, dsc: -0.3,
      });
      say('Пух! Пух!', 'pop');
      break;
    case 'snowman':
      r.bump(true);
      fx.blobs(mx, my, 22, 0xffffff, 0xdbe8f6, 400, 7);
      fx.fly('fly_snowman', gx, gy - 40, dir * 280, -500, dir * 5, 1.3, { cy: 20, bounce: 0.4, floor: gy });
      say('Ой, сніговик!', 'puff');
      break;
    default:
      r.bump();
      fx.fly('fly_cone', gx, gy, dir * 320, -440, dir * 8, 1.2, { cy: 34, bounce: 0.35 });
      say('Бум!', '');
  }
  return true;
}

/** Rainbow sparkle colour for the magnet aura segments. */
export const auraColor = (i: number, n: number): number => hsv(i / n, 0.7, 1);

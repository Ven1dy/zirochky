/** The funny reaction to driving into each kind of obstacle. */

import type { HitSfx } from '../audio/hits/types';
import { t } from '../i18n';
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
  /** Floating word plus the obstacle's own sound (it replaces the generic bump thud). */
  const say = (txt: string, snd: HitSfx) => {
    fx.float(r.carX, r.carY - 120, txt, 1);
    r.audio.hit(snd);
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
      say(t('gameplay.hitPuddle'), 'puddle');
      return false;
    case 'ball':
      soft(4);
      fx.fly('fly_ball', gx, gy, dir * 300, -700, dir * 6, 1.5, { cy: 26, bounce: 0.62 });
      say(t('gameplay.hitBall'), 'ball');
      break;
    case 'molehill':
      ob.hit = true;
      r.bump(true);
      fx.blobs(mx, my, 10, 0x8a5a36, 0xb07a4a, 280, 5.5);
      fx.fly('fly_mole', gx, gy - 6, dir * 240, -560, dir * 3, 1.1, { cy: 44 });
      say(t('gameplay.hitMolehill'), 'molehill');
      return false;
    case 'log':
      r.bump(true);
      fx.blobs(mx, my, 8, 0x9b6a43, 0xe9be8a, 240, 4.5);
      fx.fly('fly_log', gx, gy, dir * 420, -280, dir * 5, 1.2, { cy: 17, bounce: 0.3 });
      say(t('gameplay.hitLog'), 'log');
      break;
    case 'hedgehog':
      r.bump(true);
      fx.fly('fly_hedgehog', gx, gy, dir * 380, -320, dir * 9, 1.3, { cy: 26, bounce: 0.5 });
      say(t('gameplay.hitHedgehog'), 'hedgehog');
      break;
    case 'leaves': {
      r.slow(0.88);
      r.shakeAmp = Math.max(r.shakeAmp, 2);
      const lc = r.world.season === 'autumn' ? [0xe0561f, 0xec842b, 0xf5ad3c, 0xffd166] : [0x4f9a3c, 0x7cc25a, 0xb5a04a, 0xc9803a];
      fx.bits(mx, my, 24, 'leaf', lc, 420, 9);
      say(t('gameplay.hitLeaves'), 'leaves');
      break;
    }
    case 'rock':
      if (r.world.winter) {
        r.bump(true);
        fx.blobs(mx, my, 22, 0xffffff, 0xdbe8f6, 380, 7);
        say(t('gameplay.hitSnowrock'), 'snowrock');
      } else {
        r.bump(true);
        fx.fly('fly_rock', gx, gy, dir * 300, -260, dir * 4, 1.2, { cy: 24, bounce: 0.35 });
        say(t('gameplay.hitRock'), 'rock');
      }
      break;
    case 'goat':
      r.bump(true);
      fx.fly('fly_goat', gx, gy, dir * 340, -420, 0, 1.3, { face: dir, hop: 420 });
      say(t('gameplay.hitGoat'), 'goat');
      break;
    case 'ducks':
      r.bump(true);
      fx.bits(mx, my, 10, 'feather', [0xfffaf3, 0xffe14a], 280, 7);
      fx.fly('fly_duck', gx, gy, dir * 300, -380, 0, 1.3, { face: dir, hop: 380 });
      fx.fly('fly_duckling', gx, gy, -dir * 260, -340, 0, 1.3, { face: -dir, hop: 330, sc: 0.85 });
      fx.fly('fly_duckling', gx, gy, dir * 140, -460, 0, 1.3, { face: dir, hop: 360, sc: 0.85 });
      say(t('gameplay.hitDucks'), 'ducks');
      break;
    case 'ring':
      soft(4);
      fx.fly('fly_ring', gx, gy, dir * 260, -740, dir * 5, 1.5, { cy: 15, bounce: 0.6 });
      say(t('gameplay.hitRing'), 'ring');
      break;
    case 'geese':
      r.bump(true);
      fx.bits(mx, my - 20, 14, 'feather', [0xffffff, 0xece8e0], 320, 8);
      fx.fly('fly_goose', gx, gy, dir * 280, -520, 0, 1.4, { face: dir, hop: 500, grav: 900 });
      say(t('gameplay.hitGeese'), 'geese');
      break;
    case 'barrow':
      r.bump(true);
      for (let j = 0; j < 5; j++) {
        fx.fly('fly_apple', mx + randRange(-20, 20), my + 10, randRange(-320, 320), randRange(-660, -400), randRange(-8, 8), 1.3, {
          variant: j % 3 === 2 ? 1 : 0, cy: 9, bounce: 0.5, floor: gy + randRange(-10, 20),
        });
      }
      fx.fly('fly_barrow', gx, gy, dir * 260, -220, dir * 3, 1.1, { cy: 25, bounce: 0.3 });
      say(t('gameplay.hitBarrow'), 'barrow');
      break;
    case 'hay':
      r.slow(0.85);
      r.shakeAmp = Math.max(r.shakeAmp, 3);
      fx.bits(mx, my, 26, 'straw', [0xf2cc62, 0xe2b046, 0xffe08a], 420, 7);
      fx.fly('fly_chick', gx, gy - 50, dir * 160, -420, 0, 1.3, { face: dir, hop: 300, floor: gy });
      say(t('gameplay.hitHay'), 'hay');
      break;
    case 'pumpkin':
      r.bump(true);
      fx.fly('fly_pumpkin', gx, gy, dir * 340, -400, dir * 6, 1.3, { cy: 23, bounce: 0.45 });
      say(t('gameplay.hitPumpkin'), 'pumpkin');
      break;
    case 'piglet': {
      ob.hit = true;
      r.bump(true);
      const mud = r.world.winter ? 0xeef6ff : 0x8a5a36;
      fx.blobs(mx, my, 16, mud, lighten(mud, 0.2), 340, 6.5);
      fx.fly('fly_pig', gx, gy - 4, dir * 300, -380, 0, 1.3, { face: dir, hop: 360 });
      say(t('gameplay.hitPiglet'), 'piglet');
      return false;
    }
    case 'sheep':
      r.bump(true);
      fx.blobs(mx, my, 14, 0xffffff, 0xf4efe6, 240, 8, 160);
      fx.fly('fly_sheep', gx, gy, dir * 300, -420, 0, 1.3, { face: dir, hop: 400 });
      say(t('gameplay.hitSheep'), 'sheep');
      break;
    case 'blocks':
      r.bump(true);
      for (let j = 0; j < 3; j++) {
        fx.fly('fly_block', mx - 15 + 15 * j, my, randRange(-340, 340), randRange(-660, -420), randRange(-9, 9), 1.3, {
          variant: j, cy: 14, bounce: 0.45, floor: gy,
        });
      }
      say(t('gameplay.hitBlocks'), 'blocks');
      break;
    case 'barrier':
      r.bump(true);
      fx.fly('fly_barrier', gx, gy, dir * 300, -320, dir * 5, 1.1, { cy: 30, bounce: 0.3 });
      say(t('gameplay.hitBarrier'), 'barrier');
      break;
    case 'balloons':
      r.shakeAmp = Math.max(r.shakeAmp, 2);
      for (let j = 0; j < 34; j++) {
        fx.confetti(gx + randRange(-30, 30), gy + randRange(-110, -60), randRange(-240, 240), randRange(-260, 40), randRange(0.9, 1.5), randRange(5, 9), BALLOON_PAL[j % BALLOON_PAL.length]);
      }
      fx.fly('fly_balloon', gx + dir * 40, gy - 90, dir * 150, -150, 0.4 * dir, 1.6, {
        variant: 2, grav: -120, cy: 19, floor: 99999, fv: 0, dsc: -0.3,
      });
      say(t('gameplay.hitBalloons'), 'balloons');
      break;
    case 'crab':
      r.bump(true);
      fx.blobs(mx, my, 10, 0xf7e2a3, 0xffffff, 260, 5);
      fx.fly('fly_crab', gx, gy, dir * 320, -460, dir * 4, 1.3, { cy: 22, bounce: 0.4 });
      say(t('gameplay.hitCrab'), 'crab');
      break;
    case 'tumbleweed':
      soft(3);
      fx.bits(mx, my, 16, 'leaf', [0xc9a36a, 0xb08850, 0xe0c48a], 360, 7);
      fx.fly('fly_tumbleweed', gx, gy, dir * 340, -620, dir * 7, 1.4, { cy: 26, bounce: 0.6 });
      say(t('gameplay.hitTumbleweed'), 'tumbleweed');
      break;
    case 'chest':
      r.bump(true);
      for (let j = 0; j < 22; j++) {
        fx.confetti(gx + randRange(-25, 25), gy + randRange(-60, -30), randRange(-260, 260), randRange(-520, -200), randRange(0.9, 1.4), randRange(6, 9), j % 3 === 0 ? 0xfff1a8 : 0xffc93c);
      }
      fx.fly('fly_chest', gx, gy, dir * 280, -360, dir * 4, 1.2, { cy: 26, bounce: 0.3 });
      say(t('gameplay.hitChest'), 'chest');
      break;
    case 'candy': {
      r.bump(true);
      const v = Math.floor(ob.sd * 3);
      fx.blobs(mx, my, 12, [0xff6fae, 0x6fd3ff, 0xffd23f][v], 0xffffff, 280, 6);
      fx.fly('fly_candy', gx, gy, dir * 320, -560, dir * 8, 1.3, { variant: v, cy: 20, bounce: 0.5 });
      say(t('gameplay.hitCandy'), 'candy');
      break;
    }
    case 'snowman':
      r.bump(true);
      fx.blobs(mx, my, 22, 0xffffff, 0xdbe8f6, 400, 7);
      fx.fly('fly_snowman', gx, gy - 40, dir * 280, -500, dir * 5, 1.3, { cy: 20, bounce: 0.4, floor: gy });
      say(t('gameplay.hitSnowman'), 'snowman');
      break;
    default:
      r.bump(true);
      fx.fly('fly_cone', gx, gy, dir * 320, -440, dir * 8, 1.2, { cy: 34, bounce: 0.35 });
      say(t('gameplay.hitCone'), 'cone');
  }
  return true;
}

/** Rainbow sparkle colour for the magnet aura segments. */
export const auraColor = (i: number, n: number): number => hsv(i / n, 0.7, 1);

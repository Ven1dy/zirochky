/** Entry point: fonts → renderer → game → UI → loop. */

import '@fontsource-variable/nunito';
import './style.css';
import { AudioEngine } from './audio/AudioEngine';
import { HEROES } from './config/heroes';
import { Game } from './core/Game';
import { Input } from './core/Input';
import { GameRenderer } from './render/Renderer';
import { DomUi } from './ui/Ui';

async function boot(): Promise<void> {
  const params = new URLSearchParams(location.search);
  const stage = document.getElementById('stage')!;
  const uiRoot = document.getElementById('ui')!;
  const splash = document.getElementById('splash');
  if (import.meta.env.DEV && params.has('gallery')) {
    const { runGallery } = await import('./dev/gallery');
    await runGallery(stage, params);
    return;
  }

  // The canvas text (floating "+1", speech bubbles) needs the font before the first frame.
  await Promise.race([
    Promise.all([document.fonts.load("900 46px 'Nunito Variable'"), document.fonts.ready]),
    new Promise((r) => setTimeout(r, 2500)),
  ]);

  const input = new Input();
  const audio = new AudioEngine(true);
  const game = new Game(input, audio);
  audio.setMusic(game.musicOn);

  const renderer = new GameRenderer();
  const lowPower = (navigator.hardwareConcurrency ?? 8) <= 4;
  await renderer.init(stage, {
    fancy: !params.has('lowfx') && !lowPower,
    preference: params.get('renderer') === 'webgpu' ? 'webgpu' : 'webgl',
  });
  renderer.warmUp();
  renderer.setMaxFps(game.fpsCap);
  game.onFpsCap = (fps) => renderer.setMaxFps(fps);

  const ui = new DomUi(uiRoot, game);
  ui.update(game.uiState(), 0);

  // Taps on the game itself (not on UI buttons): steering, honking, menu picks.
  const canvas = renderer.app.canvas;
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const s = game.view.scale;
    game.tap(e.clientX / s, e.clientY / s);
  });
  // Touch pointerdown is not a user activation on every browser; pointerup/click are.
  for (const ev of ['pointerdown', 'pointerup', 'click', 'keydown'] as const) {
    window.addEventListener(ev, () => audio.unlock(), { capture: true });
  }
  document.addEventListener('visibilitychange', () => {
    audio.setSuspended(document.hidden);
    if (document.hidden) game.persist();
  });
  window.addEventListener('pagehide', () => game.persist());

  renderer.app.ticker.add((t) => {
    const dt = Math.min(t.deltaMS / 1000, 0.1);
    try {
      game.update(dt);
      renderer.render(game, dt);
      ui.update(game.uiState(), dt);
    } catch (err) {
      // One bad frame must not freeze the game; log it and keep ticking.
      console.error(err);
    }
  });

  // Debug / screenshot switches: ?race (start at once) &day=150 (night) &biome=3 &season=2 &dist=20000 &hero=fox
  if (params.has('biome')) game.world.biomeForce = Number(params.get('biome'));
  if (params.has('season')) game.world.snapSeason(Number(params.get('season')));
  if (params.has('day')) game.world.dayForce = Number(params.get('day'));
  if (params.has('hero')) game.pickHero(Math.max(0, HEROES.findIndex((h) => h.id === params.get('hero'))));
  if (params.has('dist')) game.race.road = Number(params.get('dist'));
  if (params.has('biome') || params.has('dist')) game.decor.reset(game.w);
  if (params.has('demo')) game.demo = true;
  const mode = params.get('mode');
  if (mode === 'easy' || mode === 'normal') game.setGameMode(mode);
  if (params.has('race') || params.has('demo')) game.start();

  await Promise.race([renderer.loadHero(game), new Promise((r) => setTimeout(r, 3000))]);
  renderer.preloadHeroes(game);
  splash?.classList.add('gone');
  setTimeout(() => splash?.remove(), 600);

  // Debug hooks for the console: __game.world.dayForce = 150 (night), __game.world.biomeForce = 3, ...
  if (import.meta.env.DEV) Object.assign(window, { __game: game, __renderer: renderer });
}

boot().catch((err) => {
  console.error(err);
  const s = document.getElementById('splash');
  if (s) s.textContent = 'Ой! Не вдалося запустити гру 😢';
});

/** Entry point: fonts → renderer → game → UI → loop. */

import '@fontsource-variable/nunito';
import { UPDATE_PRIORITY } from 'pixi.js';
import './style.css';
import { AudioEngine } from './audio/AudioEngine';
import { HEROES } from './config/heroes';
import { DECOS } from './config/shop';
import { Game } from './core/Game';
import { Haptics } from './core/Haptics';
import { Input } from './core/Input';
import { toApp } from './core/Orient';
import { GameRenderer } from './render/Renderer';
import { initI18n, t } from './i18n';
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
  if (params.has('sfx')) {
    const { runSfxPicker } = await import('./dev/sfxPicker');
    runSfxPicker();
    return;
  }

  // Language: the saved choice, else the browser's (`?lang=xx` forces one for testing).
  await initI18n(params.get('lang'));
  const splashTitle = document.getElementById('splash-title');
  if (splashTitle) splashTitle.textContent = t('app.title');

  // The canvas text (floating "+1", speech bubbles) needs the font before the first frame.
  await Promise.race([
    Promise.all([document.fonts.load("900 46px 'Nunito Variable'"), document.fonts.ready]),
    new Promise((r) => setTimeout(r, 2500)),
  ]);

  const input = new Input();
  const audio = new AudioEngine(true);
  const game = new Game(input, audio);
  audio.setMusic(game.musicOn);
  audio.setSfx(game.sfxOn);
  audio.setMusicVolume(game.musicVol);
  audio.setSfxVolume(game.sfxVol);

  const renderer = new GameRenderer();
  const lowPower = (navigator.hardwareConcurrency ?? 8) <= 4;
  await renderer.init(stage, {
    fancy: !params.has('lowfx') && !lowPower,
    preference: params.get('renderer') === 'webgpu' ? 'webgpu' : 'webgl',
    resolution: params.has('res') ? Number(params.get('res')) : undefined,
    antialias: params.get('aa') !== '0',
  });
  renderer.warmUp();
  renderer.setMaxFps(game.fpsCap);
  game.onFpsCap = (fps) => renderer.setMaxFps(fps);

  const ui = new DomUi(uiRoot, game);
  ui.setStickerArt((id) => renderer.stickerUrl(id));
  ui.update(game.uiState(), 0);

  // Taps on the game itself (not on UI buttons): steering, honking, menu picks.
  const canvas = renderer.app.canvas;
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const s = game.view.scale;
    const p = toApp(e.clientX, e.clientY);
    game.tap(p.x / s, p.y / s);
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

  // Frame timing for the adaptive resolution: from the game update to after Pixi's own render.
  let frameStart = 0;
  renderer.app.ticker.add(
    (t) => {
      if (!document.hidden) renderer.adapt(t.deltaMS, performance.now() - frameStart, game.fpsCap);
    },
    undefined,
    UPDATE_PRIORITY.UTILITY,
  );
  renderer.app.ticker.add((t) => {
    const dt = Math.min(t.deltaMS / 1000, 0.1);
    frameStart = performance.now();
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
  // Rendering: &res=1 (fixed resolution, no adapting) &aa=0 (no multisampling) &lowfx (no bloom / vignette)
  if (params.has('biome')) game.world.biomeForce = Number(params.get('biome'));
  if (params.has('season')) game.world.snapSeason(Number(params.get('season')));
  if (params.has('day')) game.world.dayForce = Number(params.get('day'));
  if (params.has('hero')) game.pickHero(Math.max(0, HEROES.findIndex((h) => h.id === params.get('hero'))));
  if (params.has('dist')) game.race.road = Number(params.get('dist'));
  if (params.has('biome') || params.has('dist')) game.decor.reset(game.w);
  if (params.get('stickers') === 'often') game.race.stickers.often = true;
  if (params.get('album') === 'all') game.albumAll = true;
  // &open: opens the sticker album at once (screenshots).
  if (params.has('open')) setTimeout(() => document.querySelector<HTMLElement>('.album-btn')?.click(), 800);
  // &power=shield|grow|turbo|ramp|all: that power-up spawns often
  if (params.has('power')) game.race.powers.debug = params.get('power') || 'all';
  if (params.has('demo')) game.demo = true;
  // ?event=tunnel | train: a road event comes soon after the start, then often.
  const roadEvent = params.get('event');
  if (roadEvent === 'tunnel' || roadEvent === 'train') game.race.events.force = roadEvent;
  if (params.has('eventd')) game.race.events.minAhead = Number(params.get('eventd'));
  // &pattern=heart|arc|zigzag|line|stairs|ring|bigstar|rain makes that star pattern come often
  if (params.has('pattern')) game.race.patterns.force = params.get('pattern') as never;
  // &weather=rain|rainbow|fireflies|wind: start that moment at once and repeat it often.
  const wx = params.get('weather');
  if (wx === 'rain' || wx === 'rainbow' || wx === 'fireflies' || wx === 'wind') {
    game.world.weather.setDebug(wx);
    if (wx === 'fireflies' && !params.has('day')) game.world.dayForce = 150;
    if (wx === 'wind' && !params.has('season')) game.world.snapSeason(1);
  }
  if (params.has('onetouch')) game.save.oneTouch = true;
  if (params.has('tilt') && !game.save.tilt) game.toggleSetting('tilt');
  new Haptics(() => game.save.haptics);
  // «Проходження» / «Пісочниця». Debug links that pick a hero, mode or trip, or start at once, run as
  // «Пісочниця» for the session (not saved) unless ?play says otherwise.
  const play = params.get('play');
  if (play === 'story' || play === 'sandbox') game.playForce = play;
  else if (['race', 'demo', 'hero', 'mode', 'dest'].some((k) => params.has(k))) game.playForce = 'sandbox';
  if (params.has('wallet')) game.save.wallet = Math.max(0, Number(params.get('wallet')) || 0);
  if (params.has('deco')) {
    game.save.deco = {};
    for (const id of (params.get('deco') ?? '').split(',')) {
      const d = DECOS.find((x) => x.id === id);
      if (d) game.save.deco[d.slot] = d.id;
    }
  }
  const mode = params.get('mode');
  if (mode === 'easy' || mode === 'normal' || mode === 'trip') game.setGameMode(mode);
  // «Подорож»: &dest=castle (destination id), &tripfast (trip length x0.1; &tripfast=0.03 = x0.03)
  if (params.has('dest')) game.setTripDest(params.get('dest') ?? '');
  if (params.has('tripfast')) game.tripFast = Number(params.get('tripfast')) || 0.1;
  if (params.has('race') || params.has('demo')) game.start();

  await Promise.race([renderer.loadHero(game), new Promise((r) => setTimeout(r, 3000))]);
  renderer.preloadHeroes(game);
  // The entry screen (src/splash) waits for a tap on its ▶ on a plain visit; debug links and automation
  // (?race, ?biome=…, headless Chrome) skip it as before. `?splash` forces it. While it waits the game is
  // paused, so the hidden menu doesn't take frames from the little runner on weak tablets.
  const plainVisit = [...params.keys()].every((k) => k === 'lang' || k === 'splash');
  const waitSplash = params.has('splash') || (plainVisit && !navigator.webdriver);
  if (window.zrSplash) {
    if (waitSplash) renderer.app.ticker.stop();
    window.zrSplash.ready(waitSplash, () => renderer.app.ticker.start());
  } else {
    splash?.classList.add('gone');
    setTimeout(() => splash?.remove(), 600);
  }
  // After «Почати спочатку» the soft white flash (index.html) melts away over the fresh game.
  const flash = document.getElementById('reset-flash');
  if (flash) {
    requestAnimationFrame(() => (flash.style.opacity = '0'));
    setTimeout(() => flash.remove(), 1600);
  }

  // Debug hooks for the console: __game.world.dayForce = 150 (night), __game.world.biomeForce = 3, ...
  if (import.meta.env.DEV) Object.assign(window, { __game: game, __renderer: renderer });
}

boot().catch((err) => {
  console.error(err);
  const s = document.getElementById('splash');
  if (s) s.textContent = t('app.bootFail');
});

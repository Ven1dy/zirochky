/**
 * Sound picker: `/?sfx`. Lists every obstacle with its candidate hit sounds; a tap plays one and
 * marks it as chosen. The summary line at the bottom ("Качечки 2, Гуси 1, …") is what to send back,
 * so the choice can be written into HIT_PICK. Choices are remembered in localStorage between visits.
 */

import { SR } from '../audio/dsp';
import { VOICE_PICK, VOICE_RATE, VOICE_VARIANTS, renderVoice } from '../audio/voices';
import { HEROES } from '../config/heroes';
import { EXTRA_PICK, EXTRA_SFX, renderExtra } from '../audio/extra';
import { HIT_IDS, HIT_NAMES, HIT_PICK, HIT_VARIANTS, renderHit, type HitSfx } from '../audio/hits';

const STORE = 'zirochky.sfxPick';
const VOICE_STORE = 'zirochky.voicePick';
const EXTRA_STORE = 'zirochky.extraPick';

export function runSfxPicker(): void {
  document.getElementById('splash')?.remove();
  let ctx: AudioContext | null = null;
  const saved = JSON.parse(localStorage.getItem(STORE) ?? '{}') as Partial<Record<HitSfx, number>>;
  const pick: Partial<Record<HitSfx, number>> = { ...saved };
  const vpick: Record<string, number> = JSON.parse(localStorage.getItem(VOICE_STORE) ?? '{}') as Record<string, number>;
  const heroName = (id: string): string => HEROES.find((h) => h.id === id)?.name ?? id;
  const voiceIds = Object.keys(VOICE_VARIANTS);
  const xpick: Record<string, number> = JSON.parse(localStorage.getItem(EXTRA_STORE) ?? '{}') as Record<string, number>;
  const extraIds = Object.keys(EXTRA_SFX);

  const root = document.createElement('div');
  root.style.cssText =
    'position:fixed;inset:0;overflow:auto;background:#fff8ec;color:#3a2a1a;font:16px/1.3 "Nunito Variable",system-ui,sans-serif;padding:16px 16px 120px;z-index:99';
  root.innerHTML = '<h2 style="margin:0 0 4px">Звуки перешкод</h2><p style="margin:0 0 14px;opacity:.7">Натисни, щоб послухати. Останній натиснутий варіант стає вибраним (зелений).</p>';
  document.body.appendChild(root);

  const summary = document.createElement('div');
  summary.style.cssText =
    'position:fixed;left:0;right:0;bottom:0;background:#3a2a1a;color:#fff;padding:10px 16px;font-size:14px;z-index:100;user-select:all';

  const playData = (data: Float32Array, rate: number): void => {
    ctx ??= new AudioContext();
    void ctx.resume();
    const buf = ctx.createBuffer(1, data.length, rate);
    buf.getChannelData(0).set(data);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.value = 0.8;
    src.connect(g).connect(ctx.destination);
    src.start();
  };
  const play = (name: HitSfx, v: number): void => playData(renderHit(name, v), SR);

  const refresh = (): void => {
    const hits = HIT_IDS.map((id) => `${HIT_NAMES[id]} ${(pick[id] ?? HIT_PICK[id] ?? 0) + 1}`);
    const voices = voiceIds.map((id) => `${heroName(id)} ${(vpick[id] ?? VOICE_PICK[id] ?? 0) + 1}`);
    const extras = extraIds.map((id) => `${id} ${(xpick[id] ?? EXTRA_PICK[id] ?? 0) + 1}`);
    summary.textContent = [...hits, ...voices, ...extras].join(', ');
    localStorage.setItem(EXTRA_STORE, JSON.stringify(xpick));
    localStorage.setItem(STORE, JSON.stringify(pick));
    localStorage.setItem(VOICE_STORE, JSON.stringify(vpick));
  };

  for (const id of HIT_IDS) {
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 10px';
    const title = document.createElement('b');
    title.textContent = HIT_NAMES[id];
    title.style.cssText = 'width:150px';
    row.appendChild(title);
    const buttons: HTMLButtonElement[] = [];
    const mark = (): void => {
      const cur = pick[id] ?? HIT_PICK[id] ?? 0;
      buttons.forEach((b, i) => (b.style.background = i === cur ? '#7cd67c' : '#ffe2a8'));
    };
    HIT_VARIANTS[id].forEach((v, i) => {
      const b = document.createElement('button');
      b.textContent = `${i + 1}. ${v.label}`;
      b.style.cssText = 'border:0;border-radius:12px;padding:10px 14px;font:inherit;cursor:pointer;color:inherit';
      b.onclick = () => {
        play(id, i);
        pick[id] = i;
        mark();
        refresh();
      };
      buttons.push(b);
      row.appendChild(b);
    });
    mark();
    root.appendChild(row);
  }

  const h2 = document.createElement('h2');
  h2.textContent = 'Голоси нових героїв';
  h2.style.cssText = 'margin:24px 0 4px';
  root.appendChild(h2);
  for (const id of voiceIds) {
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 10px';
    const title = document.createElement('b');
    title.textContent = heroName(id);
    title.style.cssText = 'width:150px';
    row.appendChild(title);
    const buttons: HTMLButtonElement[] = [];
    const mark = (): void => {
      const cur = vpick[id] ?? VOICE_PICK[id] ?? 0;
      buttons.forEach((b, i) => (b.style.background = i === cur ? '#7cd67c' : '#ffe2a8'));
    };
    VOICE_VARIANTS[id]!.forEach((v, i) => {
      const b = document.createElement('button');
      b.textContent = `${i + 1}. ${v.label}`;
      b.style.cssText = 'border:0;border-radius:12px;padding:10px 14px;font:inherit;cursor:pointer;color:inherit';
      b.onclick = () => {
        const data = renderVoice(id, i);
        if (data) playData(data, VOICE_RATE);
        vpick[id] = i;
        mark();
        refresh();
      };
      buttons.push(b);
      row.appendChild(b);
    });
    mark();
    root.appendChild(row);
  }

  // New feature sounds (audio/extra): honk replies, power-ups, stickers, trips, road events, weather.
  const h3 = document.createElement('h2');
  h3.textContent = 'Нові звуки';
  h3.style.cssText = 'margin:24px 0 4px';
  root.appendChild(h3);
  for (const id of extraIds) {
    const def = EXTRA_SFX[id]!;
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 10px';
    const title = document.createElement('b');
    title.textContent = def.name;
    title.title = id;
    title.style.cssText = 'width:150px';
    row.appendChild(title);
    const buttons: HTMLButtonElement[] = [];
    const mark = (): void => {
      const cur = xpick[id] ?? EXTRA_PICK[id] ?? 0;
      buttons.forEach((b, i) => (b.style.background = i === cur ? '#7cd67c' : '#ffe2a8'));
    };
    def.variants.forEach((v, i) => {
      const b = document.createElement('button');
      b.textContent = `${i + 1}. ${v.label}`;
      b.style.cssText = 'border:0;border-radius:12px;padding:10px 14px;font:inherit;cursor:pointer;color:inherit';
      b.onclick = () => {
        const data = renderExtra(id, i);
        if (data) playData(data, SR);
        xpick[id] = i;
        mark();
        refresh();
      };
      buttons.push(b);
      row.appendChild(b);
    });
    mark();
    root.appendChild(row);
  }
  document.body.appendChild(summary);
  refresh();
}

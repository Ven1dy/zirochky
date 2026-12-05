/**
 * Languages of the game.
 *
 * Ukrainian (`uk/`) is the source: every key lives there, typed. The other languages are flat
 * dictionaries in `locales/<id>.ts`, loaded on demand; a key a locale lacks falls back to English,
 * then to Ukrainian. The first language comes from the browser (`navigator.languages`); the player
 * can switch it in «Налаштування», which is kept in localStorage apart from the save (so «Почати
 * спочатку» keeps it) and rebuilds the whole UI at once (see `onLangChange`).
 *
 * Usage: `t('settings.title')`, `t('race.stars', { n: 30 })`. A message may have `{name}` slots and
 * plural forms (`{ one, few, many, other }`, picked by `Intl.PluralRules` from the `n` param).
 */

import { UK, type UkKey } from './uk';

export type Msg = string | PluralMsg;
export interface PluralMsg {
  zero?: string;
  one?: string;
  two?: string;
  few?: string;
  many?: string;
  other: string;
}

export type MsgKey = UkKey;
export type Dict = Partial<Record<MsgKey, Msg>>;

export const LANGS = [
  { id: 'uk', name: 'Українська' },
  { id: 'en', name: 'English' },
  { id: 'zh', name: '中文' },
  { id: 'hi', name: 'हिन्दी' },
  { id: 'es', name: 'Español' },
  { id: 'fr', name: 'Français' },
  { id: 'ar', name: 'العربية' },
  { id: 'pt', name: 'Português' },
  { id: 'ru', name: 'Русский' },
  { id: 'de', name: 'Deutsch' },
  { id: 'ja', name: '日本語' },
] as const;

export type Lang = (typeof LANGS)[number]['id'];

const STORE_KEY = 'zirochky.lang';
const FALLBACK: Lang = 'en';

const loaders = import.meta.glob<{ default: Dict }>('./locales/*.ts');
const loaded = new Map<Lang, Dict>();
const uk = UK as Record<MsgKey, Msg>;

let cur: Lang = 'uk';
let dict: Dict = uk;
let en: Dict = {};
let plural = new Intl.PluralRules('uk');
const listeners = new Set<(l: Lang) => void>();

const isLang = (v: unknown): v is Lang => LANGS.some((l) => l.id === v);

/** The browser's first supported language (`pt-BR` → `pt`, `zh-TW` → `zh`); English if none. */
export function browserLang(): Lang {
  const list = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const tag of list) {
    const base = (tag || '').toLowerCase().split(/[-_]/)[0];
    if (isLang(base)) return base;
  }
  return FALLBACK;
}

function savedLang(): Lang | null {
  try {
    const v = localStorage.getItem(STORE_KEY);
    return isLang(v) ? v : null;
  } catch {
    return null;
  }
}

async function load(l: Lang): Promise<Dict> {
  if (l === 'uk') return uk; // the source itself, so the English fallback never shadows it
  const have = loaded.get(l);
  if (have) return have;
  const fn = loaders[`./locales/${l}.ts`];
  const d = fn ? (await fn()).default : {};
  loaded.set(l, d);
  return d;
}

function apply(l: Lang, d: Dict): void {
  cur = l;
  dict = d;
  plural = new Intl.PluralRules(l);
  const html = document.documentElement;
  html.lang = l;
  html.classList.toggle('lang-rtl', l === 'ar');
  document.title = t('app.title');
}

/** Pick the start language (saved choice, else the browser's) and load it. Call before building the UI. */
export async function initI18n(force?: string | null): Promise<void> {
  const l = isLang(force) ? force : (savedLang() ?? browserLang());
  try {
    en = await load('en');
    apply(l, await load(l));
  } catch {
    apply('uk', uk);
  }
}

export const lang = (): Lang => cur;

/** Switch the language now: load it, remember it, tell the listeners (the UI rebuilds itself). */
export async function setLang(l: Lang): Promise<void> {
  if (l === cur) return;
  const d = await load(l);
  apply(l, d);
  try {
    localStorage.setItem(STORE_KEY, l);
  } catch {
    /* private mode: the choice lasts this session */
  }
  for (const fn of listeners) fn(l);
}

/** Next / previous language in {@link LANGS}, wrapping around. */
export function stepLang(dir: 1 | -1): Promise<void> {
  const i = LANGS.findIndex((x) => x.id === cur);
  return setLang(LANGS[(i + dir + LANGS.length) % LANGS.length].id);
}

export const langName = (l: Lang = cur): string => LANGS.find((x) => x.id === l)?.name ?? l;

export function onLangChange(fn: (l: Lang) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function pick(m: Msg, n: number | undefined): string {
  if (typeof m === 'string') return m;
  if (n === undefined) return m.other;
  if (n === 0 && m.zero !== undefined) return m.zero;
  return m[plural.select(n)] ?? m.other;
}

/** The message for `key` in the current language, `{slots}` filled from `p` (`p.n` also picks the plural form). */
export function t(key: MsgKey, p?: Record<string, string | number>): string {
  const m = dict[key] ?? en[key] ?? uk[key];
  if (m === undefined) return key;
  // A plural from English/Ukrainian fallback must use that language's rules, not the current one's.
  let s: string;
  if (typeof m !== 'string' && dict[key] === undefined) {
    const src = en[key] !== undefined ? 'en' : 'uk';
    const n = p?.n as number | undefined;
    s = n === undefined ? m.other : (m[new Intl.PluralRules(src).select(n)] ?? m.other);
  } else {
    s = pick(m, p?.n as number | undefined);
  }
  if (p) s = s.replace(/\{(\w+)\}/g, (all, k: string) => (k in p ? String(p[k]) : all));
  return s;
}

/** For keys built at run time (`hero.${id}`): the message if the key exists, else `fallback`. */
export function tk(key: string, fallback = '', p?: Record<string, string | number>): string {
  return key in uk ? t(key as MsgKey, p) : fallback;
}

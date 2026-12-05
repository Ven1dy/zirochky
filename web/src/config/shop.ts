/**
 * «Крамниця» and «Проходження» (story progression).
 *
 * Two ways to play, switched in the menu:
 * - 'sandbox' («Пісочниця») — everything is open at once: every hero, mode, trip and decoration.
 * - 'story'   («Проходження») — the player starts with only the car and «Легка» (few stars there,
 *   «Подорож» and «На рекорд» give more); stars earned in races
 *   go into the wallet and buy new heroes, modes, trips and car decorations in the shop.
 *
 * Every buyable thing has a shop id `<kind>:<ref>` (e.g. 'hero:fox', 'mode:trip', 'mode:lanes5', 'trip:sea',
 * 'deco:crown'). Price 0 = owned from the start. Prices are
 * kid-round on purpose (100, 300, 500, 1000, 2000): decorations and trips are the big goals. Stars keep going into the wallet in both play
 * styles, so switching to «Проходження» later finds them there.
 */

import { HEROES } from './heroes';
import { TRIPS } from './trips';
import type { GameMode } from '../core/Storage';
import { t } from '../i18n';

export type PlayStyle = 'story' | 'sandbox';
export const PLAY_STYLES: readonly PlayStyle[] = ['story', 'sandbox'];

export type ShopKind = 'hero' | 'mode' | 'trip' | 'deco';

/**
 * Where a decoration sits; one item per slot can be worn at a time.
 * - 'hat'   — on top of the hero (crown, party hat, bow, flower...): bottom-centre of its art sits on the top of the sprite.
 * - 'back'  — tied behind the hero and floating above it (balloon, flag): bottom-centre of its art is the tie point.
 * - 'trail' — particles left behind while driving (sparkles, hearts, bubbles, notes, rainbow).
 */
export type DecoSlot = 'hat' | 'back' | 'trail';
export const DECO_SLOTS: readonly DecoSlot[] = ['hat', 'back', 'trail'];

export interface DecoDef {
  /** Short id; the shop id is `deco:<id>`. Art: ui/decoArt.ts (DOM, SVG) and the race layer. */
  id: string;
  name: string;
  slot: DecoSlot;
  price: number;
}

export const DECOS: readonly DecoDef[] = [
  { id: 'flower', get name() { return t('shop.decoFlower'); }, slot: 'hat', price: 200 },
  { id: 'bow', get name() { return t('shop.decoBow'); }, slot: 'hat', price: 300 },
  { id: 'party', get name() { return t('shop.decoParty'); }, slot: 'hat', price: 300 },
  { id: 'cap', get name() { return t('shop.decoCap'); }, slot: 'hat', price: 500 },
  { id: 'crown', get name() { return t('shop.decoCrown'); }, slot: 'hat', price: 2000 },
  { id: 'balloon', get name() { return t('shop.decoBalloon'); }, slot: 'back', price: 200 },
  { id: 'flag', get name() { return t('shop.decoFlag'); }, slot: 'back', price: 500 },
  { id: 'kite', get name() { return t('shop.decoKite'); }, slot: 'back', price: 1000 },
  { id: 'sparkles', get name() { return t('shop.decoSparkles'); }, slot: 'trail', price: 500 },
  { id: 'hearts', get name() { return t('shop.decoHearts'); }, slot: 'trail', price: 500 },
  { id: 'bubbles', get name() { return t('shop.decoBubbles'); }, slot: 'trail', price: 1000 },
  { id: 'notes', get name() { return t('shop.decoNotes'); }, slot: 'trail', price: 1000 },
  { id: 'rainbow', get name() { return t('shop.decoRainbow'); }, slot: 'trail', price: 2000 },
];

export const decoById = (id: string): DecoDef | undefined => DECOS.find((d) => d.id === id);

/** Only the car is owned from the start; the rest cost stars (cheap ones first). */
const HERO_PRICE: Record<string, number> = {
  car: 0,
  kid: 100, dog: 100, taxi: 100, race: 100, bike: 100, cat: 100, bunny: 100, duck: 100,
  bus: 300, tractor: 300, fire: 300, police: 300, girl_bike: 300, boy_bmx: 300, frog: 300, fox: 300, bear: 300,
  truck: 500, icecream: 500, digger: 500, girl_trike: 500, boy_mtb: 500, girl_scooter: 500,
  panda: 500, penguin: 500, pig: 500, hedgehog: 500, dino: 500,
  train: 1000, unicorn: 1000, elephant: 1000, monkey: 1000, robot: 1000,
};
/** A hero missing from the table (added later) costs this. */
const HERO_PRICE_DEFAULT = 500;

const MODE_PRICE: Record<GameMode, number> = { easy: 0, trip: 300, normal: 500 };
export const MODE_NAMES: Record<GameMode, string> = {
  get easy() { return t('shop.modeEasy'); },
  get normal() { return t('shop.modeNormal'); },
  get trip() { return t('shop.modeTrip'); },
};

/**
 * The wide road (5 lanes) is sold on the «Режими» tab as `mode:lanes5`; 3 lanes are free.
 * Its ref isn't a GameMode, so code that reads a mode item's ref must check it first.
 */
export const LANES5_ID = 'mode:lanes5';
const LANES5_PRICE = 300;

/** «До бабусі» comes with the «Подорож» mode; the other destinations are bought one by one. */
const TRIP_PRICE: Record<string, number> = { grandma: 0, farm: 300, sea: 500, shop: 500, park: 1000, castle: 1000, candy: 2000, zoo: 500, aqua: 1000, space: 2000 };
const TRIP_PRICE_DEFAULT = 1000;

export interface ShopItem {
  /** `<kind>:<ref>`. */
  id: string;
  kind: ShopKind;
  /** Hero id, game mode, trip id or deco id. */
  ref: string;
  name: string;
  /** Stars; 0 = owned from the start. */
  price: number;
  /** Decorations only. */
  slot?: DecoSlot;
}

export const shopId = (kind: ShopKind, ref: string): string => `${kind}:${ref}`;

/** Everything in the shop, in display order per kind. */
export const SHOP_ITEMS: readonly ShopItem[] = [
  ...HEROES.map((h): ShopItem => ({
    id: shopId('hero', h.id), kind: 'hero', ref: h.id, get name() { return h.name; }, price: HERO_PRICE[h.id] ?? HERO_PRICE_DEFAULT,
  })),
  ...(['easy', 'trip', 'normal'] as const).map((m): ShopItem => ({
    id: shopId('mode', m), kind: 'mode', ref: m, get name() { return MODE_NAMES[m]; }, price: MODE_PRICE[m],
  })),
  { id: LANES5_ID, kind: 'mode', ref: 'lanes5', get name() { return t('shop.modeLanes5'); }, price: LANES5_PRICE },
  ...TRIPS.map((tr): ShopItem => ({
    id: shopId('trip', tr.id), kind: 'trip', ref: tr.id, get name() { return tr.short; }, price: TRIP_PRICE[tr.id] ?? TRIP_PRICE_DEFAULT,
  })),
  ...DECOS.map((d): ShopItem => ({ id: shopId('deco', d.id), kind: 'deco', ref: d.id, get name() { return d.name; }, price: d.price, slot: d.slot })),
];

const BY_ID = new Map(SHOP_ITEMS.map((i) => [i.id, i]));
export const shopItem = (id: string): ShopItem | undefined => BY_ID.get(id);

/** Price in stars (0 = free from the start; unknown ids are free). */
export const priceOf = (id: string): number => BY_ID.get(id)?.price ?? 0;

/** What the unlock checks need: the play style and the ids bought so far. */
export interface Ownership {
  play: PlayStyle;
  owned: readonly string[];
}

/** Open to play with: everything in «Пісочниця»; free or bought in «Проходження». */
export function isUnlocked(o: Ownership, id: string): boolean {
  return o.play === 'sandbox' || priceOf(id) <= 0 || o.owned.includes(id);
}

/**
 * The shop item a tap on `item` buys: a free destination («До бабусі») comes with the «Подорож» mode, so
 * while the mode is locked its card sells the mode.
 */
export function buyTarget(o: Ownership, item: ShopItem): ShopItem {
  const mode = shopId('mode', 'trip');
  return item.kind === 'trip' && item.price <= 0 && !isUnlocked(o, mode) ? BY_ID.get(mode)! : item;
}

/** A «Подорож» destination is playable only with the mode itself open. */
export function tripUnlocked(o: Ownership, tripId: string): boolean {
  return isUnlocked(o, shopId('mode', 'trip')) && isUnlocked(o, shopId('trip', tripId));
}

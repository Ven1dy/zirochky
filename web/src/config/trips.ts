/** «Подорож» destinations: where the road leads, which biome the last stretch runs in, how long the way is. */

import { t } from '../i18n';
import { Biome } from './biomes';

export interface TripDef {
  id: string;
  /** Shown in the menu hint and on the arrival card. */
  title: string;
  /** Short name for the menu button. */
  short: string;
  /** Menu hint: "їдемо ...". */
  hint: string;
  biome: Biome;
  /** Art key of the landmark (render/art/features/trip.ts). */
  art: string;
  /** Road units from the start to the stop in front of the landmark (~2-2.5 min at cruising speed). */
  len: number;
  /** Landmark size factor. */
  scale: number;
}

export const TRIPS: readonly TripDef[] = [
  { id: 'grandma', get title() { return t('world.tripGrandma'); }, get short() { return t('world.tripGrandmaShort'); }, get hint() { return t('world.tripGrandmaHint'); }, biome: Biome.Village, art: 'dest:grandma', len: 31000, scale: 1.1 },
  { id: 'sea', get title() { return t('world.tripSea'); }, get short() { return t('world.tripSeaShort'); }, get hint() { return t('world.tripSeaHint'); }, biome: Biome.Sea, art: 'dest:sea', len: 33000, scale: 1.1 },
  { id: 'castle', get title() { return t('world.tripCastle'); }, get short() { return t('world.tripCastleShort'); }, get hint() { return t('world.tripCastleHint'); }, biome: Biome.Kingdom, art: 'dest:castle', len: 34000, scale: 1.1 },
  { id: 'candy', get title() { return t('world.tripCandy'); }, get short() { return t('world.tripCandyShort'); }, get hint() { return t('world.tripCandyHint'); }, biome: Biome.Candy, art: 'dest:candy', len: 32000, scale: 1.1 },
  { id: 'farm', get title() { return t('world.tripFarm'); }, get short() { return t('world.tripFarmShort'); }, get hint() { return t('world.tripFarmHint'); }, biome: Biome.Farm, art: 'dest:farm', len: 30000, scale: 1.1 },
  { id: 'shop', get title() { return t('world.tripShop'); }, get short() { return t('world.tripShopShort'); }, get hint() { return t('world.tripShopHint'); }, biome: Biome.Town, art: 'dest:shop', len: 29000, scale: 1.1 },
  { id: 'park', get title() { return t('world.tripPark'); }, get short() { return t('world.tripParkShort'); }, get hint() { return t('world.tripParkHint'); }, biome: Biome.Meadow, art: 'dest:park', len: 34000, scale: 1.1 },
  { id: 'space', get title() { return t('world.tripSpace'); }, get short() { return t('world.tripSpaceShort'); }, get hint() { return t('world.tripSpaceHint'); }, biome: Biome.Canyon, art: 'dest:space', len: 34000, scale: 1.1 },
  { id: 'zoo', get title() { return t('world.tripZoo'); }, get short() { return t('world.tripZooShort'); }, get hint() { return t('world.tripZooHint'); }, biome: Biome.Forest, art: 'dest:zoo', len: 32000, scale: 1.1 },
  { id: 'aqua', get title() { return t('world.tripAqua'); }, get short() { return t('world.tripAquaShort'); }, get hint() { return t('world.tripAquaHint'); }, biome: Biome.Lake, art: 'dest:aqua', len: 33000, scale: 1.1 },
];

export const tripById = (id: string): TripDef => TRIPS.find((t) => t.id === id) ?? TRIPS[0];

/** The destination after `id` (wraps around). */
export const nextTrip = (id: string): TripDef => TRIPS[(TRIPS.findIndex((t) => t.id === id) + 1) % TRIPS.length];

/** The destination biome starts at this share of the way (rounded down to a biome stretch boundary). */
export const TRIP_DEST_FROM = 0.62;
/** Distance ahead of the stop where the landmark stands (road units). */
export const TRIP_LANDMARK_GAP = 480;
/** Braking deceleration of the final glide (units/s^2). */
export const TRIP_DECEL = 170;

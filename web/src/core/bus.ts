/**
 * Game-wide event bus: gameplay modules announce what happened, side systems (haptics, honk
 * reactions, toasts, sounds) listen. Keeps features decoupled: an emitter never knows who listens.
 * Events are fire-and-forget and synchronous; listeners must be cheap.
 */

export interface BusEvents {
  /** The player honked (hero voice). x/y = hero screen position. */
  honk: { x: number; y: number };
  /** Stars collected (amount, screen position). */
  collect: { amount: number; x: number; y: number };
  /** Bumped into an obstacle (any mode). */
  hit: { kind: string };
  /** «На рекорд»: a life was lost. */
  hurt: { lives: number };
  /** A power-up was picked up / ran out ('shield' | 'turbo' | 'grow' | 'jump' | 'rainbow' ...). */
  power: { kind: string; on: boolean };
  /** A new (or repeated) sticker was found. */
  sticker: { id: string; isNew: boolean };
  /** A milestone cheer (star milestones, see STAR_CHEERS; trip halfway). */
  cheer: { title: string };
  /** «Подорож»: the destination is reached. */
  arrive: { dest: string };
  /** A road event started ('tunnel' | 'train' | 'starRain' | ...). */
  roadEvent: { kind: string; on: boolean };
  /** Lane change (dir -1 / 1); bump = hit the road edge. */
  steer: { dir: number; bump: boolean };
  /** A new race started (any mode). */
  raceStart: { mode: string };
  /** «Крамниця»: something was bought (shop id, config/shop.ts). */
  buy: { id: string };
}

export type BusName = keyof BusEvents;
type Listener<K extends BusName> = (e: BusEvents[K]) => void;

class Bus {
  private readonly map = new Map<BusName, Set<Listener<never>>>();

  on<K extends BusName>(name: K, fn: Listener<K>): () => void {
    let set = this.map.get(name);
    if (!set) {
      set = new Set();
      this.map.set(name, set);
    }
    set.add(fn as Listener<never>);
    return () => set!.delete(fn as Listener<never>);
  }

  emit<K extends BusName>(name: K, e: BusEvents[K]): void {
    const set = this.map.get(name);
    if (!set) return;
    for (const fn of set) {
      try {
        (fn as Listener<K>)(e);
      } catch (err) {
        console.error(err);
      }
    }
  }
}

export const bus = new Bus();

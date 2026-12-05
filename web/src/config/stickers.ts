/**
 * Sticker album: rare finds on the road. Eight per biome (a book spread each), four seasonal ones (any biome, only in
 * their season), one golden star (anywhere, rarest) and eight per «Подорож» destination (never on the road: one is
 * given on every arrival until all eight are collected). Art is served as `st:<id>`
 * (render/art/features/stickers.ts).
 */

import { t } from '../i18n';
import { Biome } from './biomes';
import type { SeasonId } from './themes';

export interface StickerDef {
  id: string;
  /** Ukrainian name shown in the album and the toast. */
  name: string;
  /** Biome where it can be found (-1 = any biome). */
  biome: number;
  /** Only in this season (seasonal stickers). */
  season?: SeasonId;
  /** Extra rare (the golden star). */
  rare?: boolean;
  /** «Подорож» gift: the destination id (config/trips.ts); given on arrival, never found on the road. */
  trip?: string;
}

export const STICKERS: readonly StickerDef[] = [
  { id: 'ladybug', get name() { return t('stickers.ladybug'); }, biome: Biome.Meadow },
  { id: 'daisy', get name() { return t('stickers.daisy'); }, biome: Biome.Meadow },
  { id: 'bee', get name() { return t('stickers.bee'); }, biome: Biome.Meadow },
  { id: 'butterfly', get name() { return t('stickers.butterfly'); }, biome: Biome.Meadow },
  { id: 'snail', get name() { return t('stickers.snail'); }, biome: Biome.Meadow },
  { id: 'dandelion', get name() { return t('stickers.dandelion'); }, biome: Biome.Meadow },
  { id: 'bunny', get name() { return t('stickers.bunny'); }, biome: Biome.Meadow },
  { id: 'clover', get name() { return t('stickers.clover'); }, biome: Biome.Meadow },

  { id: 'acorn', get name() { return t('stickers.acorn'); }, biome: Biome.Forest },
  { id: 'mushroom', get name() { return t('stickers.mushroom'); }, biome: Biome.Forest },
  { id: 'squirrel', get name() { return t('stickers.squirrel'); }, biome: Biome.Forest },
  { id: 'hedgehog', get name() { return t('stickers.hedgehog'); }, biome: Biome.Forest },
  { id: 'owl', get name() { return t('stickers.owl'); }, biome: Biome.Forest },
  { id: 'pinecone', get name() { return t('stickers.pinecone'); }, biome: Biome.Forest },
  { id: 'fox', get name() { return t('stickers.fox'); }, biome: Biome.Forest },
  { id: 'strawberry', get name() { return t('stickers.strawberry'); }, biome: Biome.Forest },

  { id: 'crystal', get name() { return t('stickers.crystal'); }, biome: Biome.Mount },
  { id: 'edelweiss', get name() { return t('stickers.edelweiss'); }, biome: Biome.Mount },
  { id: 'kid_goat', get name() { return t('stickers.kidGoat'); }, biome: Biome.Mount },
  { id: 'eagle', get name() { return t('stickers.eagle'); }, biome: Biome.Mount },
  { id: 'peak', get name() { return t('stickers.peak'); }, biome: Biome.Mount },
  { id: 'backpack', get name() { return t('stickers.backpack'); }, biome: Biome.Mount },
  { id: 'marmot', get name() { return t('stickers.marmot'); }, biome: Biome.Mount },
  { id: 'cowbell', get name() { return t('stickers.cowbell'); }, biome: Biome.Mount },

  { id: 'frog', get name() { return t('stickers.frog'); }, biome: Biome.Lake },
  { id: 'lily', get name() { return t('stickers.lily'); }, biome: Biome.Lake },
  { id: 'fish', get name() { return t('stickers.fish'); }, biome: Biome.Lake },
  { id: 'duckling', get name() { return t('stickers.duckling'); }, biome: Biome.Lake },
  { id: 'dragonfly', get name() { return t('stickers.dragonfly'); }, biome: Biome.Lake },
  { id: 'boat', get name() { return t('stickers.boat'); }, biome: Biome.Lake },
  { id: 'beaver', get name() { return t('stickers.beaver'); }, biome: Biome.Lake },
  { id: 'turtle', get name() { return t('stickers.turtle'); }, biome: Biome.Lake },

  { id: 'rooster', get name() { return t('stickers.rooster'); }, biome: Biome.Village },
  { id: 'pot', get name() { return t('stickers.pot'); }, biome: Biome.Village },
  { id: 'wreath', get name() { return t('stickers.wreath'); }, biome: Biome.Village },
  { id: 'kitten', get name() { return t('stickers.kitten'); }, biome: Biome.Village },
  { id: 'bread', get name() { return t('stickers.bread'); }, biome: Biome.Village },
  { id: 'hut', get name() { return t('stickers.hut'); }, biome: Biome.Village },
  { id: 'stork', get name() { return t('stickers.stork'); }, biome: Biome.Village },
  { id: 'pysanka', get name() { return t('stickers.pysanka'); }, biome: Biome.Village },

  { id: 'carrot', get name() { return t('stickers.carrot'); }, biome: Biome.Farm },
  { id: 'egg', get name() { return t('stickers.egg'); }, biome: Biome.Farm },
  { id: 'sunflower', get name() { return t('stickers.sunflower'); }, biome: Biome.Farm },
  { id: 'piglet', get name() { return t('stickers.piglet'); }, biome: Biome.Farm },
  { id: 'cow', get name() { return t('stickers.cow'); }, biome: Biome.Farm },
  { id: 'tractor', get name() { return t('stickers.tractor'); }, biome: Biome.Farm },
  { id: 'chick', get name() { return t('stickers.chick'); }, biome: Biome.Farm },
  { id: 'pumpkin', get name() { return t('stickers.pumpkin'); }, biome: Biome.Farm },

  { id: 'balloon', get name() { return t('stickers.balloon'); }, biome: Biome.Town },
  { id: 'icecream', get name() { return t('stickers.icecream'); }, biome: Biome.Town },
  { id: 'traffic_light', get name() { return t('stickers.trafficLight'); }, biome: Biome.Town },
  { id: 'bus', get name() { return t('stickers.bus'); }, biome: Biome.Town },
  { id: 'pizza', get name() { return t('stickers.pizza'); }, biome: Biome.Town },
  { id: 'kite', get name() { return t('stickers.kite'); }, biome: Biome.Town },
  { id: 'scooter', get name() { return t('stickers.scooter'); }, biome: Biome.Town },
  { id: 'pigeon', get name() { return t('stickers.pigeon'); }, biome: Biome.Town },

  { id: 'shell', get name() { return t('stickers.shell'); }, biome: Biome.Sea },
  { id: 'starfish', get name() { return t('stickers.starfish'); }, biome: Biome.Sea },
  { id: 'anchor', get name() { return t('stickers.anchor'); }, biome: Biome.Sea },
  { id: 'crab', get name() { return t('stickers.crab'); }, biome: Biome.Sea },
  { id: 'octopus', get name() { return t('stickers.octopus'); }, biome: Biome.Sea },
  { id: 'whale', get name() { return t('stickers.whale'); }, biome: Biome.Sea },
  { id: 'lighthouse', get name() { return t('stickers.lighthouse'); }, biome: Biome.Sea },
  { id: 'dolphin', get name() { return t('stickers.dolphin'); }, biome: Biome.Sea },

  { id: 'cactus', get name() { return t('stickers.cactus'); }, biome: Biome.Canyon },
  { id: 'horseshoe', get name() { return t('stickers.horseshoe'); }, biome: Biome.Canyon },
  { id: 'lizard', get name() { return t('stickers.lizard'); }, biome: Biome.Canyon },
  { id: 'hat', get name() { return t('stickers.hat'); }, biome: Biome.Canyon },
  { id: 'camel', get name() { return t('stickers.camel'); }, biome: Biome.Canyon },
  { id: 'nugget', get name() { return t('stickers.nugget'); }, biome: Biome.Canyon },
  { id: 'feather', get name() { return t('stickers.feather'); }, biome: Biome.Canyon },
  { id: 'snake', get name() { return t('stickers.snake'); }, biome: Biome.Canyon },

  { id: 'crown', get name() { return t('stickers.crown'); }, biome: Biome.Kingdom },
  { id: 'wand', get name() { return t('stickers.wand'); }, biome: Biome.Kingdom },
  { id: 'unicorn', get name() { return t('stickers.unicorn'); }, biome: Biome.Kingdom },
  { id: 'castle', get name() { return t('stickers.castle'); }, biome: Biome.Kingdom },
  { id: 'dragon', get name() { return t('stickers.dragon'); }, biome: Biome.Kingdom },
  { id: 'shield', get name() { return t('stickers.shield'); }, biome: Biome.Kingdom },
  { id: 'key', get name() { return t('stickers.key'); }, biome: Biome.Kingdom },
  { id: 'potion', get name() { return t('stickers.potion'); }, biome: Biome.Kingdom },

  { id: 'lollipop', get name() { return t('stickers.lollipop'); }, biome: Biome.Candy },
  { id: 'cupcake', get name() { return t('stickers.cupcake'); }, biome: Biome.Candy },
  { id: 'gingerbread', get name() { return t('stickers.gingerbread'); }, biome: Biome.Candy },
  { id: 'candy', get name() { return t('stickers.candy'); }, biome: Biome.Candy },
  { id: 'donut', get name() { return t('stickers.donut'); }, biome: Biome.Candy },
  { id: 'cake', get name() { return t('stickers.cake'); }, biome: Biome.Candy },
  { id: 'chocolate', get name() { return t('stickers.chocolate'); }, biome: Biome.Candy },
  { id: 'gummy', get name() { return t('stickers.gummy'); }, biome: Biome.Candy },

  { id: 'snowflake', get name() { return t('stickers.snowflake'); }, biome: -1, season: 'winter' },
  { id: 'maple_leaf', get name() { return t('stickers.mapleLeaf'); }, biome: -1, season: 'autumn' },
  { id: 'snowdrop', get name() { return t('stickers.snowdrop'); }, biome: -1, season: 'spring' },
  { id: 'watermelon', get name() { return t('stickers.watermelon'); }, biome: -1, season: 'summer' },

  { id: 'gold_star', get name() { return t('stickers.goldStar'); }, biome: -1, rare: true },

  { id: 'pie', get name() { return t('stickers.pie'); }, biome: -1, trip: 'grandma' },
  { id: 'yarn', get name() { return t('stickers.yarn'); }, biome: -1, trip: 'grandma' },
  { id: 'glasses', get name() { return t('stickers.glasses'); }, biome: -1, trip: 'grandma' },
  { id: 'varenyk', get name() { return t('stickers.varenyk'); }, biome: -1, trip: 'grandma' },
  { id: 'teapot', get name() { return t('stickers.teapot'); }, biome: -1, trip: 'grandma' },
  { id: 'jam', get name() { return t('stickers.jam'); }, biome: -1, trip: 'grandma' },
  { id: 'socks', get name() { return t('stickers.socks'); }, biome: -1, trip: 'grandma' },
  { id: 'bouquet', get name() { return t('stickers.bouquet'); }, biome: -1, trip: 'grandma' },

  { id: 'bucket', get name() { return t('stickers.bucket'); }, biome: -1, trip: 'sea' },
  { id: 'beach_umbrella', get name() { return t('stickers.beachUmbrella'); }, biome: -1, trip: 'sea' },
  { id: 'swim_ring', get name() { return t('stickers.swimRing'); }, biome: -1, trip: 'sea' },
  { id: 'sandcastle', get name() { return t('stickers.sandcastle'); }, biome: -1, trip: 'sea' },
  { id: 'seagull', get name() { return t('stickers.seagull'); }, biome: -1, trip: 'sea' },
  { id: 'jellyfish', get name() { return t('stickers.jellyfish'); }, biome: -1, trip: 'sea' },
  { id: 'flipflops', get name() { return t('stickers.flipflops'); }, biome: -1, trip: 'sea' },
  { id: 'flippers', get name() { return t('stickers.flippers'); }, biome: -1, trip: 'sea' },

  { id: 'sword', get name() { return t('stickers.sword'); }, biome: -1, trip: 'castle' },
  { id: 'flag', get name() { return t('stickers.flag'); }, biome: -1, trip: 'castle' },
  { id: 'helmet', get name() { return t('stickers.helmet'); }, biome: -1, trip: 'castle' },
  { id: 'carriage', get name() { return t('stickers.carriage'); }, biome: -1, trip: 'castle' },
  { id: 'chest', get name() { return t('stickers.chest'); }, biome: -1, trip: 'castle' },
  { id: 'throne', get name() { return t('stickers.throne'); }, biome: -1, trip: 'castle' },
  { id: 'trumpet', get name() { return t('stickers.trumpet'); }, biome: -1, trip: 'castle' },
  { id: 'mirror', get name() { return t('stickers.mirror'); }, biome: -1, trip: 'castle' },

  { id: 'cotton_candy', get name() { return t('stickers.cottonCandy'); }, biome: -1, trip: 'candy' },
  { id: 'macaron', get name() { return t('stickers.macaron'); }, biome: -1, trip: 'candy' },
  { id: 'candy_cane', get name() { return t('stickers.candyCane'); }, biome: -1, trip: 'candy' },
  { id: 'jelly', get name() { return t('stickers.jelly'); }, biome: -1, trip: 'candy' },
  { id: 'marshmallow', get name() { return t('stickers.marshmallow'); }, biome: -1, trip: 'candy' },
  { id: 'waffle', get name() { return t('stickers.waffle'); }, biome: -1, trip: 'candy' },
  { id: 'cookie', get name() { return t('stickers.cookie'); }, biome: -1, trip: 'candy' },
  { id: 'candy_jar', get name() { return t('stickers.candyJar'); }, biome: -1, trip: 'candy' },

  { id: 'sheep', get name() { return t('stickers.sheep'); }, biome: -1, trip: 'farm' },
  { id: 'horse', get name() { return t('stickers.horse'); }, biome: -1, trip: 'farm' },
  { id: 'goose', get name() { return t('stickers.goose'); }, biome: -1, trip: 'farm' },
  { id: 'hay', get name() { return t('stickers.hay'); }, biome: -1, trip: 'farm' },
  { id: 'windmill', get name() { return t('stickers.windmill'); }, biome: -1, trip: 'farm' },
  { id: 'scarecrow', get name() { return t('stickers.scarecrow'); }, biome: -1, trip: 'farm' },
  { id: 'milk_can', get name() { return t('stickers.milkCan'); }, biome: -1, trip: 'farm' },
  { id: 'puppy', get name() { return t('stickers.puppy'); }, biome: -1, trip: 'farm' },

  { id: 'cart', get name() { return t('stickers.cart'); }, biome: -1, trip: 'shop' },
  { id: 'coin', get name() { return t('stickers.coin'); }, biome: -1, trip: 'shop' },
  { id: 'banana', get name() { return t('stickers.banana'); }, biome: -1, trip: 'shop' },
  { id: 'cheese', get name() { return t('stickers.cheese'); }, biome: -1, trip: 'shop' },
  { id: 'apple', get name() { return t('stickers.apple'); }, biome: -1, trip: 'shop' },
  { id: 'juice', get name() { return t('stickers.juice'); }, biome: -1, trip: 'shop' },
  { id: 'shop_bag', get name() { return t('stickers.shopBag'); }, biome: -1, trip: 'shop' },
  { id: 'broccoli', get name() { return t('stickers.broccoli'); }, biome: -1, trip: 'shop' },

  { id: 'carousel', get name() { return t('stickers.carousel'); }, biome: -1, trip: 'park' },
  { id: 'ferris_wheel', get name() { return t('stickers.ferrisWheel'); }, biome: -1, trip: 'park' },
  { id: 'coaster', get name() { return t('stickers.coaster'); }, biome: -1, trip: 'park' },
  { id: 'ticket', get name() { return t('stickers.ticket'); }, biome: -1, trip: 'park' },
  { id: 'popcorn', get name() { return t('stickers.popcorn'); }, biome: -1, trip: 'park' },
  { id: 'clown', get name() { return t('stickers.clown'); }, biome: -1, trip: 'park' },
  { id: 'bubbles', get name() { return t('stickers.bubbles'); }, biome: -1, trip: 'park' },
  { id: 'teddy', get name() { return t('stickers.teddy'); }, biome: -1, trip: 'park' },

  { id: 'rocket', get name() { return t('stickers.rocket'); }, biome: -1, trip: 'space' },
  { id: 'astronaut', get name() { return t('stickers.astronaut'); }, biome: -1, trip: 'space' },
  { id: 'planet', get name() { return t('stickers.planet'); }, biome: -1, trip: 'space' },
  { id: 'moon', get name() { return t('stickers.moon'); }, biome: -1, trip: 'space' },
  { id: 'satellite', get name() { return t('stickers.satellite'); }, biome: -1, trip: 'space' },
  { id: 'alien', get name() { return t('stickers.alien'); }, biome: -1, trip: 'space' },
  { id: 'comet', get name() { return t('stickers.comet'); }, biome: -1, trip: 'space' },
  { id: 'rover', get name() { return t('stickers.rover'); }, biome: -1, trip: 'space' },

  { id: 'lion_cub', get name() { return t('stickers.lionCub'); }, biome: -1, trip: 'zoo' },
  { id: 'giraffe', get name() { return t('stickers.giraffe'); }, biome: -1, trip: 'zoo' },
  { id: 'elephant', get name() { return t('stickers.elephant'); }, biome: -1, trip: 'zoo' },
  { id: 'zebra', get name() { return t('stickers.zebra'); }, biome: -1, trip: 'zoo' },
  { id: 'monkey', get name() { return t('stickers.monkey'); }, biome: -1, trip: 'zoo' },
  { id: 'panda', get name() { return t('stickers.panda'); }, biome: -1, trip: 'zoo' },
  { id: 'penguin', get name() { return t('stickers.penguin'); }, biome: -1, trip: 'zoo' },
  { id: 'flamingo', get name() { return t('stickers.flamingo'); }, biome: -1, trip: 'zoo' },

  { id: 'water_slide', get name() { return t('stickers.waterSlide'); }, biome: -1, trip: 'aqua' },
  { id: 'rubber_duck', get name() { return t('stickers.rubberDuck'); }, biome: -1, trip: 'aqua' },
  { id: 'water_gun', get name() { return t('stickers.waterGun'); }, biome: -1, trip: 'aqua' },
  { id: 'goggles', get name() { return t('stickers.goggles'); }, biome: -1, trip: 'aqua' },
  { id: 'beach_ball', get name() { return t('stickers.beachBall'); }, biome: -1, trip: 'aqua' },
  { id: 'air_mattress', get name() { return t('stickers.airMattress'); }, biome: -1, trip: 'aqua' },
  { id: 'float_croc', get name() { return t('stickers.floatCroc'); }, biome: -1, trip: 'aqua' },
  { id: 'towel', get name() { return t('stickers.towel'); }, biome: -1, trip: 'aqua' },
];

export const STICKER_BY_ID: ReadonlyMap<string, StickerDef> = new Map(STICKERS.map((s) => [s.id, s]));

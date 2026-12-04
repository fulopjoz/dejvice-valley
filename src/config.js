import contract from '../docs/contract/world-contract.json' with { type: 'json' };

// Dejvická Valley — Core World Configuration & Palette Tokens (160x112 contract canvas)

export const TILE_SIZE = 16;
export const MAP_W = 160;
export const MAP_H = 112;
export const WORLD_W = MAP_W * TILE_SIZE; // 3200
export const WORLD_H = MAP_H * TILE_SIZE; // 2240
export const DEFAULT_ZOOM = 3;
export const MIN_ZOOM = 2;
export const MAX_ZOOM = 4;

export const TILE_TYPES = {
  GROUND: {
    GRASS: 0,
    GRASS_LUSH: 1,
    GRASS_CLOVER: 2,
    HILL_GRASS: 3,
    STADIUM_TURF: 4,
    SOIL: 5,
  },
  PATH: {
    NONE: 0,
    DIRT_PATH: 1,
    COBBLE: 2,
    BRICK_PLAZA: 3,
    GRANITE_PLAZA: 4,
    ASPHALT: 5,
    SIDEWALK: 6,
    CROSSWALK_H: 7,
    CROSSWALK_V: 8,
    BRIDGE: 9,
    STAIRS: 10,
  },
  WATER: {
    NONE: 0,
    CREEK: 1,
    FOUNTAIN: 2,
    POOL: 3,
  },
  DECOR: {
    NONE: 0,
    POPPY_PATCH: 1,
    WILDFLOWER: 2,
    PEBBLES: 3,
    CLOVER: 4,
    FALL_LEAVES: 5,
    SHADE_FERN: 6,
  },
};

export const ZONES = Object.fromEntries(contract.zones.map((z) => [
  z.id,
  {
    id: z.id,
    // display name (upstream English-bakes-at-config convention) + Czech official name (contract data)
    name: z.name_en,
    subtitle: z.name_cs,
    bounds: { x1: z.bounds.x0, y1: z.bounds.y0, x2: z.bounds.x1, y2: z.bounds.y1 },
    accentColor: '#e0a458', // cosmetic single accent for v1 (design choice, not contract data)
  },
]));

export const WEATHER_TYPES = ['sunny', 'fog', 'drizzle', 'golden'];

export const PALETTE_TOKENS = {
  // Warm Pelican-Town-meets-California greens
  grassHighlight: '#8bcc52',
  grassLight: '#76b843',
  grassMid: '#62a33a',
  grassDark: '#4d8633',
  grassDeep: '#396930',
  hillGrass: '#7db146',
  stadiumTurfLight: '#49a848',
  stadiumTurfDark: '#3b923d',

  // Earth, paths, plazas
  dirtHighlight: '#e5c690',
  dirtLight: '#d6ae72',
  dirtMid: '#c29659',
  dirtShadow: '#9e7442',
  brickLight: '#cf8264',
  brickMid: '#b86d52',
  brickDark: '#8c4e39',
  graniteLight: '#ece6da',
  graniteMid: '#d9d2c5',
  graniteDark: '#a8a093',
  asphaltLight: '#5a5f6b',
  asphaltMid: '#484d58',
  asphaltDark: '#393d47',
  sidewalk: '#cfc7b9',

  // Architecture
  terracottaLight: '#e27c54',
  terracottaMid: '#c95e3a',
  terracottaDark: '#994025',
  bronzeLight: '#7ab89f',
  bronzeMid: '#5a9a82',
  bronzeDark: '#396958',
  redwoodBark: '#8a4c32',
  oakCanopy: '#3d783c',
  eucalyptusCanopy: '#5a8e74',

  // Water & Sky
  waterDeep: '#367da8',
  waterMid: '#4799c9',
  waterLight: '#67b8e3',
  waterSparkle: '#a6e8fa',

  // Accents & Flora
  poppyOrange: '#ff8e1c',
  poppyGold: '#ffbe3b',
  lavender: '#9b74c9',
  calBlue: '#003262',
  calGold: '#FDB515',

  // Stardew UI & outlines
  outlineWarm: '#3b2820',
  outlineSlate: '#2c3540',
  woodDark: '#4a2511',
  woodMid: '#a86434',
  woodLight: '#e0a458',
  parchment: '#f8e7c4',
  parchmentDark: '#e6cfa3',
  nightGlowWarm: '#ffcf70',
};

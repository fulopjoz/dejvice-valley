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

export const ZONES = {
  gourmet_ghetto: {
    id: 'gourmet_ghetto',
    name: 'North Shattuck · Gourmet Ghetto',
    subtitle: 'Chez Panisse · Cheese Board Collective · Cha Thai Tea',
    bounds: { x1: 0, y1: 0, x2: 38, y2: 24 },
    accentColor: '#d97a3a',
  },
  downtown: {
    id: 'downtown',
    name: 'Downtown Berkeley',
    subtitle: 'BART Plaza · BAMPFA · SkyDeck · Shattuck & University Ave',
    bounds: { x1: 0, y1: 25, x2: 40, y2: 139 },
    accentColor: '#e89b3c',
  },
  west_campus: {
    id: 'west_campus',
    name: 'West Crescent & Eucalyptus Grove',
    subtitle: 'Strawberry Creek · VLSB · RSF · Zellerbach Hall',
    bounds: { x1: 41, y1: 25, x2: 67, y2: 102 },
    accentColor: '#4e9c6e',
  },
  northside: {
    id: 'northside',
    name: 'Northside & Engineering',
    subtitle: 'Euclid Ave · Soda & Cory · Foothill · Founders’ Rock',
    bounds: { x1: 39, y1: 0, x2: 165, y2: 24 },
    accentColor: '#5b8fb9',
  },
  central_campus: {
    id: 'central_campus',
    name: 'Central Campus & Memorial Glade',
    subtitle: 'Doe Library · Sather Tower · Evans · Dwinelle · Wheeler',
    bounds: { x1: 68, y1: 25, x2: 144, y2: 90 },
    accentColor: '#003262',
  },
  faculty_glade: {
    id: 'faculty_glade',
    name: 'Faculty Glade',
    subtitle: 'Redwood Meadow · Strawberry Creek · Faculty Club · Hertz Hall',
    bounds: { x1: 107, y1: 72, x2: 144, y2: 89 },
    accentColor: '#3f7a49',
  },
  sproul: {
    id: 'sproul',
    name: 'Sather Gate & Sproul Plaza',
    subtitle: 'Upper & Lower Sproul · Launch Booth · Ludwig’s Fountain',
    bounds: { x1: 68, y1: 89, x2: 108, y2: 103 },
    accentColor: '#FDB515',
  },
  east_hills: {
    id: 'east_hills',
    name: 'East Hillside, Athletics & Piedmont',
    subtitle: 'Memorial Stadium · Greek Theatre · Bowles · I-House · Tennis · Soccer · Big “C”',
    bounds: { x1: 145, y1: 18, x2: 199, y2: 139 },
    accentColor: '#c95e3a',
  },
  southside: {
    id: 'southside',
    name: 'Southside — Telegraph, Durant & College',
    subtitle: 'Top Dog · The Freehouse · Moe’s Books · Amoeba · Residence Halls',
    bounds: { x1: 41, y1: 104, x2: 144, y2: 139 },
    accentColor: '#b85a3a',
  },
};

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

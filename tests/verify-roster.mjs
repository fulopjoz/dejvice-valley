#!/usr/bin/env node
// verify-roster — 20-NPC roster gate for the Dejvice slice expansion.
// Pure Node (no browser globals). Confirms all contract-driven roster slots:
//   Contract↔roster agreement — roster length/ids match contract npc_slice slots,
//     homeTile/anchor/zone for every def come from the contract, never hand-edits.
//   Identity                  — pairwise distinct ids, homeTiles, no duplicates.
//   Exclusions                — no roster homeTile inside building footprints,
//     building doorTiles, landmark footprints, landmark doorTiles, the rival tile.
//   Reachability              — every homeTile is BFS-reachable from spawn via
//     createWorldMap().isTileBlocked (the game's own blocked-tile definition).
//   Locale resolution         — every t-key referenced by a def (name, major, year,
//     greeting, 3 lines, 2 chatter lines, zone label) resolves non-empty in both
//     cs and en; both locale files carry an identical key set (exact parity);
//     the zone key covers every zone used by the roster.
//   Profile sanity            — appearance values stay within the spriteGen
//     vocabulary; archetype/behavior fields are present and non-empty.
//
// Usage: node tests/verify-roster.mjs

import { DEJVICE_ROSTER, DEJVICE_ROSTER_ZONES } from '../src/entities/roster.js';
import { contract, sliceSpawn } from '../src/world/sliceData.js';
import { createWorldMap } from '../src/world/mapData.js';
import cs from '../locales/cs.js';
import en from '../locales/en.js';

const failures = [];
function check(ok, detail = '') {
  const line = `${ok ? 'PASS' : 'FAIL'}: ${detail}`;
  console.log(line);
  if (!ok) failures.push(detail);
}

// ---- vocabulary constants (spriteGen.js) ----------------------------------
const HAIR_STYLES = new Set(['wavy', 'afro', 'ponytail', 'short', 'cap', 'long', 'bob', 'bun', 'slick_back', 'braids']);
const OUTFIT_TYPES = new Set(['hoodie', 'jersey', 'sweater', 'blazer', 'jacket', 'varsity_jacket', 'patagonia_vest']);
const ACCESSORIES = new Set(['lanyard', 'headphones', 'tote', 'scarf', 'backpack', 'sunglasses', 'none']);
const PROPS = new Set(['flyer', 'clipboard', 'laptop', 'pitch_tablet', 'none']);

const EXPECTED_COUNT = 20;
const NPC_SLICE = contract.npc_slice;

// ---- 1. contract shape ------------------------------------------------------
check(!!NPC_SLICE && NPC_SLICE.slots && Array.isArray(NPC_SLICE.slots), 'contract carries an npc_slice slots array');
check(NPC_SLICE && NPC_SLICE.count === EXPECTED_COUNT, `contract npc_slice.count === ${EXPECTED_COUNT} (got ${NPC_SLICE?.count})`);
check(NPC_SLICE && NPC_SLICE.slots.length === EXPECTED_COUNT, `contract carries exactly ${EXPECTED_COUNT} slots (got ${NPC_SLICE?.slots?.length})`);

const slots = NPC_SLICE.slots;
const slotIds = slots.map((s) => s.id);
check(new Set(slotIds).size === slots.length, 'contract slot ids are pairwise distinct');

// ---- 2. roster agreement ----------------------------------------------------
check(DEJVICE_ROSTER.length === slots.length, `DEJVICE_ROSTER length === contract slot count (${slots.length}); got ${DEJVICE_ROSTER.length}`);
const defById = new Map(DEJVICE_ROSTER.map((d) => [d.id, d]));
check(new Set(DEJVICE_ROSTER.map((d) => d.id)).size === DEJVICE_ROSTER.length, 'roster ids are pairwise distinct');
check(slotIds.every((id) => defById.has(id)) && DEJVICE_ROSTER.length === slotIds.length,
  'roster slot ids match contract slot ids exactly (no extra, no missing)');

for (const def of DEJVICE_ROSTER) {
  const slot = slots.find((s) => s.id === def.id);
  check(!!slot, `${def.id}: has a contract slot`);
  if (!slot) continue;
  check(def.homeTile.x === slot.tile[0] && def.homeTile.y === slot.tile[1],
    `${def.id}: homeTile [${def.homeTile.x},${def.homeTile.y}] === contract tile [${slot.tile[0]},${slot.tile[1]}]`);
  check(def.anchor === slot.anchor, `${def.id}: anchor '${def.anchor}' === contract anchor '${slot.anchor}'`);
  check(def.zone === slot.zone, `${def.id}: zone '${def.zone}' === contract zone '${slot.zone}'`);
}

// ---- 3. identity ------------------------------------------------------------
const tileKeys = DEJVICE_ROSTER.map((d) => d.homeTile.x + ',' + d.homeTile.y);
check(new Set(tileKeys).size === DEJVICE_ROSTER.length, 'roster homeTiles are pairwise distinct');

// ---- 4. exclusions ----------------------------------------------------------
const buildingFoot = new Set();
const buildingDoors = new Set();
for (const b of contract.buildings) {
  for (let y = b.tile[1]; y < b.tile[1] + b.h; y++)
    for (let x = b.tile[0]; x < b.tile[0] + b.w; x++) buildingFoot.add(x + ',' + y);
  buildingDoors.add(b.doorTile[0] + ',' + b.doorTile[1]);
}
const landmarkFoot = new Set();
const landmarkDoors = new Set();
for (const l of contract.landmarks) {
  for (let y = l.tile[1]; y < l.tile[1] + l.h; y++)
    for (let x = l.tile[0]; x < l.tile[0] + l.w; x++) landmarkFoot.add(x + ',' + y);
  if (l.doorTile) landmarkDoors.add(l.doorTile[0] + ',' + l.doorTile[1]);
}
const rival = contract.rival?.homeTile;
const rivalKey = rival ? rival[0] + ',' + rival[1] : null;
for (const def of DEJVICE_ROSTER) {
  const k = def.homeTile.x + ',' + def.homeTile.y;
  check(!buildingFoot.has(k), `${def.id}: homeTile ${k} is not inside any building footprint`);
  check(!buildingDoors.has(k), `${def.id}: homeTile ${k} is not a building doorTile`);
  check(!landmarkFoot.has(k), `${def.id}: homeTile ${k} is not inside any landmark footprint`);
  check(!landmarkDoors.has(k), `${def.id}: homeTile ${k} is not a landmark doorTile`);
  check(rivalKey ? k !== rivalKey : true, `${def.id}: homeTile ${k} is not the rival tile`);
}

// ---- 5. BFS reachability (mapData's blocked definition) ---------------------
const world = createWorldMap();
const spawn = sliceSpawn();
check(spawn.x === contract.spawn.tile[0] && spawn.y === contract.spawn.tile[1],
  `spawn matches contract.spawn.tile [${contract.spawn.tile[0]},${contract.spawn.tile[1]}]`);
const bfsSeen = new Set([spawn.x + ',' + spawn.y]);
const queue = [[spawn.x, spawn.y]];
while (queue.length) {
  const [x, y] = queue.shift();
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = x + dx, ny = y + dy;
    const k = nx + ',' + ny;
    if (bfsSeen.has(k)) continue;
    if (world.isTileBlocked(nx, ny)) continue;
    bfsSeen.add(k);
    queue.push([nx, ny]);
  }
}
for (const def of DEJVICE_ROSTER) {
  const k = def.homeTile.x + ',' + def.homeTile.y;
  check(bfsSeen.has(k), `${def.id}: homeTile ${k} is BFS-reachable from spawn`);
  check(!world.isTileBlocked(def.homeTile.x, def.homeTile.y), `${def.id}: homeTile ${k} is not blocked (game's own isTileBlocked)`);
}

// ---- 6. profile sanity ------------------------------------------------------
for (const def of DEJVICE_ROSTER) {
  check(typeof def.archetype_cs === 'string' && def.archetype_cs.trim().length > 0, `${def.id}: archetype_cs non-empty`);
  check(typeof def.archetype_en === 'string' && def.archetype_en.trim().length > 0, `${def.id}: archetype_en non-empty`);
  check(typeof def.behavior === 'string' && def.behavior.trim().length > 0, `${def.id}: behavior non-empty`);
  const app = def.appearance ?? {};
  check(HAIR_STYLES.has(app.hairStyle), `${def.id}: appearance.hairStyle '${app.hairStyle}' in spriteGen vocabulary`);
  check(OUTFIT_TYPES.has(app.outfitType), `${def.id}: appearance.outfitType '${app.outfitType}' in spriteGen vocabulary`);
  check(ACCESSORIES.has(app.accessory), `${def.id}: appearance.accessory '${app.accessory}' in spriteGen vocabulary`);
  check(PROPS.has(app.prop), `${def.id}: appearance.prop '${app.prop}' in spriteGen vocabulary`);
  for (const [field, value] of [['skinTone', app.skinTone], ['hairColor', app.hairColor], ['topColor', app.topColor], ['bottomColor', app.bottomColor], ['shoeColor', app.shoeColor]]) {
    check(typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 0xffffff,
      `${def.id}: appearance.${field} '${value}' is a 24-bit hex value`);
  }
}

// ---- 7. premises: locale key-set parity + roster key resolution ------------
const csKeys = Object.keys(cs), enKeys = Object.keys(en);
const csSet = new Set(csKeys), enSet = new Set(enKeys);
const onlyCs = csKeys.filter((k) => !enSet.has(k));
const onlyEn = enKeys.filter((k) => !csSet.has(k));
check(onlyCs.length === 0 && onlyEn.length === 0,
  `locale key sets match (only-in-cs: ${onlyCs.join(', ') || 'none'}; only-in-en: ${onlyEn.join(', ') || 'none'})`);

for (const def of DEJVICE_ROSTER) {
  const keys = [def.name, def.major, def.year, def.greeting, ...def.dialogue, ...def.ambientChatter, `npc.zone.${def.zone}`];
  for (const key of keys) {
    for (const [lang, dict] of [['cs', cs], ['en', en]]) {
      const v = dict[key];
      check(typeof v === 'string' && v.trim().length > 0, `${def.id} (${lang}): key '${key}' resolves non-empty`);
    }
  }
  check(Array.isArray(def.dialogue) && def.dialogue.length === 3, `${def.id}: dialogue has 3 lines`);
  check(Array.isArray(def.ambientChatter) && def.ambientChatter.length === 2, `${def.id}: ambientChatter has 2 lines`);
  check(Array.isArray(def.schedule) && def.schedule.length >= 2, `${def.id}: schedule has >= 2 entries`);
}

// ---- 8. zone coverage --------------------------------------------------------
const zoneIds = new Set(contract.zones.map((z) => z.id));
for (const def of DEJVICE_ROSTER) {
  check(zoneIds.has(def.zone), `${def.id}: zone '${def.zone}' exists in contract.zones`);
}
const expectedZoneKeys = new Set(DEJVICE_ROSTER.map((d) => d.zone));
const listedZoneKeys = new Set(Object.keys(DEJVICE_ROSTER_ZONES));
for (const z of expectedZoneKeys) {
  check(listedZoneKeys.has(z), `zone '${z}' (${DEJVICE_ROSTER.filter((d) => d.zone === z).length} NPC(s)) is listed in DEJVICE_ROSTER_ZONES`);
}

// ---- verdict -----------------------------------------------------------------
console.log('');
if (failures.length) {
  console.error(`FAIL: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log(`PASS: ${DEJVICE_ROSTER.length} NPCs — contract agreement, distinct tiles, exclusion sets, BFS reachability, locale resolution`);

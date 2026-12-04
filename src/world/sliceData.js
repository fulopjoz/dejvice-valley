// Dejvická Valley — slice data from the T2 contract (never hand-edit coordinates).
// Source of truth: docs/contract/world-contract.json (frozen at T2).
// Node ESM requires the `with { type: 'json' }` attribute; Vite builds the same
// import identically (verified 2026-12-04: node 22.13 + vite build).

import contract from '../../docs/contract/world-contract.json' with { type: 'json' };

export const SLICE_IDS = ['metro_dejvicka', 'kulatak_plaza', 'ntk', 'fel', 'dejvicka_kolej'];

const buildings = new Map(contract.buildings.map(b => [b.id, b]));
const landmarks = new Map(contract.landmarks.map(l => [l.id, l]));

export function sliceBuildings() {
  return SLICE_IDS.filter(id => buildings.has(id)).map(id => buildings.get(id));
}

export function sliceLandmarks() {
  return SLICE_IDS.filter(id => landmarks.has(id)).map(id => landmarks.get(id));
}

// Contract door-side letters (N/E/S/W) → the player/sprite API's world dirs
// ('up'|'right'|'down'|'left', the convention src/entities/player.js uses).
// Every contract.spawn.dir use goes through this one function — never interpolate a
// raw contract letter into player/sprite code. Returns null for an unknown letter (honest, never a silent default).
const CONTRACT_DIR_TO_PLAYER_DIR = { N: 'up', E: 'right', S: 'down', W: 'left' };
export function playerDir(contractDir) {
  return CONTRACT_DIR_TO_PLAYER_DIR[contractDir] ?? null;
}

export function sliceSpawn() {
  // contract.spawn = { building, tile, dir } — Dejvická kolej dorm-door spawn
  return { x: contract.spawn.tile[0], y: contract.spawn.tile[1], dir: playerDir(contract.spawn.dir) };
}

export function sliceNpcSlots() {
  if (!contract.npc_slice || !contract.npc_slice.slots) return [];
  return contract.npc_slice.slots.map(s => ({ ...s }));
}

export { buildings, landmarks, contract };

// Rival slot (contract §1 — [79, 86]) — the contract's reserved rival tile,
// never hand-edited. T5 rival arc (Vojtěch Král / Shipnul.to) reads this.
export const RIVAL_TILE = contract.rival?.homeTile
  ? { x: contract.rival.homeTile[0], y: contract.rival.homeTile[1] }
  : null;

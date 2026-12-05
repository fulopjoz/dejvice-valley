# Dejvická Valley — Implementation Plan (slice → expansion waves)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** ship the first playable slice — metro Dejvická → Kulaťák plaza+booth → NTK → FEL → Dejvická kolej dorm — end-to-end playable, then the expansion waves, interiors, minigames and mobility flavor.

**Architecture:** Fork of Berkeley Valley (see ADR-0001 — `docs/adr/0001-fork-berkeley-valley-engine.md`): engine layer (renderer, camera, input, player physics, NPC system, state, procedural audio, UI shell, multiplayer) kept as-is. Only the world content layer rebuilds: `config.js` map/zones, `world/mapData.js`, building sprites, `entities/roster.js`, story/quest content, `locales/cs.js` + `locales/en.js`. Slice-first: one complete playable corridor end-to-end, then additive waves — never a rebuild blob. All built-time data comes from `docs/contract/world-contract.json` (T2), never from OSM at runtime.

**Tech Stack:** plain JavaScript ES modules, Vite (`vite.config.js`), zero runtime dependencies, `node --check` + build/`check:i18n` gates.

**Spec:** `docs/specs/2026-12-03-dejvice-valley-design.md` (§5 requirements, §7 ticket graph T3–T7, §8 acceptance criteria)

**Contract (T2):** `docs/contract/world-contract.json` (+ `CONTRACT-DEJVICE.md`) — source of truth for every coordinate, building id, doorTile, zone and spawn.

**QA hook (T0):** `window.__DEJVICE_VALLEY__` (`startGame`, `teleport(id)`, `getState`) — extended with slice-id teleport in T3.

**ADR-0001 (reused):** `docs/adr/0001-fork-berkeley-valley-engine.md` — engine vendored from Berkeley Valley; world content layer rebuilt. Not re-decided or re-litigated here; if any engine change becomes necessary it requires an ADR amendment.

**SLICE_IDS (contract):** `['metro_dejvicka', 'kulatak_plaza', 'ntk', 'fel', 'dejvicka_kolej']` — each verified present and resolvable in `docs/contract/world-contract.json` (T3.1 verification command).

---

## Global Constraints

- Fork, not rewrite: engine files (`src/engine/`, `src/art/renderer.js`, `src/ui/`, `src/audio/`, `src/multiplayer/`, `src/main.js` wiring) are **out of scope** except where this plan names a specific edit (spawn, QA hook). Engine interfaces unchanged (upstream §5).
- All built-time data comes from `docs/contract/world-contract.json` (T2-generated, 16-invariant-verified). No hand-invented coordinates.
- ids are snake_case ASCII. `SLICE_IDS` above — never invent slice ids.
- cs/en parity everywhere: `t('building.<id>')` / `t('zone.<id>')` with Czech-default; `npm run check:i18n` must exit 0.
- No randomness, no timestamps in committed files; determinism contractually guaranteed (`node scripts/check-world-contract.mjs` re-derives + byte-compares).
- Spawn: `dejvicka_kolej` doorTile (contract spawn tile `[52, 70]`, facing `E` → campus). Story mode opens Tier-1 dorm interior; free-explore spawns at the door.
- Every task ends with an explicit verification command.
- The honest-remaining-buildings note (below) is binding — never claim "18".

## Honest remaining-building note (T4 scope)

T2 freezes **23 buildings** for v1 (`docs/contract/world-contract.json` → `expansion_registry.v1_frozen`). The design's T4 goal "18 remaining" counted `kulatak_plaza` as a slice **building** — it is a **landmark**, not a building (see contract §11 and `expansion_registry`). Honest math: **23 − 4 slice buildings (`ntk`, `fel`, `metro_dejvicka`, `dejvicka_kolej`) = 19**. Wave A (T4) targets ~30–40 total buildings.

## Requirement trace

| Design requirement (spec §) | Task | Verification |
|---|---|---|
| §5.2 landmarks + 23-building registry (T3 slice = metro_dejvicka, kulatak_plaza, ntk, fel, dejvicka_kolej) | T3.1–T3.3 | Contract ids resolve (`node ...`); `npm run build` exit 0 |
| §5.2 plaza + booth on Kulaťák (launch booth) | T3.3 | Plaza + booth rendered; teleport sweep (T3.6) |
| §5.3 storyline: dorm → makerspace → HQ tiers (T3: Tier 1; T6: all 3) | T3.4, T6 | Tier interiors enter/exit; stations interactable |
| §5.3 launch booth + startup arc (Kulaťák) | T3.3 | Booth walk-around + interactions |
| §5.3 rival: Czech startup-bro arc (T5) | T5 | Rival arc implemented; named slot resolved |
| §5.4 mechanics: 6 mobility modes, minigames, audio renames | T7 | Each minigame startable; all 6 modes cycle |
| §7 T3 — first playable slice (mapData + sprites + NPCs + story strings) | T3.1–T3.7 | QA hook slice sweep + `npm run build` + `check:i18n` green |
| §7 T4 — remaining campus + roster toward ~20 NPCs | T4 | Wave-A sweep (`verify_wavea`) + `check:i18n` green |
| §7 T5 — edges + flavor + food spots + rival arc + finale | T5 | Wave-B sweep + rival arc evidence |
| §7 T6 — interiors 3 tiers | T6 | Enter/exit each tier; stations interactable |
| §7 T7 — minigames + 6 mobility modes + audio renames | T7 | Each minigame startable; all 6 modes cycle |
| §8 acceptance 1 (build), 6 (language toggle + check:i18n), 3 (QA hook) | T3.7 | `npm run build` + `npm run check:i18n` exit 0 |

---

## T3 — first playable slice (binding)

### T3.1 — Slice data module (contract-driven)

**Files:**
- Create: `src/world/sliceData.js`
- Source: `docs/contract/world-contract.json` (T2 contract — never hand-edit coordinates)

**Interfaces:**
- Produces: `SLICE_IDS` (the 5 ids above), `playerDir()` (the ONE contract→player dir adapter), `sliceBuildings()`, `sliceLandmarks()`, `sliceSpawn()` (returns `{x, y, dir}` — `dir` is a player-space dir via `playerDir()`, never a raw contract letter), `sliceNpcSlots()` (the 10 `npc_slice_*` slots from the contract).
- Consumes: the contract JSON only. No engine imports.

- [ ] **Step 1: Adopt the frozen dimensions in `src/config.js`**

The T2 contract froze the Dejvická Valley canvas at **160×112** (`docs/contract/world-contract.json` → `map`). Upstream Berkeley Valley shipped a 200×140 canvas — change `src/config.js`: `MAP_W = 160`, `MAP_H = 112` (keep `TILE_SIZE = 16`; `WORLD_W`/`WORLD_H` derive from `MAP_W`/`MAP_H`). This is an explicit step, not a side effect of T3.3.

```bash
node -e "import('./src/config.js').then(c => { if (c.MAP_W !== 160 || c.MAP_H !== 112) { console.error('MAP_W=' + c.MAP_W + ' MAP_H=' + c.MAP_H + ' — expected MAP_W=160, MAP_H=112'); process.exit(1); } })"
```

Expected: exit 0, no error output; exits 1 with the mismatch printed otherwise. (The literal spec form — `console.assert(...)` — warns but exits 0, so a wrong canvas would pass silently; the exit-1 form above is the honest check.)

- [ ] **Step 2: Verify the slice ids resolve in the contract**

```bash
node --input-type=module -e "
import('node:fs').then(({readFileSync}) => {
  const c = JSON.parse(readFileSync('docs/contract/world-contract.json', 'utf8'));
  const buildings = new Map(c.buildings.map(b => [b.id, b]));
  const landmarks = new Map(c.landmarks.map(l => [l.id, l]));
  const ids = ['metro_dejvicka', 'kulatak_plaza', 'ntk', 'fel', 'dejvicka_kolej'];
  let ok = true;
  for (const id of ids) {
    const b = buildings.get(id), l = landmarks.get(id);
    if (!b && !l) { console.error('UNRESOLVED: ' + id); ok = false; continue; }
    const r = b || l;
    console.log(id, '->', b ? 'building' : 'landmark', '[' + r.tile.join(',') + ']');
  }
  if (!ok) process.exit(1);
});
```

Expected output: one line per id, e.g. `ntk -> building [56,57]` — exit 0.

- [ ] **Step 3: Implement `src/world/sliceData.js`**

The game imports the contract JSON directly (Vite handles JSON imports natively) — never hand-edit coordinates. Create `src/world/sliceData.js` with exactly this:

```javascript
// src/world/sliceData.js — slice content from the T2 contract (never hand-edit coordinates)
import contract from '../../docs/contract/world-contract.json';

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

export { buildings, landmarks };
```

- [ ] **Step 4: Verify** — parse succeeds + slice ids resolve:

```bash
node --check src/world/sliceData.js && node --input-type=module -e "import('./src/world/sliceData.js').then(m => { const b = m.sliceBuildings(); const l = m.sliceLandmarks(); if (b.length !== 4 || l.length !== 1) { console.error('slice mismatch', b.length, l.length); process.exit(1); } console.log('buildings:', b.map(x => x.id).join(', '), '| landmarks:', l.map(x => x.id).join(', ')); });"
```

Expected: `buildings: metro_dejvicka, ntk, fel, dejvicka_kolej | landmarks: kulatak_plaza`

- [ ] **Step 5: Commit**

```bash
git add src/world/sliceData.js
git commit -m "T3: slice data module (contract-driven)"
```

### T3.2 — Spawn at Dejvická kolej door

**Files:**
- Modify: `src/main.js` (spawn wiring — the `spawnTile`/start position alongside the existing `window.__DEJVICE_VALLEY__` bootstrap)
- Modify: `src/world/mapData.js` (seed slice corridors from contract)

- [ ] **Step 1: Set the spawn** — in `src/main.js`, after world-map creation, read `sliceSpawn()` and seed the player at `{x, y, dir}` from `src/world/sliceData.js` instead of the hardcoded free-explore position. `dir` arrives player-space via `playerDir()` — do NOT pass `contract.spawn.dir` directly anywhere. Story mode keeps the Tier-1 dorm interior open.
- [ ] **Step 2: Verify**

```bash
npm run build && npm run check:i18n
```

Expected: both exit 0. (Manual boot: `npm run dev` on `http://localhost:5220`, spawn lands on the Dejvická kolej door.)

- [ ] **Step 3: Commit**

```bash
git add src/main.js src/world/mapData.js src/world/sliceData.js
git commit -m "T3: spawn at Dejvická kolej door"
```

### T3.3 — Slice buildings + corridors + plaza/booth

**Files:**
- Modify: `src/world/mapData.js` (slice buildings `metro_dejvicka`, `ntk`, `fel`, `dejvicka_kolej`; landmarks `kulatak_plaza` + `kulatak_booth`)
- Modify: `src/config.js` (map sizing / zone band for the campus spine — adopt the frozen 160×112 canvas; no coordinate edits)
- Modify: `src/art/` (building sprites for the 4 buildings — reuse existing procedural sprite conventions)
- Modify: `locales/cs.js` + `locales/en.js` (slice ids + plaza/booth names)

- [ ] **Step 1: Render the slice from the contract — `raster_policy` VERBATIM.** Implement the contract's canonical `raster_policy` (`docs/contract/world-contract.json` → `raster_policy`; machine-readable), NOT a hand-rolled raster or a divergent re-draw: `road_width` **2** (centerline + one adjacent row/col), `tram_path_width` **1** (centerline only), `footprint_subtraction` of **buildings + solid landmarks** (the walkable set = the expanded raster MINUS those footprints — roads legitimately narrow to 1 tile beside buildings), `plaza` **walkable**, `booth` **solid**. The spawn tile is added to the walkable set regardless of footprint overlap (canonical §5 — documented in the contract JSON). Map `solid: false` (plaza) / `solid: true` (booth) from the same policy. A divergent hand-rolled raster is forbidden.
- [ ] **Step 1b: Raster the slice from the contract** — import the contract, rasterize the 4 buildings + plaza + booth footprints into the world layer, and the corridors `evropska` / `technicka` / `thakurova` from `contract.corridors` (kind `road`/`tram`) tile-by-tile per the policy above. Landmarks: plaza as ground/decor (`solid: false`); booth as stall (`solid: true`).
- [ ] **Step 2: Verify** — the slice ids resolve and the build is green (see T3.1 command); `npm run build` exit 0; `npm run check:i18n` exit 0.
- [ ] **Step 3: Commit**

```bash
git add src/world/mapData.js src/config.js src/art/ locales/cs.js locales/en.js
git commit -m "T3: slice buildings + corridors + plaza/booth"
```

### T3.4 — Tier-1 dorm interior

**Files:**
- Modify: `src/world/studioInterior.js` (tier 1 from `contract.interiors.tiers[0]` — `visible_stations` = cumulative tier-1 set; `station.solid` from contract; `spawnTile`/`exitTile` verbatim; the `contractStationToStudio()` adapter)
- Create: `tests/verify-station-adapter.mjs` (T3-owned adapter test)

- [ ] **Step 1: Adapter step — convert contract station records to the upstream shape.** The inherited `src/world/studioInterior.js` (upstream §6.2, lines 59-~200) requires stations as `{id, kind, tx, ty, w, h, doorTile:{x,y}, solid, unlocked, slotIndex?, stationKind?}`. The contract JSON emits `{id, kind, tx, ty, w, h, doorX, doorY, unlockTier, slotIndex, stationKind, solid}` — `doorX`/`doorY` must become `doorTile:{x: doorX, y: doorY}` and `unlockTier` must become `unlocked` (`unlocked: tier >= unlockTier` under the cumulative visibility rule). Write ONE named adapter — `contractStationToStudio(record, tier)` in `src/world/studioInterior.js` (or `src/world/studioAdapter.js`) — that maps every record and fails loudly (undefined `doorTile`/`tx`/`ty`/`id` → throw, never silently coerced). Bench doors follow the upstream convention `{x: tx, y: ty + 1}` (`studioInterior.js` bench map: `doorTile: { x: b.tx, y: b.ty + 1 }`) — the contract's `doorX`/`doorY` are emitted exactly that way (e.g. bench_0 `[6,7]`).
- [ ] **Step 1b: Test the adapter.** `tests/verify-station-adapter.mjs` (T3-owned): imports the contract JSON + the adapter, asserts all 15 contract stations convert without undefined door access (`doorTile` defined, `tx/ty/w/h` numeric, `id`/`kind` non-empty) and every `doorTile` is walkable per the studio grid (22×16; spawnTile/exitTile/`studio_exit`/`station_milestone_board` walkable; no other station's `doorTile` on another station's footprint). Expected: exit 0.

```bash
node tests/verify-station-adapter.mjs
```

- [ ] **Step 2: Wire Tier-1 interior** — render `contract.interiors.stations` (15 ids, `solid` flag, coordinates) with only `visible_stations` of tier 1 (9 stations) actually present. Keep the unchanged upstream API shape (`createStudioInterior(tier=1)`).
- [ ] **Step 3: Verify** — `npm run build` exit 0; interior renders (manual: enter Dejvická kolej → Tier-1 dorm desk; NPCs present).
- [ ] **Step 4: Commit**

```bash
git add src/world/studioInterior.js tests/verify-station-adapter.mjs
git commit -m "T3: tier-1 dorm interior (cumulative stations)"
```

### T3.5 — Slice NPC roster (bilingual)

**Files:**
- Modify: `src/entities/roster.js` (10 `npc_slice_*` ids from `sliceNpcSlots()`, `name_cs`/`name_en`, `homeTile` from the contract, `zone`)
- Modify: `locales/cs.js` + `locales/en.js` (NPC names + dialogue lines, cs/en parity)

- [ ] **Step 1: Implement the roster** — one NPC per contract slot: id placeholder (per contract semantics), homeTile from `npc_slice[]`, dialogue lines keyed `npc.<id>.*` with Czech-default.
- [ ] **Step 2: Verify** — `npm run check:i18n` exit 0; `npm run build` exit 0.
- [ ] **Step 3: Commit**

```bash
git add src/entities/roster.js locales/cs.js locales/en.js
git commit -m "T3: slice NPC roster (bilingual)"
```

### T3.6 — QA hook teleport sweep over slice ids

**Files:**
- Modify: `src/main.js` (`teleport(id)`: resolve ids through the contract-backed location map — buildings + landmarks + interiors)
- Create: `scripts/verify-slice-teleport.mjs` (T3-owned, pure Node — no browser globals; the teleport sweep's runnable form)

- [ ] **Step 1: Extend the hook** — `teleport(locationId)` must resolve `SLICE_IDS` (and every building id) through `getLocationById`; unresolvable ids return false (never crash).
- [ ] **Step 2: Run the slice teleport sweep** — write `scripts/verify-slice-teleport.mjs` (T3-owned, pure Node, no browser globals): import `createWorldMap()` from `src/world/mapData.js` + `SLICE_IDS` from `src/world/sliceData.js`; for each slice id: (a) assert `getLocationById(id)` resolves (unresolvable → exit 1, never crash); (b) take the resolved location's `doorTile` (the tile the player actually lands on — for `kulatak_plaza`, its footprint center is not a tile: use its nearest walkable tile); (c) assert `isTileBlocked(doorX, doorY) === false`; (d) print one line per id: `<id> -> resolved, doorTile [x,y], unblocked`. Exit 1 on any failure.

```bash
node scripts/verify-slice-teleport.mjs
```

Expected: one line per slice id, exit 0. This is the runnable form of the sweep — wire it into the T3.7 regression gates (`npm run build && npm run check:i18n && node scripts/verify-slice-teleport.mjs`).
- [ ] **Step 3: Commit**

```bash
git add src/main.js scripts/verify-slice-teleport.mjs
git commit -m "T3: QA hook teleport over slice ids"
```

`verify-slice-teleport.mjs` is a **durable gate**, not a scratch script — it is part of the repo and is wired into the T3.7 gates; do NOT delete or re-implement it in T3.7/T4.

### T3.7 — Regression gates (build + i18n)

- [ ] **Step 1: Verify** — the combined gate is EXACTLY `npm run build && npm run check:i18n && node scripts/verify-slice-teleport.mjs` (all three exit 0). day+night screenshots are a T8 concern (the ported `verify_*` suites) — this task does NOT ship screenshots alone.
- [ ] **Step 2: Commit**

```bash
git commit --allow-empty -m "T3: regression gates green"
```

**Acceptance (T3, design §8):** QA-hook teleport sweep over slice ids; day+night screenshots (T8); NPCs talkable; `check:i18n` green.

---

## T4 — Expansion wave A (remaining campus)

**Goal:** remaining 19 buildings (T2 frozen registry: 23 − 4 slice = **19** — see the honest-remaining-buildings note above) + roster toward ~20 NPCs.

**Files:**
- Modify: `src/world/mapData.js` (remaining buildings + corridors from contract)
- Modify: `src/art/` (building sprites, reuse procedural conventions)
- Modify: `src/entities/roster.js` (~20 NPCs: remaining roster ids)
- Modify: `locales/cs.js` + `locales/en.js` (ids + dialogue)

- [ ] **Step 1 — Select wave-A buildings.** Select **7–17 additional buildings** from `docs/research/osm/tile-coords.json`'s 208 named OSM buildings (campus zones first — `rektorat`, `technicka`, `thakurova`, `vitezne_namesti`, `podbaba`). Each addition carries a **FULL landmark record** — the explicit enrichment step: for each selected building, create `docs/contract/wave-a.json` (the ONE mechanism; the generator reads every `docs/contract/wave-*.json` manifest) with `{id, name_cs, name_en, category (kind), art_notes, sources citing the OSM way id + name, osm_way_id, osm_name, anchor/source_tile from `docs/research/osm/tile-coords.json`'s 208-building data, footprint_tiles (or w/h), zone, doorSidePref}` — the record IS the metadata creation (T4 does NOT invent names/coordinates; the enrichment is curated from the real OSM data). Re-run the generator + checker; a missing/invalid record fails loudly with the constraint named. **IDs are selected AT T4 time against the real 208-building list — selecting them now, unseen, would violate the no-untraceable-facts rule.** Post-wave count asserted **≥30 and ≤40** (23 v1 + 7–17 = 30–40).
- [ ] **Step 1b:** Render remaining buildings/corridors from contract (ids from `expansion_registry` — wave_a; buildings not yet in the frozen 23 via the honest-remaining-buildings note).
- [ ] **Step 2:** Extend roster (names + dialogue for the roster expansion toward ~20; the 10 slice slots are already named in T3.5).
- [ ] **Step 3: Verify** — post-wave building count asserted **≥30 and ≤40** (`expansion_registry` v1 = 23 frozen + selected wave-A ids); `npm run build && npm run check:i18n` exit 0; wave-A teleport sweep (all wave-A ids).
- [ ] **Step 4: Commit** — `git add src/world/mapData.js src/art/ src/entities/roster.js locales/cs.js locales/en.js scripts/gen-world-contract.mjs scripts/check-world-contract.mjs docs/contract/` (contract + wave manifest — the world is reproducible from the committed tree) → `git commit -m "T4: expansion wave A"`

## T5 — Expansion wave B (edges & flavor)

**Goal:** Letná, Divoká Šárka, Stromovka edge, food spots, rival arc, finale.

**Files:**
- Modify: `src/world/mapData.js` (edge/flavor buildings; off-map destinations — parks stay decor)
- Modify: `src/gameplay/` (rival arc — Czech startup-bro foil; named in T5 via GLM-curated content; meeting the rival at the launch booth)
- Modify: `locales/cs.js` + `locales/en.js`

- [ ] **Step 1 — Select wave-B buildings.** Select wave-B **edges/food spots/rival-arc/finale** buildings from the same `docs/research/osm/tile-coords.json` 208-building list (campus zones no longer required — edges/food spots/finale venues). Each addition carries **provenance** (OSM way id + name) recorded through the generator's wave manifest. **IDs are selected AT T5 time against the real 208-building list — selecting them now, unseen, would violate the no-untraceable-facts rule.** Post-wave total asserted toward the design's **30–40** buildings (23 v1 + 7–17 wave-A + 0–5 wave-B; own count assertion).
- [ ] **Step 1b:** Render wave-B content from contract.
- [ ] **Step 2:** Implement the rival arc + finale (demo day at CIIRC halls — see contract §7.1).
- [ ] **Step 3: Verify** — post-wave total asserted toward **30–40** total buildings (its own count assertion; not just ≥30); `npm run build && npm run check:i18n` exit 0; wave-B sweep + rival-arc evidence.
- [ ] **Step 4: Commit**

## T6 — Studio interiors: 3 tiers

**Goal:** dorm (Tier 1) → makerspace (Tier 2, Polytechnická dílna NTK) → startup HQ (Tier 3, Vector Space NTK ground floor).

**Files:**
- Modify: `src/world/studioInterior.js` (tiers 2/3; cumulative `visible_stations`; `solid` per station; `spawnTile`/`exitTile`)
- Modify: `locales/cs.js` + `locales/en.js`

- [ ] **Step 1:** Implement remaining tiers from contract (`visible_stations` = cumulative, `new_stations` per tier).
- [ ] **Step 2: Verify** — `npm run build && npm run check:i18n` exit 0; enter/exit each tier; stations interactable.
- [ ] **Step 3: Commit**

## T7 — Minigames + mobility flavor + audio renames

**Goal:** minigames + 6 mobility modes + audio renames (tram bell + NTK ambience; fog weather is more Prague than Berkeley).

**Files:**
- Modify: `src/minigames/` (tennis/soccer at ÚTVS Kotlářka + Pod Juliskou; "Zápočtový týden" at NTK; Big Game → inter-faculty theme; CTF kept as-is)
- Modify: `src/` mobility/mode code (6 modes unchanged, re-flavored)
- Modify: `src/audio/` (audio cues renamed — tram bell + NTK ambience, fog weather)
- Modify: `locales/cs.js` + `locales/en.js`

- [ ] **Step 1:** Wire the 6 modes + minigames from the contract's mobility/skills map.
- [ ] **Step 2:** Rename audio cues (tram bell + NTK ambience).
- [ ] **Step 3: Verify** — `npm run build && npm run check:i18n` exit 0; each minigame startable; all 6 modes cycle.
- [ ] **Step 4: Commit**

---

## Global rollout gates (apply to every task)

- `node scripts/check-world-contract.mjs` exit 0 (17 invariants — count gate invariant-17 added in 376c008 during T4) — no contract change may break it.
- `npm run build` exit 0.
- `npm run check:i18n` exit 0.
- No TypeScript: this fork is JavaScript ES modules (ADR-0001, not re-litigated here).

## Decision log

- **ADR-0001 reused** (fork of Berkeley Valley; engine untouched). No new ADR unless engine changes become necessary.
- **Contract as single source of truth**: every coordinate, id, footprint, zone and spawn comes from `docs/contract/world-contract.json`; the JSON is never hand-edited — regenerate with `node scripts/gen-world-contract.mjs`.
- **Honest 19-remaining** (not 18): `kulatak_plaza` is a landmark, not a building (see note above).

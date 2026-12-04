# T3/T4–T7 — Dejvická Valley implementation plan

> Source spec: `.superpowers/sdd/2026-12-03-dejvice-valley-design/task-2-brief.md` + T0 design spec (`docs/research/dejvice-valley-design.md`).
> T2 (this plan's parent ticket) delivered: `docs/contract/world-contract.json` (23 buildings + zones + landmarks + corridors + interior), `scripts/gen-world-contract.mjs`, `scripts/check-world-contract.mjs`, `docs/contract/CONTRACT-DEJVICE.md`.

**Goal:** the slice — `metro_dejvicka`, `vitezne_namesti` (plaza + booth), `ntk`, `fel`, `dejvicka_kolej` + corridors `evropska`, `technicka`, `thakurova` + interior tier 1 + ~8–10 bilingual NPCs + QA-hook teleport sweep over the slice ids + day+night screenshots + check:i18n + spawn at Dejvická kolej. T4–T7 outline-level.

**Global Constraints**
- Stack: plain TypeScript + 1.5-D pixel renderer + Vite + npm, same conventions as Berkeley Valley.
- All built-time data from `docs/contract/world-contract.json`; ids are snake_case ASCII; cs/en parity everywhere (`t('building.<id>')` / `t('zone.<id>')`).
- No randomness, no timestamps in committed files; determinism contractually guaranteed.
- QA hook stays `window.__DEJVICE_VALLEY__`; extend with `teleport(id)` for the slice.
- Build + `npm run check:i18n` must pass (regression gates).

**Acceptance:** QA-hook teleport sweep over slice ids; day+night screenshots; check:i18n green with slice modules in scan scope; spawn at Dejvická kolej.

---

## T3 — first slice (binding)

### T3.1 Scaffold slice modules
- **Files:** `src/data/world.ts` (builds `WorldData` from contract JSON), `src/data/slice.ts` (slice id list + NPC roster).
- **Interfaces:** `loadWorld()` returns the parsed contract; `SLICE_IDS = ['metro_dejvicka', 'vitezne_namesti', 'ntk', 'fel', 'dejvicka_kolej']`.
- **Steps:** read `docs/contract/world-contract.json` → `JSON.parse` → re-export typed. Verify: `import` yields object with `map.w===160`.
- **Commit:** `T3: scaffold slice modules`.

### T3.2 Map + spawn
- **Files:** `src/world/mapData.ts` (slice-only corridors/landmarks/interior), `src/app.ts` (spawns at `[55, 70]` dir `E` — actual door side of `dejvicka_kolej`; story mode opens the Tier-1 dorm interior, free-explore spawns at the door).
- **Interfaces:** reuse Berkeley `TILE_SIZE`/`MAP_W`/`MAP_H` conventions.
- **Verify:** `npm run build` green; game boots on the dorm door.
- **Commit:** `T3: map + spawn at Dejvická kolej`.

### T3.3 Slice buildings + corridors
- **Files:** `src/world/buildings.ts` (`metro_dejvicka`, `ntk`, `fel`, `dejvicka_kolej`, slice plaza/booth), `src/world/corridors.ts` (`evropska`, `technicka`, `thakurova`).
- **Interfaces:** one `BuildingData` per id; plaza `kulatak_plaza`/`kulatak_booth` as props-level landmarks; corridors render tile-by-tile from contract points.
- **Verify:** screenshots show plaza + campus spine.
- **Commit:** `T3: slice buildings + corridors`.

### T3.4 Tier-1 interior
- **Files:** `src/interiors/studioTier1.ts` (uses contract's interior `stations` + `tier_1` `visible_stations`).
- **Story beat 1:** wake up in the dorm room (dorm door → Tier-1 interior).
- **Verify:** enter `dejvicka_kolej` → Studio tier 1 visible, NPCs present.
- **Commit:** `T3: tier-1 interior`.

### T3.5 NPCs (bilingual)
- **Files:** `src/characters/dialogue.ts` (~8–10 bilingual NPCs for slice ids; cs/en parity), `src/characters/roster.ts`.
- **Verify:** check:i18n green; both languages load.
- **Commit:** `T3: bilingual NPCs`.

### T3.6 QA hook + teleport sweep
- **Files:** `src/qaHook.ts` (`teleport(id)` using slice ids, `__DEJVICE_VALLEY__`-hook contract).
- **Verify:** QA teleport sweep over slice ids — each teleport lands on the plaza/campus spine and is visible in a screenshot.
- **Commit:** `T3: QA hook + teleport sweep`.

### T3.7 Day+night screenshots + regression gates
- **Verify:** `npm run build` (exit 0), `npm run check:i18n` (exit 0), day+night screenshots saved.
- **Commit:** `T3: day+night screenshots`.

---

## T4 — remaining buildings + interior tier 2/3 + NPCs
- Goal: remaining 19 buildings, interior tiers 2/3, NPCs for full registry.
- Files: `src/world/buildings.ts` (rest), `src/interiors/studioTier23.ts`, `src/characters/`.
- Verify: full sweep, day+night, check:i18n green.

## T5 — full world + interactions
- Goal: all 23 buildings, full interior flow, NPC dialogue tree, interaction hints on hover.
- Verify: full teleport sweep, save/load, day+night.

## T6 — art polish + audio
- Goal: art direction pass, audio, tile-layers (grass/path/water/decor), weather.
- Verify: build + i18n + screenshots.

## T7 — QA + release prep
- Goal: full acceptance sweep, check:i18n green, day+night, final report against issue #1 acceptance criteria.
- Verify: QA-hook sweep, determinism check (`git diff --quiet` on contract + a build artifact).

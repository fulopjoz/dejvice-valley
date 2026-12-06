# Graphics parity gap — Dejvická Valley vs Berkeley Valley `@71c9752`

Research artifact, 2026-12-05. **Read-only research**: nothing in `src/` was modified to produce this
report. Every number below is either (a) read out of the two source trees with a `file:line`
reference, or (b) measured from a running instance of both games (see §1 and §7).

Goal under assessment: *"the game should look identical, with graphics as the original game
(Berkeley Valley)"*.

---

## 0. Bottom line

The **engine** is at parity — renderer, palette, camera, tileset, character sprites, weather and
time-of-day grading are byte-identical or near-identical forks. What did **not** survive the fork is
the **world content layer**: the art that the engine renders. Concretely:

| | Berkeley Valley (upstream) | Dejvická Valley (ours) |
|---|---|---|
| map | 200×140 = 28 000 tiles | 160×112 = 17 920 tiles (−36 %) |
| buildings | **73**, every one with bespoke art | **40**, of which **17** bespoke + **23** on one shared template |
| bespoke building-art lines | 12 547 (mean **172**/building, max 357) | 655 (mean **41**/building, max 56) |
| world props | **1 418** across 16 types | **4** (four lampposts, one type) |
| trees | 599 | **0** |
| flower props | 592 | **0** |
| ground decor tiles | 1 860 (6 kinds) | **0** |
| water tiles / animated creek | 341 tiles, 232 creek points | **0 / 0** |
| elevated (hill) tiles | 4 625 (16.5 % of map) | **0** |
| landmarks | 11, 9 with bespoke sprites | 8, 4 distinct sprites, 2 render nothing |
| night light sources | **173** | **4** |
| NPCs | 51 | 21 |
| ambient wildlife | 15 ground + 2 sky | 1 ground + 0 sky |
| steam/smoke emitters | 12 | 0 |

Measured consequence in a single frame (wide shot, same viewport, same zoom):

| frame metric | upstream | ours |
|---|---|---|
| distinct 6-bit colours | **991** | **317** |
| share of frame in its single most common colour | 11.5 % | **31.4 %** |
| share of frame in its 5 most common colours | 35.2 % | **66.5 %** |

Two thirds of our frame is five flat tones. That is the numerical form of "it doesn't look like the
original".

**The single most useful fact in this report:** most of the missing art *still exists in our tree as
dead code*. The 11 tree sprites, the animated poppies, the lamppost/bench/blanket/table props, and
the complete squirrel/turkey/falcon/Oski sprite bank are all still there and still exported —
they are simply never placed or never instantiated (§G2, §G6). That converts several "large" gaps
into "mechanical" ones.

---

## 1. How this was measured, and what was run

Both games were **built and run** and screenshotted in the same headless Chromium
(`/usr/bin/google-chrome`, 1280×800, DPR 1), driven through each game's own `window.__*_VALLEY__`
QA hook:

```bash
# ours (dev server on 4311)
cd /home/dodo/projects/dejvice-valley && node node_modules/vite/bin/vite.js --port 4311 --strictPort

# upstream, from a scratch copy so /tmp/berkeley-valley stays pristine
cp -r /tmp/berkeley-valley /tmp/bv-run
ln -s /home/dodo/projects/dejvice-valley/node_modules /tmp/bv-run/node_modules
cd /tmp/bv-run && node /home/dodo/projects/dejvice-valley/node_modules/vite/bin/vite.js \
  --config vite.config.local.js   # port 4312, cacheDir=/tmp/bv-run/.vitecache
```

Scenes were identical in both runs: title → `startGame('free',…,{showIntro:false})` → teleport →
`setTime()` / `setWeather()` / `setZoom()` / `togglePhotoMode(true)`. **Zero console errors in both**
(`[dv] console errors: 0 []`, `[bv] console errors: 0 []`).

Screenshots: **`docs/research/graphics-parity/`** (`dv-*` = ours, `bv-*` = upstream), 22 PNGs; the 10 most
load-bearing (plaza day/night, wide day, fallback buildings, studio tier 1) are also committed beside
this report in `./graphics-parity/` so the evidence survives a `/tmp` wipe. The full set:
`01-title`, `02-plaza-day`, `03-plaza-night`, `04-wide-day`, `05-closeup-day`, `06-fog`,
`07-golden`, `08-drizzle`, `09-street-downtown`, `10-food-street`, `11-studio-t1`, `12-studio-t3`,
plus `dv-fb-{fs,fit,ciirc,informacni_centrum_cvut,sinkuleho_kolej}.png` documenting the fallback
template. Harnesses: **`docs/research/graphics-parity/harness/`** (`shots.mjs`, `shots2.mjs`, `shots3.mjs`, `measure.mjs`, `measure2.mjs`);
the reusable core is reproduced in §7 so it can be re-run after any restoration work.

Data-level counts (props, water, elevation, light sources, sprite hashes) were obtained by importing
the games' own modules in-page and reading `createWorldMap()` / `createBuildingSprites()` /
`createPropsAndFloraBank()` — i.e. the numbers are what the game actually renders, not a grep.

---

## 2. What is *already* at parity — do not rebuild these

| layer | state | provenance |
|---|---|---|
| Master renderer (12 passes, Y-sort, lightmap, weather, clouds, fireflies, leaves, confetti, `[E]` prompt, fade curtain) | **identical pass-for-pass**; the only diffs are re-themed anchors and comments | `diff -u berkeley-valley/src/art/renderer.js dejvice-valley/src/art/renderer.js` → 49 changed lines, all anchor/name/booth-id |
| Palette (`PAL`, primitives, pixel-ellipse dithering) | **byte-identical** | `src/art/palette.js` diff = 0 lines |
| Camera (pixel-snapped, zoom easing) | **byte-identical** | `src/engine/camera.js` diff = 0 lines |
| Tileset (auto-tiling, blend edges, water/ripple, shore, glade oval, decor) | identical except one deleted hunk (G16) | `src/art/tileset.js` diff = **1 hunk** |
| Character sprite generator (walk/idle/carry, 4 presets, bike/glider/web-swing composites, portraits) | identical apart from re-labelled presets and removed Berkeley-only held props | `src/entities/spriteGen.js` 84 changed lines |
| Wildlife sprite bank (squirrel ×2 frames + alert, turkey ×3, falcon ×2, Oski sheets) | **still present and exported** | `src/entities/spriteGen.js:2502-2518`, `:2329` |
| Studio interior (3 tiers, trophies, Edison lights, live windows, floor sunbeams) | at parity, re-themed; ours adds 2 partner badges | `src/art/studioRenderer.js`, 176 changed lines |
| Weather overlays (fog ribbons, drizzle + splash rings, golden hour) | identical | renderer passes 9–10 |
| Clock/weather logic (time-of-day grading thresholds, weather cycle) | identical | `src/gameplay/state.js`: the only weather/clock-adjacent diff lines are the mobility description string |
| Title screen (live canvas behind wooden banner) | at parity | `bv-01-title.png` vs `dv-01-title.png` |

So: no render pass was dropped, no effect was deleted from the engine. Everything below is content.

---

## 2.5 Upstream's own description of its look (what "identical" is being measured against)

Quoted from `/tmp/berkeley-valley/README.md` (line refs are that file's):

| # | claim | verifiable against |
|---|---|---|
| 1 | *"A cozy, Stardew Valley-inspired **16-bit pixel-art** browser game … complete with **73 photo-accurate pixel landmarks, 51 characters**…"* (`:5`) | 73 buildings, 51 roster entries (§G1, §G7) — both true upstream |
| 2 | *"Expanded `200×140` Condensed Berkeley World (**73 Photo-Accurate Buildings + 11 Campus Lore Landmarks**)"* | measured 73 buildings / 11 landmarks; ours 40 / 8 |
| 3 | *"tileset.js — **Auto-tiled terrain, Memorial Glade & animated creek**"* (`:90`) | 341 water tiles + 232 creek points; ours 0 (§G3) |
| 4 | *"renderer.js — Y-sorted world renderer, **dynamic night lightmap & FX**"* (`:94`) | 173 night light sources; ours 4 (§G4) |
| 5 | *"camera.js — **Pixel-snapped smooth camera** & zoom"* (`:83`) | `camera.js` byte-identical in our fork — **at parity** |
| 6 | *"palette.js — **Pixel-art color ramps & drawing primitives**"* | `palette.js` byte-identical — **at parity** |
| 7 | *"buildings/ — Modular **photo-accurate** pixel buildings (helpers, campusCore, campusOuter, downtownShops, southsideAndDorms)"* (`:92`) | four packs, 73 bespoke bakes; ours two packs, 17 (§G1) |
| 8 | *"walkable 3-tier Studio HQ … Tier 3 … **panoramic SF Bay & Golden Gate skyline**"* (`:18`) | interior renderer at parity, re-themed (§2) — **at parity** |
| 9 | *"Pogo Stick (hops over bushes, benches **& Strawberry Creek**)"* | needs G2 + G3 to be true again |

Upstream's art promise is therefore **two-part**: the *engine* terms (16-bit pixel art, pixel-snapped
camera, auto-tiling, night lightmap) — which our fork **keeps** — and the *content* terms
(73 photo-accurate buildings, 51 characters, an animated creek, 11 lore landmarks), which is exactly
where the fork lost the look. Our own `README.md:17` states *"40 buildings, 8 landmarks"*, which is
count-true (40 ids / 8 landmark ids) but silently counts 23 template boxes as buildings.

---

## 3. Gap list

Severity = impact on "looks identical", judging what a player sees in ordinary play:
**S1** obvious in the first minute · **S2** obvious side-by-side · **S3** only on close inspection.
Cost: **trivial** ≤ ~1 h · **mechanical** existing art/code or a data/placement job ·
**large** new bespoke art or a contract/map change.

---

### G1 — 23 of 40 buildings are one shared, windowless template · **S1** · cost **large**

**Upstream.** Four art packs, every id hand-drawn:
`src/art/buildings.js:23-26` imports `campusCore.js` (8), `campusOuter.js` (23), `downtownShops.js` (16),
`southsideAndDorms.js` (26) → `BUILDING_BUILDERS` at `:41-45` maps **73 ids → 73 distinct functions**.
Measured: 73 distinct baked base canvases, 0 groups sharing a sprite.

**Ours.** `src/art/buildings.js:42-45` maps only `dejviceSlice.js` (4 ids) + `dejviceWaveA.js`
(13 ids, two of which share `bakeMenza`) = **17 ids / 16 functions**. Dispatch at `:55`:
```js
const fn = BUILDING_BUILDERS[b.id] || bakeFallbackBuilding;
```
`bakeFallbackBuilding` (`:29-41`) is **14 lines**: tiled terracotta roof, granite wall, a signboard,
one door — **no `drawWindow` call at all**. It is parameterised only by the footprint box
(`makeBuildingCanvases(b, 24, 8, 6)`, `fw = b.w*16`), so it renders as the same building stretched to
different sizes.

Buildings on the template (**23/40**): `bistro_muvs`, `bubeneska_kolej`, `cafe_prostoru`, `ciirc`,
`fit`, `fs`, `fsv`, `informacni_centrum_cvut`, `kotlarka`, `letenska_vodarenska_vez`,
`letensky_zamecek`, `masarykova_kolej`, `masarykuv_ustav_vyssich_studii`, `mistodrzitelsky_letohradek`,
`ppf_gate`, `sinkuleho_kolej`, `skautska_klubovna`, `slechtovka`, `urad_prumysloveho_vlastnictvi`,
`ustav_leteckeho_zdravotnictvi_praha`, `utvs_pod_juliskou`, `vn_laborator`, `vozovna_stromovka`.
Note that this set includes **the main faculties a player will walk to first — FIT, FS, FSV, CIIRC**.

**Evidence.** `/tmp/gfx-parity/dv-fb-fs.png`: an automated read of the frame reports
*"Center brick building — Windows: **None visible** — Door: yes — Sign: 'FAKULTA ST'"* and
*"Top-right brick building — Windows: None visible"*. The template buildings read as blank boxes
with a nameplate, next to handcrafted neighbours that do have windows.
Code line for line: upstream art = **12 547** lines / 73 buildings (**mean 172**, median 174, max 357);
ours = **655** lines / 16 functions (**mean 41**, median 38, max 56).

**Cost note.** This is the expensive gap, but it splits: (a) upgrading the template itself
(2 window rows + an awning/parapet variant chosen by footprint or a `style` field) removes the
"identical box" impression across all 23 for **mechanical** cost; (b) true per-building art is
**large** (≈23 × 150 lines).

---

### G2 — The world has no vegetation, no benches, no props: 1 418 → 4 · **S1** · cost **mechanical**

**Upstream.** `src/world/mapData.js` scatters props across the whole map. Measured live from
`createWorldMap()`:

| prop type | upstream | ours |
|---|---|---|
| `tree_oak` | 334 | 0 |
| `tree_redwood` | 134 | 0 |
| `tree_eucalyptus` | 120 | 0 |
| `tree_plane` | 11 | 0 |
| `poppies` | 451 | 0 |
| `lavender` | 141 | 0 |
| `bush` | 102 | 0 |
| `lamppost` | 81 | **4** |
| `bench` | 16 | 0 |
| `picnic_blanket` | 9 | 0 |
| `cafe_table` | 5 | 0 |
| `signpost` | 4 | 0 |
| `firepit` | 3 | 0 |
| `bike_rack` | 2 | 0 |
| `canopy_blue` / `canopy_gold` | 5 | 0 |
| **total** | **1 418 (16 types)** | **4 (1 type)** |

**Ours.** `src/world/mapData.js:179-204`: *"7. PROPS: light plaza ring + no Berkeley clutter"* —
a loop over four plaza corners pushing `{ type: 'lamppost' }`. That is the entire prop layer.

**Evidence.** Vision read of `/tmp/gfx-parity/dv-02-plaza-day.png`: *"No trees are visible… the only
widespread vegetation is uniform, noisy-textured green grass"*, ~60–65 % of frame empty flat ground;
upstream `/tmp/gfx-parity/bv-02-plaza-day.png`: two fountains, canal, booths, lamps, shrubbery.
Colour metric: 66.5 % vs 35.2 % of the frame in its five most common tones (§0).

**Cost note — cheap.** `src/art/propsAndFlora.js` in our tree is **not** stripped: all 11 tree
sprites (`oak`×3, `eucalyptus`×2, `redwood`×2, `plane`×2, `blossom`×2 at `:71-357`), the 2-frame
animated poppies (`:532`), lavender, bushes, benches, blankets, bistro tables, lampposts, planters,
bins are all baked and exported (`createPropsAndFloraBank`, `:909-1086`). Nothing renders them
because nothing is placed. This is a **placement-data** job (scatter over the contract's 40
buildings/48 corridors), plus a small amount of hand-placement so trees do not block doors.

---

### G3 — No water anywhere: no creek, no shoreline, no reflections, no bridges · **S1** · cost **large**

**Upstream.** 341 water tiles (4 kinds: `CREEK`, `FOUNTAIN`, `POOL`, animated layers), a 232-point
animated Strawberry Creek path with bridges, and renderer pass 3 animates it every frame
(`src/art/renderer.js:386`; `src/art/tileset.js` water/shore code ~36 references).

**Ours.** `src/world/mapData.js:205-206`:
```js
const creekPoints = []; // v1: no water
const gladeOval = null; // v1: no emerald-oval lawn; plaza is flat brick ground
```
Measured: `waterNonZero = 0`, `creekPoints = 0`, `gladeOval = null`. Renderer pass 3 and the tileset's
water/shore/wave code are therefore **dead code that still runs** — the effect is gone, not deleted.
`TILE_TYPES.WATER` is unchanged (`src/config.js`) so capability remains.

**Evidence.** Vision read of our plaza frame: *"no visible pond, river, or other water body"*;
upstream: *"a broad blue canal runs across the top… circular fountain cropped at the lower-left"*.

**Cost note.** The rendering exists; what is missing is (a) a contract/world decision about a water
body (Šárecký potok along the north edge is the obvious Dejvice analogue — the old `mapData` comment
says v1 deliberately dropped it), (b) the tile raster for it, (c) shore-blend verification. The
contract is frozen, so this needs a contract amendment: **large**, but not art-heavy.

---

### G4 — Night lighting collapses from 173 light pools to 4 · **S1** · cost **mechanical**

**Upstream.** Night light sources, counted live from `createWorldMap()`:
84 `building.lightPoints` (declared per building, e.g. `src/world/mapData.js:525`
`lightPoints: [{ x: 12, y: 11.5, r: 72, color: '#ffcf7d' }]`), 5 `landmark.lightPoints`, and
84 props carrying `lightRadius` (lampposts/firepits) → **173 pools**, each punched out of the
twilight blanket with a radial gradient (`src/art/renderer.js:697-720`).

**Ours.** `lightPoints` appears **nowhere** in `src/world/` or `src/art/buildings/` — only inside the
renderer's reader (`src/art/renderer.js:131,173`). Total light sources = the 4 plaza lampposts
(`lightRadius: 64`). **4 pools.**

**Evidence.**
`/tmp/gfx-parity/bv-03-plaza-night.png`: *"8 distinct warm lamp glows… Sproul Hall's windows emit a
clear warm yellow light… scene moderately dark but highly readable"*.
`/tmp/gfx-parity/dv-03-plaza-night.png`: *"5 distinct warm light pools… Building windows **do not
appear to glow**… moderately dark overall"* — the windows do not glow because the 23 template
buildings have no windows (G1) and no building has a light pool. Night-frame richness (5-bit colour
buckets read off the live canvas) 2 155 vs 1 356.

**Cost note — cheap, split two ways.** (a) `lightPoints` are plain data: adding one per building door
(40 entries) restores the pooled glow immediately — **mechanical**, hours.
(b) Window glow on the 23 template buildings needs G1's windows — **large** only via G1.

---

### G5 — Even the handcrafted buildings are ~4× thinner than upstream's · **S2** · cost **large**

Beyond the 23 clones, the 17 bespoke bakes are markedly simpler. Same metric as G1, restricted to
hand-written functions: upstream mean **172** lines/building (min 81, max 357); ours mean **41**
(min 33, max 56). Upstream's richest functions are shopfronts with 300+ lines
(`bakeAshaTea` 357, `bakeJupiter` 355, `bakeMarugameUdon` 307); ours top out at
`bakeHotelInternational` 56 and `bakeNtk` 48.

**Evidence.** Vision read of `/tmp/gfx-parity/dv-10-food-street.png` (our densest street):
*"average detail level **simple to moderate**: mostly rectangular forms with repetitive windows and
doors"*. Upstream `/tmp/gfx-parity/bv-10-food-street.png`: *"two-story brick pub with slate roof, two
chimneys, Tudor-style timber gable, wall lanterns, ivy, outdoor seating"* — **3** buildings in frame
vs our **11**, each carrying more detail.

**Cost.** Large, and it should follow G1 (fix the class of building, then deepen the iconic ones:
NTK, FEL, rektorát, VŠCHT, hotel Internacional, Stará čistírna).

---

### G6 — Ambient wildlife: 15 ground + 2 sky → 1 static boar · **S2** · cost **mechanical**

**Upstream.** `src/entities/oskiAndWildlife.js` (675 lines): Oski the Bear on a 32-stop campus route
with golden sparkle footprints and a high-five boost (`:19-58`, `:108`), 9 squirrels that freeze
upright with an acorn near the player (`SQUIRREL_HOMES` `:61`), 5 wild turkeys (`TURKEY_HOMES`
`:76`), 2 peregrine falcons circling as **sky renderables**.

**Ours.** `src/entities/oskiAndWildlife.js` (230 lines) is a rewrite: one boar (`Borek`), one
static sprite, wander + a two-line ambient chat. Measured live renderables:
**NPC-side wildlife 15 → 1**, **sky renderables 2 → 0**.

**Cost note — cheap.** `getWildlifeSprites()` and the Oski sheets are **untouched in our tree**
(`src/entities/spriteGen.js:2502-2518`; `drawSquirrelSprite`, `drawTurkeySprite` and
`drawFalconSprite` are byte-identical to upstream's — extracted and string-compared). Only the *system* was cut. Re-pointing the existing sprite bank at
Dejvice habitat tiles (Stromovka for squirrels, Šárka edge for the herd, rooftop falcons over NTK) is
a **mechanical** re-author of one file; the boar can stay as the mascot.

---

### G7 — Crowd density: 51 NPCs → 21 · **S2** · cost **mechanical**

**Upstream.** `src/entities/roster.js:65` `BERKELEY_ROSTER` = **51** entries (2 129 lines incl. art
appearance data). Measured live `getRenderables().length` = **51**.
**Ours.** 20 contract slots + 1 rival = **21** (`src/entities/roster.js` `PROFILES`, contract
`npc_slice.slots` = 20). Measured = **21**.

Per tile this is 0.0018 NPC/tile upstream vs 0.0012 ours — the campus reads as sparsely populated,
and NPC appearance variety (14 hair styles × outfit types) is drawn from a much smaller pool.

**Cost.** Mechanical: 30 more roster entries with existing appearance fields
(`src/entities/spriteGen.js` already supports every hair/outfit/prop combination used). No new art.

---

### G8 — Iconic micro-landmarks: 9 bespoke → 4 generic; 2 landmarks render nothing · **S2** · cost **mechanical→large**

**Upstream** (`src/art/propsAndFlora.js:364-698`, `:1508-1518`): 9 bespoke landmark sprites —
Bronze UC Seal, 4.0 Ball, Founders' Rock, **Ludwig's Fountain as a 4-frame animation**, NL Nobel
Parking bays, Charter Hill Big "C", 3 scenic plaques, a **3-tier** Sproul Launch Booth, SkyDeck neon
sign — mapped onto 11 landmarks with bespoke `getProp` keys.

**Ours** (`src/art/propsAndFlora.js:997-1029`): 4 simple props — a striped booth stall (34×22), a
tram-stop post (16×28), a club bunting (22×20), a park marker (18×24). Mapping:
`kulatak_booth → boothSprite`, `tram_stop_dejvicka` **and** `tram_stop_thakurova → tramStopSprite`,
`park_letna` **and** `park_stromovka → parkMarkerSprite`, `sincoolka_club → clubBuntingSprite`.
And `src/art/renderer.js:145-148` **skips** `kind === 'plaza'` and `kind === 'props'` landmarks
outright, so `kulatak_plaza` and `sportoviste_sinkuleho` (a 3×2 sports court) draw **nothing**.
Net: 8 landmarks → 4 distinct visuals, 2 of them shared.

**Cost.** Mechanical for the analogues that already have code paths (animated fountain → Kulaťák
fountain; scenic plaques → park/zone plaques; booth tiers → G11). Large for genuinely Dejvice-iconic
pieces (metro entrance canopy, Lennon Wall fragment, Vítězné náměstí obelisk).

---

### G9 — Ground decor layer is completely empty: 1 860 → 0 tiles · **S2** · cost **mechanical**

**Upstream.** `decorNonZero = 1 860` tiles across 6 kinds (`POPPY_PATCH`, `WILDFLOWER`, `PEBBLES`,
`CLOVER`, `FALL_LEAVES`, `SHADE_FERN`), drawn in tileset pass 4 with per-tile noise.
**Ours.** `decorNonZero = 0`, `decorVariety = 1` (only `NONE`). `src/world/mapData.js` never writes
the decor layer. Tileset code for it is intact.

**Cost.** Mechanical — a deterministic scatter (the file already has `hash2` for exactly this).

---

### G10 — Tile vocabulary in use: 3 ground / 5 path kinds vs 5 / 11 · **S3** · cost **mechanical**

`TILE_TYPES` is **identical** in both trees (`src/config.js`), but the raster only uses a slice of it:
ground kinds 3 vs 5, path kinds 5 vs 11 (9 495 path tiles upstream vs 980), stairs/bridge/crosswalk
variants unused. Blending/auto-tiling is intact, so edges look the same where used — the map just has
fewer *kinds* of surface. Cost: mechanical (part of the G2/G3 content pass).

---

### G11 — The Launch Booth upgrade is visually inert (live bug) · **S3** · cost **trivial**

`src/art/renderer.js:481-484` still resolves the booth sprite per frame from the live tier:

```js
const isBooth = item.id === 'kulatak_booth';
const sp = isBooth ? floraBank.getProp('kulatak_booth', boothTierIdx).sprite : item.sprite;
```

`getProp(kind, variant)` indexes `list[Math.abs(variant) % list.length]`
(`src/art/propsAndFlora.js:1055-1061`), and `kulatak_booth: [boothSprite]` (`:1023`) is a
**one-element array**. So `% 1 = 0` for every tier: Tier 1, 2 and 3 all render the identical stall —
the "upgrade" the quest narrative promises is invisible. Upstream had three bakes:
`const sproulBoothTiers = [bakeSproulBooth(1), bakeSproulBooth(2), bakeSproulBooth(3)]`
(`src/art/propsAndFlora.js:1504`, `bakeSproulBooth` is 166 lines at `:1282`).

Cost: **trivial** mechanical port — the tier param already reaches the art call.

---

### G12 — The one piece of wildlife we kept is not pixel art · **S2** · cost **mechanical**

`src/entities/oskiAndWildlife.js:29-70` bakes the boar with anti-aliased canvas shape fills
(`ctx.ellipse(...).fill()`, `ctx.fillRect` with fractional widths like `1.2`, `3.5`), and
`:190-200` draws it with `ctx.ellipse` plus `ctx.measureText`-sized speech box — smooth-edged,
sub-pixel, in a scene where every other pixel is on the 16 px grid. It is also a **single static
frame** (upstream's creatures have 2–3 frame walk cycles) and the boar has no particle trail (Oski
left golden sparkle footprints, `player.js` → `dustPuffs`).

**Evidence.** In `dv-02-plaza-day.png` the boar is not in frame; the anti-aliasing is provable from
the code above and from the fact that every other sprite is produced by `createPixelCanvas` + `px()`
from `src/art/palette.js`. Cost: mechanical (re-draw as `px` grid + 2 frames), plus G6's system work.

---

### G13 — No terrain elevation: 4 625 tiles → 0 · **S2** · cost **large**

Upstream raises 16.5 % of the map (`elevNonZero = 4 625`) — hills, the Big "C" slope, stairs, roof
topology — which is what makes its horizon and camera framing feel deep. Ours: `elevNonZero = 0`;
`src/world/mapData.js:47` even says *"flat grass with deterministic subtle variation (no hills in
v1)"*. Renderer/tileset elevation shading code is intact and unused. This is a **contract-level**
decision (the T2 contract freezes a flat raster) → **large**, and it interacts with G3.

---

### G14 — Steam/smoke ambience: 12 emitters → 0 · **S3** · cost **trivial**

Upstream builds `steamAnchors` from 9 named food buildings (`top_dog`, `marugame_udon`, `jupiter`,
`sliver_downtown`, `freehouse`, `bears_ramen`, `bansho_ramen`, `ippudo`, `ibs_cheesesteaks`) plus 3
firepits = **12** (`src/art/renderer.js:611-618` + measured). Ours keeps only the firepit branch
(`:94-98`) and the map has **no firepit props and no food buildings flagged** → **0** anchors, so
renderer pass 6a never draws. Cost: trivial (one `steam: true` field on menza/café buildings, or
place 2–3 firepits).

---

### G15 — Firefly clustering: 5 anchor zones → 3 · **S3** · cost **trivial**

Same 64 particles both sides, but distributed over 5 glade/creek anchors upstream
(`src/art/renderer.js:41-56`: faculty glade, memorial glade oval, eucalyptus grove, Sather gate,
Big "C") vs 3 ours (`:41-46`: Letná, Stromovka, Kulaťák). Net look: identical particle system,
thinner spatial spread. Cost: trivial.

---

### G16 — Clipped signboards on the 7 smallest template buildings · **S2 (visible artifact)** · cost **trivial**

`bakeFallbackBuilding` draws a fixed **56 px** signboard centred on the facade
(`src/art/buildings.js:37`), but the canvas is only `b.w*16 + 16` wide. Measured (bake + scan the
baked canvas for opaque pixels on the border columns):

| id | canvas | opaque px on left edge | on right edge |
|---|---|---|---|
| `informacni_centrum_cvut` | 32×46 | 6 | 6 |
| `skautska_klubovna` | 32×46 | 6 | 6 |
| `vn_laborator` | 32×46 | 6 | 6 |
| `masarykuv_ustav_vyssich_studii` | 32×78 | 10 | 10 |
| `ppf_gate` | 48×78 | 10 | 10 |
| `urad_prumysloveho_vlastnictvi` | 48×62 | 10 | 10 |
| `bistro_muvs` (normal size, control) | 96×94 | 0 | 0 |

Opaque pixels flush against **both** canvas edges = the nameplate is cut off on both sides. Upstream
never hit this because every building's signboard was sized to its own facade. Cost: **trivial**
(clamp the signboard to `fw - 8`), and it disappears entirely under G1.

---

### G17 — Thematic ground feature deleted with no replacement · **S3** · cost **trivial**

`src/art/tileset.js` lost exactly one hunk versus upstream: the smooth granite plaza landing in front
of Doe Library that frames the bronze seal (`berkeley-valley/src/art/tileset.js:898-923`). Its
Dejvice analogue is the Kulaťák ring, which is currently flat brick with no inset stone landing.
Cost: trivial (re-add the oval-inset draw keyed to `kulatak_plaza`).

### G18 — World-map UI lost its bespoke cartography · **S3** · cost **mechanical**

`src/ui/worldMap.js`: upstream carries per-building roof/trim/accent colour cases
(`sather_gate`, `freehouse`, `berkeley_bowl_market`, `chez_panisse`, …) and micro-landmark drawings
(Big C, 4.0 Ball, UC Seal, Sproul Booth, SkyDeck HQ `:5`). Ours reduced the special-case list to
`fs` and dropped the micro-landmark drawings (`:5` *"Micro-Landmark Special Drawings (plaza, booth,
parks)"* → nothing drawn). The parchment map is otherwise intact.

---

## 4. Ranked for leverage

Ordered by (how much of the "looks identical" impression each restores) ÷ (cost):

| # | gap | severity | cost | why first |
|---|---|---|---|---|
| 1 | **G2** zero vegetation/props | S1 | mechanical | +1 400 props from art that already exists; fixes the "empty world" read immediately |
| 2 | **G1** 23 template buildings | S1 | large (split: template upgrade = mechanical) | 57 % of buildings are blank boxes with a nameplate |
| 3 | **G4** night lighting 173 → 4 | S1 | mechanical (data) | one `lightPoints` per building restores the night look |
| 4 | **G6 + G7** wildlife and crowd | S2 | mechanical | sprite banks and roster schema already exist; density is what makes the world feel alive |
| 5 | **G5** bespoke-building depth | S2 | large | 4× thinner facades even where hand-made |
| — | **G3 / G13** water and hills | S1/S2 | large | biggest single visual differentiator, but needs a contract amendment — decide before spending art effort |

A "cheapest path to a recognisable Berkeley Valley look" is therefore **G2 → G4 → G6/G7 → G11/G14/G15/G16/G9**,
all mechanical or trivial, before touching G1/G5/G3/G13.

---

## 5. Deliberate re-theme vs accidental drift

So the next session does not "restore" things that were intentionally removed:

- **Deliberate, keep:** Oski → Borek (mascot swap), Berkeley shopfront names → Dejvice buildings,
  51 → 20 contract NPC slots (bilingual cs/en roster), Studio tier-3 "SkyDeck Penthouse" →
  "Vector Space HQ", Berkeley-only held props (boba flavours, pizza slices) → generic items,
  title-screen major perks line, the 4 playable presets' Cal labels.
- **Accidental quality drift:** 23 template buildings, the empty prop/decor layer, the missing
  `lightPoints`, the single-tier booth, the missing wildlife *system*, the 12→0 steam emitters,
  the clipped signboards, the anti-aliased boar, the dropped per-building world-map colours.
- **Scope decision that reads as drift:** no water, no elevation, 160×112 map (`src/config.js:6-7`),
  documented as "v1" in `src/world/mapData.js:205-206,47`. These are the largest *visual* deltas and
  are **not** art-debt — they are contract debt.

---

## 6. Not tested / limits of this analysis

- No human visual A/B was done. Qualitative descriptions come from a vision model reading the PNGs
  (quoted verbatim above); the quantitative metrics (colour diversity, distinct sprites, entity
  counts) are independent of it and reproducible.
- Only one camera position per scene, at zoom 2/3/4; no rooftop, no interior-of-building, no
  minigame, no multiplayer arena frames. The multiplayer arena and minigames were **not** compared.
- Audio, gameplay feel, and performance were out of scope and not measured.
- The upstream run used a **scratch copy** (`/tmp/bv-run`) with our `node_modules` symlinked, and
  upstream's `vite.config.js` unchanged apart from a `cacheDir`/port override. No upstream file was
  edited.
- Restoration costs are code-shape estimates (art lines / data entries), not schedules.

---

## 7. Appendix — re-running the measurements

```js
// in-page, against either dev server (our hook name / module paths are identical in both forks)
const { createWorldMap } = await import('/src/world/mapData.js');
const { createBuildingSprites } = await import('/src/art/buildings.js');
const { createPropsAndFloraBank } = await import('/src/art/propsAndFlora.js');

const wm = createWorldMap();
const nz = (a) => [...a].filter(Boolean).length;              // decor/water/elevation density
const { sprites, list } = createBuildingSprites(wm);          // distinct baked building canvases
const bank = createPropsAndFloraBank();                       // tree/prop sprite variants

// distinct-visual hash of a baked canvas
const hash = (cv) => { const d = cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
  let h = 2166136261; for (let i=0;i<d.length;i++){ h ^= d[i]; h = Math.imul(h,16777619); }
  return (h>>>0).toString(16); };
```

Frame metrics were computed with Pillow on the captured PNGs:

```python
from PIL import Image; import collections
im = Image.open('/tmp/gfx-parity/dv-04-wide-day.png').convert('RGB')
c = collections.Counter((r>>2<<2, g>>2<<2, b>>2<<2) for r,g,b in im.getdata())
print(len(c), c.most_common(1)[0][1]/sum(c.values()))   # 317, 0.314   (upstream: 991, 0.115)
```

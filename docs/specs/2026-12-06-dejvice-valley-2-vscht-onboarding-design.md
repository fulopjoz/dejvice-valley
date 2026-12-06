# Dejvická Valley 2.0 — VŠCHT Onboarding Edition — Design

Date: 2026-12-06 · Status: draft for review · Supersedes: none (extends 2026-12-03-dejvice-valley-design.md; that game ships and stays live during development)

## Purpose

Turn Dejvická Valley into a real onboarding tool for VŠCHT (Vysoká škola chemicko-technologická v Praze) freshmen: a bilingual (CS default, EN) Stardew-style game whose main quest line is the actual first-days experience, on a geographically accurate Dejvice campus, with the visual fidelity of the upstream Berkeley Valley engine fully restored.

Decisions (user, 2026-12-06): full VŠCHT pivot (ČVUT becomes background) · true-scale placement · restore upstream visual effects · real systems. Startup-studio gameplay survives as the secondary/endgame layer.

## Grounding

Four research artifacts (all committed in `docs/research/`, provenance per fact):

- `geo-audit.md` — 40 buildings: 10 correct, 24 shifted >2 tiles (11 >125 m); landmarks: Kulaťák +188 m (a tram-stop node pinned as the square), tram Thákurova +55 m. Projection itself sound: 160×112 grid = real Dejvice bbox at 25.49 × 24.83 m/tile. Recommended Option A: recompute anchors from lat/lon, true footprints, no pins → ≤1 tile accuracy, 3 one-tile collisions to resolve.
- `graphics-parity-gap.md` — engine at parity (renderer/palette/camera/weather byte-identical); gaps are renderable content: props 1,418 → 4, night light pools 173 → 4, wildlife 15+2 → 1, NPC density 51 → 21, building bakes mean 172 lines upstream vs 41 ours, 23/40 buildings one windowless template, 7 clipped signboards, booth-tier sprite bug, 0 steam emitters, anti-aliased boar.
- `vscht-campus.md` — buildings A (Technická 5, 50.102713/14.389109), B (Technická 3 + Zikova wings + Kloknerův, 50.102063/14.390881, largest, rooftop nástavba), C (Studentská 6, 50.100936/14.389367); EMIL-verified room numbering (3,160 rooms; B off-by-one; lettered corridors; lecture-hall aliases B14=B1-231 etc.); first-days timeline zápis → ISIC (kartové centrum BS06, B basement) → SIS → vstupní testy → imatrikulace; corrections: faculties FCHT/FPBT/FTOP/FCHI (not FAV/FŠT), SIS (not InSIS), dorms Kunratice (commute).
- `dejvice-institutions.md` — shared-campus hooks: both menzas, NTK joint library, VŠCHT PE on ČVUT ÚTVS (Juliska, Kotlářka), Vector Space = ČVUT×VŠCHT×IOCB joint venture; Kloknerův at Šolínova 7 (T1 said Zikova 2 — wrong); ÚOCHB 50.105659/14.391399, KTF 50.10227/14.38720.

## Design

### 1. World — true-scale re-projection (Option A)

- Every building/landmark anchor recomputed from its OSM lat/lon through the existing projection; the v1 pin system deleted (it froze a pre-pin layout — the single largest error source).
- True-scale footprints (already in `tile-coords.json`) replace stylized ones; the 3 one-tile collisions resolved by per-building nudges recorded in the contract.
- Kulaťák re-anchored to way 502786275 center (76.98, 78.08, 10×10) — fixes metro→Kulaťák bearing (38° off) and the vitezne_namesti ring corridor.
- Corrections: Kloknerův ústav → Šolínova 7 position; ÚOCHB and KTF get their real placements (currently absent/misplaced).
- Accuracy invariant added to the contract: every placement ≤ 1 tile from its provenance lat/lon projection (mechanically checkable — extends the existing 17 invariants).

**Re-projection hazards, owned explicitly:**

1. *Coordinate consumer sweep* — every consumer of building/tile coordinates regenerates through the deterministic contract pipeline, checked as a list, not discovered piecemeal: world-contract + mapData (regenerated), sliceData (sliceSpawn/sliceNpcSlots/RIVAL_TILE), transit target tiles, NPC homeTiles + schedule anchors, roof anchors (isBuildingTile/roofAnchors), minigame venue tiles (tennis/Big Game/arena waypoints), quest target tiles, and the test fixtures that pin any of them (verify-slice-teleport, verify-quest-chain, verify-rival-arc, verify-studio-tiers, finale-smoke, QA sweep expectations).
2. *Save migration* — persisted player/NPC tile coords, door tiles and quest targets all shift under the new anchors: save-version bump (v2) with position remap to the nearest valid walkable tile (clamp + collide-check), majors remap (fit→FCHT, fel→FCHI, hybrid→FPBT/FTOP as designed), quest progress reset to the onboarding arc start; `verify-save-migration.mjs` extended to cover position remap.
3. *Sourcing rule* — coordinates come from OSM (Overpass way ids) and official VŠCHT/campus pages only; Google Maps is a visual cross-check, never a data source (its ToS forbids extraction; the repo already bars model-memory coordinates).
- No grid resize (160×112 stays; covers the real bbox). No water (Dejvice has no creek; Berkeley's Strawberry Creek is not themable). Elevation: stretch goal only, out of the 2.0 scope (global collision rework) — recorded as a non-goal.
- Everything downstream regenerates deterministically through the existing pipeline: contract → doors → NPC homes → quest targets → slice/teleport verifiers.

### 2. Graphics — upstream fidelity restoration

**Wave 1 — mechanical, high yield (the game visibly transforms):**
1. Props & flora placement: the 11 tree sprites + benches/flowers/lampposts are still baked in `src/art/propsAndFlora.js`; write the placement pass (street trees along Technická/Evropská, park flora in the two parks, benches at Kulaťák/NTK plaza).
2. Night lighting: declare `lightPoints` per building (windows + signs) + prop lights; restores the night lightmap.
3. Wildlife: restore the wildlife system (ground + sky animals; the sprite functions are byte-identical upstream, only the system was gutted); the boar re-pixelated.
4. NPC density toward ~40+ (roster-driven).
5. Steam emitters (12), signboard clipping fix (7 buildings), booth-tier sprite fix (live bug: all three tiers render one sprite).

**Wave 2 — large:**
6. Bespoke facades for the 23 template buildings, driven by real-building research: VŠCHT B rooftop nástavba X, A's 1933 rationalist style, CIIRC glass tower, menza red/blue signage. Windows, signage, distinct footprints.
7. Hand-made building enrichment (the remaining 16 get toward upstream's 172-line depth).

**Verification:** R2's side-by-side harness becomes a committed script (same scenes both... against pre-restoration baselines + upstream's own frames): colour-count per frame, prop counts, light-pool counts, plus the existing QA sweep (40 buildings × day/night, response-error assertions).

### 3. Content — the VŠCHT pivot

**Player & opening.** Character creation: choose one of the four real faculties — FCHT (chem tech), FPBT (food + biochem), FTOP (environmental), FCHI (chemical engineering) — as majors (replacing fit/fel/hybrid; the majors' gameplay roles — stat leans, skill-tree flavors — are re-distributed across the four). Opening: you live at the Kunratice kolej (Praha 4) — the game's first scene is the commute: dorm room → bus/metro → Dejvická arrival → campus on foot. (VŠCHT students do not live in Dejvice; the commute is the first real onboarding lesson.)

**Main quest arc — the real first days** (each beat teaches a real place/system; sources in `vscht-campus.md`):
1. *Zápis* (enrollment) — done pre-game, framed in the intro.
2. *ISIC at kartové centrum BS06* — building B, basement; teaches the B-building floor system (B = basement levels).
3. *SIS timetable* — find your first lecture room: the **room-finder mechanic** (EMIL-verified numbering: building B off-by-one trap, lettered corridors in A that don't encode floors, lecture-hall alias table). Quest beat: "your first lecture is in B14 — find it" (B14 = B1-231, 1st floor of B — the off-by-one made audible/funny in NPC dialogue).
4. *Menza* — red/blue menza system, Studentský dům vs Technická; lunch-run quest.
5. *NTK library registration* — the joint ČVUT/VŠCHT library.
6. *ÚTVS PE enrollment* — Juliska/Kotlářka (real shared ČVUT facilities); the existing tennis/Big Game minigames re-frame as PE classes.
7. *Vstupní testy + Survival Konference* — week-0 event.
8. *Imatrikulace* — September ceremony; the game's "graduation-ready" moment transitions to the secondary arc.
9. Repeatable: *find a free study room* — a free-rooms API-style quest using the EMIL room model.

**Room-finder system (new mechanic).** A room database generated from the EMIL-verified model (3,160 rooms, structure: building × floor × corridor; the alias table; the off-by-one rule) with an in-game room search + guided path. This is the flagship onboarding feature — VŠCHT freshmen famously get lost in B.

**Corrections applied throughout:** faculties FCHT/FPBT/FTOP/FCHI; SIS (not InSIS); dorms at Kunratice; Kloknerův at Šolínova 7; menza names as researched. The current fit/fel/hybrid "majors", the Dejvice-dorm premise, and any FAV/FŠT references are rewritten.

**ČVUT as background.** The 40-building campus stays; ČVUT students are NPCs; the rival arc (Vojtěch Král/Shipnul.to) re-frames — Vector Space is genuinely a ČVUT×VŠCHT joint, so the startup storyline survives as the secondary/endgame layer after imatrikulace: studio tiers, koruny economy, demo-day pitch at CIIRC remain playable. Onboarding quests are the main line; the startup arc unlocks as the endgame.

**Culture layer.** KaCheKRAN tradition event, Lesamáj shared majáles, Uhelna cinema in A, Carbon club in B basement, patníky folklore ("graveyard of chemists"), Apsida/komín shortcuts — flavor text + one-off events. "Kolonie": no evidence located — excluded.

### 4. i18n

Bilingual from birth per the standing repo rule: all new strings through `t()`/`L()`; the scanner's SCAN_LIST covers new files (room-finder UI, onboarding quest files); `check:i18n` parity + Part C + fixtures stay green. CS is the native bar (VŠCHT is a Czech school — CS text written native-first, EN translated).

### 5. Architecture (what changes where)

- `scripts/gen-world-contract.mjs` inputs: re-anchoring + new placements + accuracy invariant; regenerate.
- `src/world/mapData.js`: regenerated from the contract (as now).
- `src/art/`: props placement pass, lightPoints data, wildlife restore, wave-2 building modules; parity harness script committed.
- `src/gameplay/`: majors replacement (startup.js), onboarding quest system (new file, following quests.js patterns), room-finder (new module + EMIL-derived room data as a generated JSON with provenance).
- `src/art/commuteScene.js` (new): the Kunratice dorm-interior scene — a studioInterior-style scene module (renderer, prop bake, transition to the Dejvická arrival, QA hooks, v2 start-state save location).
- `src/gameplay/quests.js` + dialogue/locale layers: new arc content; the old 7-quest rival chain re-framed/kept as endgame.
- Save compatibility: the v2 migration from §1's hazards list (position remap + majors remap + quest reset; verify-save-migration extended).

### 6. Testing

- Contract invariants grow to 18 (accuracy ≤ 1 tile).
- New: `verify-onboarding-arc.mjs` (the full first-days chain), `verify-room-finder.mjs` (off-by-one, aliases, lettered corridors — falsification: B14 must resolve to 1st floor B), graphics-parity harness (metrics vs baseline), geo-accuracy script (per-building projection check — mechanically derived from the audit's method).
- Existing suites stay green: i18n battery, quest-chain (re-targeted), studio-tiers, save-migration (extended), QA sweep.
- Kimi two-axis review at the end (the established standard).

### 7. Non-goals

Google Maps API integration (OSM provenance suffices); multiplayer changes; new minigames beyond re-framing; elevation/terrain (stretch, separate ticket if ever); English-default mode; mobile/touch.

### 8. Ticket decomposition sketch (to-tickets will formalize)

1. **V1 — Map re-projection** (Option A: anchors, footprints, Kulaťák, corrections, accuracy invariant, downstream regen + all suites green).
2. **V2 — Graphics wave 1** (props, night lights, wildlife, emitters, sprite-bug fixes, parity harness).
3. **V3 — VŠCHT content bible + corrections** (majors, SIS, faculties, dorms premise, culture; locale rewrites).
4. **V4 — Room-finder system** (EMIL room data + search + alias table + verifier).
5. **V5 — Onboarding quest arc + commute scene** (the 8-beat main line + repeatables; old arc → endgame re-frame; PLUS the Kunratice opening as an explicit scene workstream: dorm-interior scene module following the studioInterior.js pattern — scene renderer, props, transition into the Dejvická arrival, QA hooks (enterCommuteScene/exitCommuteScene), and the v2 start-state save location).
6. **V6 — Graphics wave 2** (bespoke facades, 23 template buildings).
7. **V7 — Integration, save migration, full battery, two-axis Kimi review, ship** (v2 branch → main, Pages).

Order: V1 and V3 can run in parallel after this spec; V4 after V3; V2 parallel to both; V5 after V4; V6 after V2; V7 last.

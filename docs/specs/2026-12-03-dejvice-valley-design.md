# Dejvice Valley — Design & Build Plan

**Status:** draft v1 — awaiting the four open decisions in §10
**Date:** 2026-12-03
**Owner:** GLM-5.3 main session (orchestrator / integration owner)
**Reference codebase:** `github.com/tigerjpeg/berkeley-valley` (MIT) — cloned at `/tmp/berkeley-valley`
**Skill pipeline:** superpowers:brainstorming → setup-matt-pocock-skills → to-spec → to-tickets → implement-spec (+ subagent-driven-development review loop) → code-review → webapp-testing verification
**Agentic canon:** skill://agentic-first-principles (nine principles + MAST); first-principles check in §7.3

---

## 1. Problem Statement

The user saw *Berkeley Valley* — a Stardew-Valley-style browser game about UC Berkeley
(dorm room, 3D printer, startup dreams, campus traversal toys, tag, pogo, glider,
web-slinging) — and wants the same game, but about the **CTU Dejvice campus in Prague**:
playable in the browser, built collaboratively by the e-INFRA gateway models
(inkling, kimi, deepseek, glm), with verifiable outputs and the full skills/agent
workflow stack.

## 2. Solution

Fork Berkeley Valley (MIT, zero runtime dependencies, 50,427 lines of fully procedural
JS — every sprite, tile and sound is code) and rebuild the **world content layer** for
Dejvice: a new map, new buildings, Czech characters, Czech student-life storyline and
items, renamed flavor for the traversal toys and minigames. The **engine layer**
(renderer, camera, input, player physics, NPC system, state, audio engine, UI shell,
multiplayer) is reused as-is.

**Working name:** *Dejvice Valley*. **Text language, map scope, hosting, final name:**
open decisions (§10).

## 3. What the reference codebase gives us

Verified by direct inspection 2026-12-03:

| Fact | Value |
|---|---|
| Runtime dependencies | **0** (only `vite` devDep) |
| Source size | 50,427 lines of ES modules across 36 files |
| Art | 100% procedural (no image assets); `src/art/buildings/*.js` draw sprites on canvas |
| Audio | 100% procedural Web Audio (`soundEngine.js`) |
| Map | 200×140 tiles, 16 px/tile (README; note: `CONTRACT.md` §1 still says 160×112 — stale after their mega-expansion; we regenerate our own contract from config) |
| Swarm contract | `CONTRACT.md` defines coordinates, building IDs, module interfaces — written for multi-agent development |
| QA hook | `window.__BERKELEY_VALLEY__` — `startGame`, `teleport`, `setTime`, `interact`, `getState`, … (ported + renamed) |
| Tests | `tests/verify_*.mjs` — headless-Chrome screenshot sweeps over every building, day + night |
| License | MIT — fork + rebrand with attribution is explicitly allowed |

**Reuse:** `engine/`, `art/palette.js`, `art/tileset.js`, `art/renderer.js`,
`entities/player.js`, `entities/npcSystem.js`, `entities/spriteGen.js`,
`gameplay/state.js` (mechanics), `audio/soundEngine.js` (renamed chimes),
`multiplayer/onlineArena.js`, `ui/*` (structure).
**Rebuild:** `config.js` (map/zones), `world/mapData.js`, `world/studioInterior.js`,
`art/buildings/*` (Dejvice sprites), `entities/roster.js`, `gameplay/startup.js`
(story content), `gameplay/interactions.js`, `gameplay/quests.js`, minigame names/
locations, all UI strings, title screen, `tests/verify_*` (Dejvice IDs).

## 4. Verified capabilities (the "are we able to" answer)

e-INFRA gateway roster (models.yml, roster-verified 2026-11-28) + live probe 2026-12-03:

| Model family | Gateway id | Role in this build | Evidence |
|---|---|---|---|
| GLM | `glm-5.3` (+ `glm-5.3-flash`) | Orchestrator, integration owner, curation of generated Czech content, standard implementation agents | this session runs on it |
| Kimi | `kimi-k3.1-pro` | **Adversarial reviewer** — out-of-family model; contract review at T2, two-axis code-review at T10 | roster entry |
| DeepSeek | `deepseek-v4.1-flash` (+ `-thinking`) | **Bulk Czech content generation** (dialogue, roster bios, quests, items) via scripted proxy calls | live probe 2026-12-03 returned `DEEPSEEK OK` |
| Inkling | `inkling-2-mini` (1M ctx, text+image) | **Read-only code inspection** of the 50k-line reference; optional screenshot spot-checks (image input) | roster entry + memory 2026-12-03 |

Also available if useful: `qwen3.8-flash-next` / `coder` alias (bonus, not in the named four).
Gateway discipline: 4 slots via `127.0.0.1:8901` FIFO proxy; ≤3 concurrent task agents;
one tool call at a time per agent; DeepSeek bulk calls batched sequentially (scripted).

## 5. World design — CTU Dejvice

> Every landmark fact below is a **candidate** pending Phase-1 verification. The
> researcher agent produces `docs/research/dejvice-landmarks.md` +
> `docs/research/dejvice-landmarks.json` where each entry carries a primary-source URL.
> A fact with no source does not go into the map (project rule: no untraceable facts).

### 5.1 Campus layout (real geometry, abstracted to tiles)

- Map v1: **160×112** tiles (the original pre-expansion size — room for everything
  below without the mega-expansion sprawl). TILE_SIZE 16, zoom 3, same renderer.
- ZONES (draft): `vitezne_namesti` (Kulaťák roundabout + metro + Hotel International),
  `technicka` (campus spine: FEL, FS, NTK, VŠCHT), `thakurova` (FIT, FSv,
  Masarykova kolej), `rektorat` (rectorate + CIIRC), `podbaba` (dorms, north),
  `evropska` (the big road corridor + tram), `letna_edge`, `sarka_edge` (park flavor).
- Road corridors (draft, researcher verifies geometry):
  **Evropská třída** (major E–W, Kulaťák at its east end), **Technická** (campus spine),
  **Thákurova**, **Studentská**, **Jugoslávských partyzánů** (to rectorate/CIIRC),
  **Podbabská** (to dorms), tram tracks along Evropská.
- **Spawn:** Kolej Podbaba (the dorm = the story's origin: dorm room + 3D printer
  + startup dreams), facing south toward the campus.
- **Fast travel** (Bear Transit analog): **Metro A — Dejvická** + tram stops.

### 5.2 Landmark candidates (verify all in Phase 1)

| Candidate | Role in game | Notes / art direction |
|---|---|---|
| Národní technická knihovna (NTK), Technická 6 | The iconic library — Doe+Moffitt analog: study spot, café, "Finals Week" minigame site | Distinctive rounded green roof; grassed terraces |
| Fakulta elektrotechnická (FEL), Technická 2 | Academic building; classes | Brick/tan blocks |
| Fakulta strojní (FS), Technická 4 | Academic; "boring 8:00 lecture" analog | |
| Fakulta stavební (FSv), Thákurova 7 | Academic | |
| Fakulta informačních technologií (FIT), Thákurova 9 | Academic; CS hub | |
| VŠCHT Praha, Technická 5 | Neighbor university on the same campus — gives chemistry/food-lab flavor | Distinctive facade (researcher supplies photo refs) |
| Rektorát ČVUT, Jugoslávských partyzánů 1580/3 | Admin + rector | |
| CIIRC ČVUT | Makerspace / robotics — **Tier-2 HQ candidate**; also a campus icon | Wavy dark facade — very recognizable |
| Kolej Podbaba | **Dorm + spawn + Tier-1 HQ** (dorm-room desk) | |
| Masarykova kolej, Thákurova 50 | Dorm | |
| Metro A Dejvická + tram stops | Transit / fast travel | |
| Vítězné náměstí ("Kulaťák") | **The Sproul analog** — hub plaza, NPC crowds, launch booth goes here | Roundabout; pigeon flocks |
| Hotel International (Koulova) | Landmark tower at Kulaťák — brutalist skyline anchor | |
| Menza (CTU canteen, Dejvice) | Food shop — the Top-Dog/boba analog: řízek, knedlíky, Kofola, párek v rohlíku | Verify which menza + name |
| Letná park / beer garden | Edge zone flavor | |
| Stromovka | Edge park flavor (across the river) | |
| Divoká Šárka | Wild edge — **wild boars** (wildlife analog of Oski/turkeys) | |
| A few real food spots near campus | Shops (researcher picks 3–5 verifiable ones) | |

### 5.3 Storyline port ("From dorm room at Podbaba to demo day")

- Majors: **FIT (informatika)**, **FEL (kybernetika/robotika)**, **hybrid** —
  the Haas/Engineering/MET triple maps onto faculties.
- HQ tiers: **Tier 1** dorm-room desk (Kolej Podbaba) → **Tier 2** makerspace studio
  (CIIRC / NTK makerspace — Phase 1 verifies which is real and public) →
  **Tier 3** startup HQ (Phase 1 verifies the real CTU/Prague incubator analog of
  SkyDeck — candidates to check: ČVUT inovační ekosystém, Vědeckotechnický park).
- Launch booth: **Kulaťák Launch Booth** (analog of Sproul booth).
- Rival: Czech startup-bro foil (name + personality generated in T6, GLM-curated).
- Demo day finale: real hall on/near campus (Phase 1 verifies venue).
- Milestones/quests: zápočet → opravka → semestrálka → obhajoba BP → demo day —
  the Berkeley quest skeletons port 1:1 with Czech student-life content.

### 5.4 Mechanics (engine-kept, re-flavored)

- All **6 mobility modes** kept: Walk/Sprint, Scooter, Bike, **Pogo**,
  **Glider** ("CIIRC rooftop glide"), **Web-sling** (the Spider-Man homage works
  unchanged in Dejvice).
- Minigames: tennis/soccer (verify real courts — CTU sport area Podbaba?),
  "Finals Week" → **"Zápočtový týden"** at NTK, Big Game → inter-faculty /
  ČVUT-vs-Matfyz theme (Phase 1).
- Multiplayer Tag & CTF: kept as-is (BroadcastChannel local play works offline).
- Weather set kept — **fog** is more Prague than Berkeley.
- Audio engine kept; hourly carillon → **tram bell + NTK ambience** (renamed cues).
- Wildlife: Kulaťák pigeons, squirrels, **Divoká Šárka wild boars** (Oski analog
  becomes a friendly boar mascot).

## 6. Build workflow — multi-model agent pipeline

### 6.1 Skill pipeline (exact order)

1. **superpowers:brainstorming** (this document + §10 decisions) — architectural path.
2. **setup-matt-pocock-skills** — configure the new repo: local-markdown issue tracker
   (`.scratch/`), triage labels, `GLOSSARY.md`, `docs/adr/`, `docs/agents/*`.
3. **to-spec** — this design, after decisions, becomes the spec published to the tracker
   (labeled `ready-for-agent`).
4. **to-tickets** — the ticket graph in §8, published under `.scratch/dejvice-valley/issues/`
   with blocking edges; user approves granularity.
5. **implement-spec** — fresh subagent per ticket, task-graph frontier, integration
   branch `feature/dejvice-world`; **subagent-driven-development** review loop gates
   each ticket (spec-compliance + quality review, fix rounds, ledger in
   `.superpowers/sdd/`).
6. **code-review** (Matt Pocock two-axis) on the integration branch vs upstream
   import commit — Standards axis + Spec axis, run by **Kimi** (out-of-family reviewer).
7. **webapp-testing / agent-browser** — Playwright verification of the running game
   (screenshots, console errors, QA-hook state assertions); plus the ported
   `tests/verify_*` suites.
8. **retro** at the end — feed environment improvements back into skills/AGENTS docs.

### 6.2 Model routing table

| Ticket type | Executor | Why |
|---|---|---|
| Orchestrator, contracts, merges, final integration | **GLM-5.3** (main session, me) | Single integration owner — no parallel mutation of shared files (MAST guard) |
| Campus ground-truth research | **researcher** agent (GLM, web_search) | Read-only fan-out-able, artifact-producing |
| Codebase Q&A during porting ("how does X work in the 50k-line reference") | **Inkling-2-mini** subagent | 1M context, read-only, cheap; keeps main context clean |
| Implementation tickets (mapData, sprites, roster, UI wiring) | **task / coder-research** agents (GLM standard tier) | Well-specified mechanical+integration work |
| Bulk Czech text (dialogue, bios, quests, items) | **DeepSeek-V4.1-Flash** via scripted proxy calls | Volume work; GLM curates output before it lands |
| Reviews (contract review, per-ticket reviews, final two-axis) | **Kimi K3.1-Pro** | Out-of-family adversarial reviewer — breaks correlated errors |
| Screenshot spot-checks (optional) | **Inkling-2-mini** (image input) | "Does this look like NTK?" |

### 6.3 Agent discipline (hard rules)

- ≤3 concurrent task agents (omp `task.maxConcurrency`); gateway has 4 slots via the
  FIFO proxy; DeepSeek bulk calls run as sequential scripted batches.
- One tool call at a time inside each agent.
- **Single integration owner** (me): agents never merge; every artifact lands as a
  file, agents return paths + short summaries (artifact handoff, not telephone).
- Fan-out only for independent read-only slices (research, sprite files by module);
  pipeline stages stay single-agent (MAST: inter-agent misalignment).
- Termination criteria declared per phase (§8, §9); "unverified done" is a named MAST
  failure — no ticket closes without its evidence artifact.

### 6.4 First-principles check (nine principles walk)

1. Simplicity ladder — one fork + scripted bulk calls + a handful of task agents; no
   framework, no fleet. ✓
2. Ground-truth loop — every landmark claim sourced; every ticket verified by running
   code/screenshot. ✓
3. Attention budget — subagents get ticket-scoped briefs + artifacts, never session
   history; briefs point at files. ✓
4. ACI — the ported CONTRACT-DEJVICE.md is the module contract for every agent. ✓
5. Verify-don't-trust — acceptance = build exit 0 + screenshot files + QA-hook state
   + Kimi review; human spot-check for Czech flavor. ✓
6. Effort scaling — comparison-sized research (2–4 agents), build tickets sized to one
   context window, declared termination per phase. ✓
7. Share context — mutations serial through me; parallel work is read-only or
   file-disjoint (sprite modules). ✓
8. Externalized memory — this doc, CONTRACT-DEJVICE.md, researcher artifacts, SDD
   ledger, tickets. ✓
9. MAST — named guards above. ✓

## 7. Ticket graph (to-tickets preview)

| # | Ticket | Blocked by | Executor | Evidence of done |
|---|---|---|---|---|
| T0 | Fork skeleton: copy repo → `dejvice-valley`, rebrand title/HUD strings, stub map, game boots on `:5220` | — | GLM task agent | screenshot of Dejvice-titled boot; `npm run build` exit 0 |
| T1 | Campus ground truth: `docs/research/dejvice-landmarks.{md,json}` — every candidate in §5.2 with source URL, art notes, geometry | — | researcher agent (parallel with T0) | JSON validates; ≥90% candidates sourced or dropped-with-note |
| T2 | `CONTRACT-DEJVICE.md`: zones, building IDs+footprints+doorTiles, roads, spawn; **+ writing-plans implementation plan** for T3–T8 with the landmark table baked in | T0, T1 | me (GLM) + **Kimi adversarial review** | contract committed; Kimi findings addressed/parked |
| T3 | `world/mapData.js`: Dejvice world (ground/paths/decor/collision/props) | T2 | GLM task agent | QA-hook teleport to every building id — no crash, walkable doors |
| T4 | `art/buildings/dejvice/*.js`: procedural sprites for every building (day+night canvases) | T2 | 1–2 GLM task agents (file-disjoint) | screenshot per building, day+night |
| T5 | `entities/roster.js` + NPC schedules: ~20 Czech characters, rival | T2, T3 | DeepSeek drafts → GLM curates → task agent wires | each NPC talkable at walkable homeTile |
| T6 | Czech content: startup.js story beats, quests, interactions, items (menza menu, Kofola…) | T2, T3 | DeepSeek bulk → GLM curate → task agent wires | item purchasable+usable; quest advances; print works |
| T7 | Studio interiors: 3 HQ tiers (dorm → makerspace → HQ) | T2 | GLM task agent | enter/exit each tier; stations interactable |
| T8 | Minigames + mobility flavor rename + audio cues | T3, T4 | GLM task agent | each minigame startable; all 6 modes cycle |
| T9 | QA sweep: port `verify_*` suites to Dejvice ids; webapp-testing run; console-error check; inkling image spot-check | T3–T8 | me + inkling | all screenshots exist; 0 console errors |
| T10 | code-review two-axis (Kimi: Standards + Spec) + one fix wave | T9 | Kimi + GLM fix agent | review report; Critical/Important fixed or parked-with-ruling |
| T11 | Ship: clean build, README with upstream credit + screenshot, optional GitHub Pages deploy | T10 | me | `npm run build` exit 0; user sees it in browser |

## 8. Acceptance criteria (the "verifiable outputs")

1. `npm ci && npm run build` exits 0.
2. `npm run dev` serves at `http://localhost:5220`; boot with **zero console errors**.
3. Ported QA hook (`window.__DEJVICE_VALLEY__`): `startGame`, `teleport` to **every**
   building id in CONTRACT-DEJVICE, `getState` — no crash, all doorTiles walkable.
4. Screenshot sweep: **every** building + landmark captured day **and** night
   (ported `verify_all36.mjs` pattern), files non-empty on disk.
5. Mechanics each exercised live: walk/sprint, scooter, bike, pogo hop, glider flight,
   web-sling to a rooftop, NPC tag, menza purchase + eat, workbench craft → 3D-print →
   package → sell at Kulaťák booth, sleep → morning advance, one minigame completed.
6. Kimi two-axis code-review report delivered; every Critical/Important finding fixed
   or parked with a written ruling.
7. Czech text spot-check by the user (native-speaker gate for flavor).

## 9. Out of scope (v1)

- EN localization or i18n infrastructure (if Czech-only is chosen).
- Firebase-backed online multiplayer sync config (BroadcastChannel cross-tab play works).
- 200×140 mega-expansion scale (73 buildings / 51 NPCs) — v1 targets §5 scope.
- Original music recomposition (procedural engine cues renamed only).
- Mobile-specific redesign beyond what the responsive engine already does.

## 10. Open decisions (ask form, 2026-12-03)

1. **Text language:** Czech (default) / English / bilingual toggle.
2. **Map scope:** Full Dejvice v1 ~30–40 buildings (default) / compact core ~15–20.
3. **Hosting:** local first, decide Pages later (default) / deploy to user's GitHub Pages now.
4. **Name:** "Dejvice Valley" (default) / other.

## 11. Risks

| Risk | Mitigation |
|---|---|
| Sprites diverge from real facades | researcher photo refs + art notes per building; screenshot gate; iterate |
| Czech text volume across 50k lines | DeepSeek bulk + GLM curation + native-speaker spot-check |
| Gateway contention (4 slots) | ≤3 concurrent agents, sequential DeepSeek batches, batch fan-outs |
| Upstream CONTRACT.md is stale (160×112 vs 200×140) | regenerate contract from `config.js`; do not trust upstream doc numbers |
| `/tmp` volatility | repo lives at `/tmp/dejvice-valley`; one `mv` to `~/` makes it durable — do it before any reboot |

## 12. Attribution

Fork of [Berkeley Valley](https://github.com/tigerjpeg/berkeley-valley) by tigerjpeg,
MIT — LICENSE preserved, README credits upstream. Unofficial community project,
not affiliated with ČVUT.

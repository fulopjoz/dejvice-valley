# T9 SPEC-axis review — Dejvická Valley

Fixed point: `feature/dejvice-world @ 82ff90e` (controller-fresh tree). READ-ONLY review. No build, parity gate, contract gate, or browser battery was re-run; the supplied controller results are treated as gate evidence, not as proof of spec conformance. Focused in-memory Node probes were used for HQ entry and transit dispatch.

## Findings

### 1. [C] Tier-2/Tier-3 HQ entrances are not implemented at their contracted venue

**Spec:** issue #8 promises the Tier-1 dorm desk → Tier-2 Polytechnická dílna → Tier-3 Vector Space HQ path. The frozen contract explicitly gives `interiors.tiers[1].entry = "ntk"` and `interiors.tiers[2].entry = "ntk"` (`docs/contract/world-contract.json:4872-4875,4908-4911`). The content bible names the same two venues (`.superpowers/sdd/2026-12-03-dejvice-valley-design/t5-content-bible.md:19`).

**Evidence / failure:** NTK is a `library`, and its library branch always returns a study `event` with the NTK minigame (`src/gameplay/interactions.js:364-420`). The only world interaction that produces `enter_studio` is the `dorm` branch (`src/gameplay/interactions.js:507`). `enterStudio()` then renders whichever tier is in global `startup.hqTier`, without checking the entry building (`src/main.js:192-203,273-310`). Consequently, Polytechnická dílna and Vector Space can never be entered through NTK; after an upgrade, the dorm magically becomes those venues.

The tier test does not exercise the contracted entrance: it calls `setHqTier(t)` followed directly by the `enterStudio(true)` QA hook (`tests/verify-studio-tiers.mjs:112-114`).

**Focused probe run:** for both `hqTier=2` and `hqTier=3`, real dispatch produced `ntkResult="event"`, `ntkHasMinigame="finals_week"`, and `dormResult="enter_studio"`.

**Falsification test:** with tier 2 and then tier 3 unlocked, teleport to NTK's real door and interact. The contracted implementation must enter the corresponding HQ, not open a study event; interacting at the dorm must not silently substitute for those venue entrances.

### 2. [C] A valid demo-day-ready state can open the wrong pitch instead of the CIIRC finale

**Spec:** “With `demoDayReady`, interacting at `ciirc` opens the CIIRC demo pitch” (`t5-content-bible.md:116`). No additional skill requirement appears in the m5 conditions (`t5-content-bible.md:108-116`; issue #7).

**Evidence / failure:** CIIRC correctly produces `pitch_demo` when `demoDayReady` (`src/gameplay/interactions.js:631-650`), and main requests `skydeck_demo_pitch` (`src/main.js:997-999`). However, that pitch still has `requiresSkill: 'angel_pitch'` (`src/gameplay/startup.js:588`). The generic guard silently changes the pitch to `local_shop_pitch` whenever the player lacks that optional two-step skill (`src/main.js:536-539`). A player can therefore satisfy every m5 requirement, interact at CIIRC, and receive an ordinary local-shop pitch rather than the specified finale pitch.

The green finale fixture masks this state by explicitly unlocking `pitch_charm` and `angel_pitch` before the second CIIRC interaction (`tests/verify-finale-smoke.mjs:181-184`).

**Falsification test:** reach legitimate `demoDayReady=true` with `startup.skills=[]`, then interact at CIIRC. `openPitchChallenge('skydeck_demo_pitch')` must remain the CIIRC pitch. Any assertion that it returns/opens `local_shop_pitch` reproduces this finding.

### 3. [I] “Fast travel” increments statistics but never travels to the frozen destination

**Spec:** the frozen metro destination is `kulatak_plaza` tile `[77,82]`, and the two tram destinations point to each other (`docs/contract/world-contract.json:5220-5264`). The bible repeats the metro through-destination and tram hop (`t5-content-bible.md:334,410`).

**Evidence / failure:** `executeTransitTrip()` advances time, vibe/spirit, and `transitTrips`, then shows a toast, but never moves the player or returns a destination tile (`src/gameplay/interactions.js:982-1009`). The main-loop `transit_station` branch likewise only surfaces quest feedback and a toast (`src/main.js:1025-1033`). No runtime code reads `contract.transit_destinations[*].to`. Q3 can consequently turn green while the player remains at the origin.

**Focused probe run:** metro interaction at player tile `[68,77]` returned `type="transit_station"`, incremented `transitTrips` to 1 and time to 575, but left the player at `[68,77]`; the contract target remained `[77,82]`. A `setPosition()` trap was not called.

**Falsification test:** interact at each of the three transit nodes and compare player position before/after. Passing requires arrival at the contract's `to.tile` (or a documented reachable door at the named `to.id`), not merely a counter/toast change.

### 4. [I] Czech/English parity is key-deep, not content-deep; live Czech UI still renders English and Berkeley copy

**Spec:** bilingual text with Czech default (`docs/specs/2026-12-03-dejvice-valley-design.md:26-27`), live bilingual title/HUD/NPC/item acceptance (`docs/specs/2026-12-03-dejvice-valley-design.md:271-274`), and issue #7's full-item/bilingual/no-Berkeley requirements.

**Evidence / failure:**
- All 40 building and all 8 landmark descriptions have no Czech description/key in the contract. Map assembly copies English `art_notes`/`notes` into one `description` (`src/world/mapData.js:76,97`); `locDescription()` returns that same value in Czech mode (`src/nameAdapters.js:37-40`), and the map tooltip renders it (`src/ui/worldMap.js:578-585`). Thus Czech map hover descriptions are English across the whole world.
- Blueprint/craft UI renders raw `bp.name` and `bp.tagline` (`src/ui/dialogue.js:1148-1151,1283-1284`) from unkeyed English data. One live example is “Your signature SkyDeck flagship creation” (`src/gameplay/startup.js:243-244`), despite the Dejvice re-theme requirement.
- HUD tooltip behavior strings are raw English in Czech mode: `[B] Toggle Scooter` and `Click again to enjoy` (`src/ui/hud.js:1201-1205`). The starter `scooter_pass` has `nameKey` but no `descriptionKey`, and its English description is live catalog data (`src/gameplay/state.js:38-51`).
- Czech locale values still include `Founder Flow`, `+{credits} Credits`, `THERMAL BOOST!`, `Capture the Flag (5v5)`, `Skill Tree`, and `JUKE SPIN!` (`locales/cs.js:100,285,297,1174,1186,1213`).

The supplied green `check:i18n` establishes locale key equality and selected literal patterns; it does not establish equivalent Czech/English content for JSON-driven descriptions, object fields, or strings accumulated in arrays.

**Falsification test:** in CS mode, hover any building on the world map, inspect a craft blueprint and the mobility hotbar tooltip, and trigger the listed locale strings. Passing requires natural Czech with no English/Berkeley remnants, and the equivalent EN view must carry the corresponding English content.

### 5. [I] The T7 natural-Czech bar is still violated, including a reversed gift message

**Spec:** the final acceptance gates require a native-Czech flavor spot-check (`docs/specs/2026-12-03-dejvice-valley-design.md:275`), and issue #7 closes only on the T7 natural-Czech rewrite standard.

**Evidence / failure:**
- The m5 story contains the misspelling “větší publium” (should be “publikum”) (`locales/cs.js:786`).
- A favorite-food reaction contains “Učinil jsi mi tento den skvělým!”, a direct machine-English construction, and “je to tolik důležité!” is similarly unnatural (`src/gameplay/interactions.js:1085,1089`).
- The ordinary gift toast says “Získal [item] od [NPC]” — “Received [item] from [NPC]” — when the player has just given the NPC the item; this reverses the event as well as omitting an explicit subject (`src/gameplay/interactions.js:1102-1103`).
- The Technická menza description says “pro lidi, kteří stavějí, nepočítají,” leaving the second clause without a sensible object/contrast (`locales/cs.js:963`; same fallback in `src/gameplay/state.js:124`).

**Falsification test:** trigger the m5 beat and each gift response with grammatically varying item names, and open the Technická menza item details. Passing requires a native-Czech rewrite that preserves actual action direction and works with item-name inflection rather than template substitution.

### 6. [M] Hotel International's live location copy contradicts both the contract and cited OSM record

**Spec:** the no-untraceable-facts rule and frozen contract place Hotel International in `podbaba` at Koulova (`docs/contract/world-contract.json:765-788`). The cited OSM `way/25550853` in `docs/research/osm/extract-buildings.json` tags it `addr:street=Koulova`, `addr:housenumber=15`.

**Evidence / failure:** the partner record calls its neighborhood `Štvanice` (`src/gameplay/startup.js:681-689`), and the live shop subtitle is `Štvanice · Lobby restaurace` / `Štvanice · Lobby Restaurant` (`locales/cs.js:1030`; `locales/en.js:1029`).

**Falsification test:** open the Hotel International shop in both languages and compare its district with the contract and the cited OSM address. Passing removes/replaces the unsupported Štvanice claim consistently in raw fallbacks and both locales.

## Verified areas without an additional finding

- **Frozen geometry/runtime linkage:** `src/world/sliceData.js:5-7` directly imports `docs/contract/world-contract.json`; `src/world/mapData.js:64-99` builds the 40 buildings and 8 landmarks from those records rather than maintaining a second coordinate table. No coordinate-registry drift was found. The supplied 17/17 contract result was not re-run.
- **Rival/content payload:** Vojtěch Král/Shipnul.to, the contract rival tile, waitlist migration/cap/post-finale stop, all seven quest definitions, seven story beats, five milestone ids, and the eight-contract-partner set are present (`src/entities/roster.js:55-102`; `src/gameplay/startup.js:725-1005,1027-1031,2133-2136`; `src/gameplay/quests.js:9-91`). Findings above concern reachability, travel, and language fidelity, not absence of these records.
- **Wave/roster/scope:** 40 buildings, 20 contract NPC slots plus the separate rival, all six mobility ids (`walk/scooter/bike/pogo/glider/spider`), and the four contract minigame dispatch surfaces are present. No silently missing wave-A/wave-B id was found.
- **QA artifacts:** `artifacts/qa/` contains non-empty day/night PNGs for all 40 buildings (80 observed files). Controller-reported console/battery results were not independently rerun.
- **OSM spot-check (10 buildings):** NTK, FEL, FIT, CIIRC, Dejvická kolej, Masarykova kolej, Hotel International, Dejvická metro, Stará čistírna odpadních vod, and ÚOCHB AV ČR. Their cited OSM way/node records were located in the committed raw Overpass extracts and matched the claimed identities/core tags. FEL's separate POI and T2 way were both present. Provenance SHA-256 values in the contract match the current `tile-coords.json`, `dejvice-landmarks.json`, `wave-a.json`, and `wave-b.json` bytes. The live Hotel district drift is isolated as finding 6.
- **Issue coverage:** #2–#6 and #10 have no additional blocker in the reviewed surfaces; #7–#9 are implicated by findings 1–5 above. This does not re-certify the supplied test gates.

## Verdict

Two Critical gameplay/spec divergences, three Important content/parity divergences, and one Minor factual drift remain. SPEC acceptance cannot pass on green structural gates alone.

VERDICT: SPEC FAIL

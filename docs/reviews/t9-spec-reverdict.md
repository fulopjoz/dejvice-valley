# T9 SPEC-axis re-verdict — 82ff90e..7825ac0

READ-ONLY follow-up. No supplied gate was re-run. Focused source inspection and one in-memory NTK progression probe were used. The fix wave resolves several original findings, but does not reach SPEC PASS.

## Remaining findings

### N1. [C] The HQ entrance fix makes NTK's required study/minigame permanently inaccessible after tier 2

**Spec:** `zapoctovy_tyzden` requires `study_ntk` and a `finals_week` win at venue `ntk` (`.superpowers/sdd/2026-12-03-dejvice-valley-design/t5-content-bible.md:342-351`; `src/gameplay/quests.js:52-53,298-303`). The full seven-quest chain must remain completable after any legal progression order (issue #7).

**Failure introduced by the venue fix:** every library interaction at `hqTier >= 2` immediately returns `enter_studio`, before study rewards, the study event, or its `minigameOption` (`src/gameplay/interactions.js:370-424`). Main can launch `finals_week` from that returned study option with `res.id` as the NTK venue (`src/main.js:1066-1078`); the other generic lobby route uses venue `arena` (`src/main.js:405,496`) and cannot complete the NTK quest step. The studio itself has no alternate study/seat-hunt action.

A legal sequence therefore soft-locks Q4: refine a product and attend a class first (m3 → tier 2), then visit NTK for the first study/seat hunt. NTK now offers only the HQ entrance forever.

**Focused probe run:** with `productsRefined=1` and `classesAttended=1`, milestone evaluation produced `hqTier=2` / `m3_lab_stacks`; real NTK interaction then returned `{type:"enter_studio", minigameOption:null}`, `studySessions=0`, and both Q4 steps still false.

**Falsification test:** use that legal progression order without QA state edits. Passing requires NTK to offer both its contracted tier-2/3 entrance and study/Zápočtový týden access (for example via an interaction choice), and Q4 must complete with `venue="ntk"`.

### N2. [I] Blueprint localization is only wired at selection/start-build; lifecycle and product UI still render raw English

**Original finding partially fixed:** map descriptions now have 48 corresponding CS/EN `map.desc.<id>` keys and `descKey`s, and workbench/start-build uses `blueprintName`/`blueprintTagline`.

**Remaining evidence:** `BLUEPRINTS` still stores raw English product names/short names, e.g. `golden_carillon.shortName = "Tram Bell"` (`src/gameplay/startup.js:231-244`). Those raw values still reach:
- build-start floating text via `res.blueprint.shortName` (`src/main.js:695`);
- tinker/harvest toasts via `bp.shortName` (`src/gameplay/startup.js:1721-1722,1744,1766`);
- migrated/refined products via `name`/`shortName` copied directly from `bp` (`src/gameplay/startup.js:1099,1129`);
- refiner-ready and booth/product rows via `prod.name || bp.name` (`src/ui/dialogue.js:1444,1519,1691`).

The newly added `blueprint.<id>.*` locale keys do not localize these surfaces, so the default-Czech craft → refine → sell loop still emits English. This is the same full-item/bilingual requirement as original finding 4 and issue #7.

**Falsification test:** in CS, start/tinker/harvest a blueprint and inspect its refiner-ready row, product inventory, booth sale row, and floating/toast text. Passing requires every surface to resolve through the same keyed adapter, not just the blueprint picker.

### N3. [I] One explicitly cited machine-Czech gift reaction remains live

**Spec:** the native-Czech flavor gate (`docs/specs/2026-12-03-dejvice-valley-design.md:275`) and original finding 5.

**Evidence:** favorite-food and toast paths were repaired, and `itemName`'s scope is fixed. But the ordinary non-favorite reaction is unchanged: `Děkuji — je to tolik důležité!` (`src/gameplay/interactions.js:795`). This is a direct calque of “that is so thoughtful,” not natural Czech, and it is the common branch for ordinary gifts.

**Falsification test:** give an ordinary consumable to an NPC whose favorite does not match. Passing replaces this exact live reaction with natural Czech; checking only favorite/leveled-up branches does not cover it.

### N4. [M] Hotel's street name is still misspelled in both locale files

The Štvanice drift is removed, and raw fallbacks now say `Koulova` (`src/gameplay/interactions.js:131`; `src/gameplay/startup.js:717`). However, both actual locale subtitles say `Koulová` with a long final vowel (`locales/cs.js:1078`; `locales/en.js:1077`), while the contract and research address and cited OSM record all say `Koulova` (`docs/research/dejvice-landmarks.json:310`; `docs/contract/world-contract.json:788`; OSM way/25550853 `addr:street`).

**Falsification test:** display the Hotel shop in CS and EN and compare byte-for-byte with the sourced street name `Koulova`.

## Confirmed resolved

- **Original Critical 1's venue assignment itself:** NKT at tier ≥2 returns `enter_studio`, dorm entry is tier-1-only. N1 is the resulting dual-use regression, not a repetition of the old venue complaint.
- **Original Critical 2:** the pitch guard now shows the prerequisite and returns false rather than silently substituting `local_shop_pitch` (`src/main.js:520-539`).
- **Original Important 3:** both transit result paths now call `teleportToTransitTarget`, which reads the frozen `contract.transit_destinations[*].to.tile` before the toast (`src/main.js:903-917,1040-1043,1354-1361`).
- **Original Important 4's descriptions and cited literal values:** all 48 map descriptions have both locale values; the original `publium`, favorite-reaction/reference scoping, gift-direction, and menza-copy examples named in the fix note were verified changed except for the ordinary reaction isolated in N3.

Two original findings therefore remain only partially fixed, and the venue fix introduces a Critical quest-chain regression. Green structural and curated-path suites do not cover these states.

VERDICT: SPEC FAIL

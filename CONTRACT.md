# Berkeley Valley — Swarm Integration Contract (`CONTRACT.md`)

> Single source of truth for map coordinates, building/landmark IDs, tile layers, and ES module boundaries across `architect`, `pixel-world`, `characters`, `gameplay-audio`, `ui-stardew`, and `verifier`.

---

## 1. World Dimensions & Coordinate System

- `TILE_SIZE = 16` logical pixels per tile
- `MAP_W = 160`, `MAP_H = 112` → `WORLD_W = 2560`, `WORLD_H = 1792` logical pixels
- `DEFAULT_ZOOM = 3` (~26.7 × 15 tiles visible at 1280×720, authentic Stardew scale; allowed zoom range `2..4`)
- Tile `(tx, ty)` maps to world pixel center `((tx + 0.5) * 16, (ty + 0.5) * 16)`
- **Player Spawn:** `spawnTile = { x: 78, y: 76, dir: 'up' }` — standing on Upper Sproul Plaza facing NORTH directly through **Sather Gate** (`x: 75..81, y: 74..75, passUnder: true`) spanning **Strawberry Creek Bridge** (`y: 72..73`) toward Wheeler Hall, Doe Library, Memorial Glade, and Sather Tower (The Campanile).

---

## 2. Config Exports (`src/config.js`)

Exports: `TILE_SIZE`, `MAP_W`, `MAP_H`, `WORLD_W`, `WORLD_H`, `DEFAULT_ZOOM`, `TILE_TYPES`, `ZONES`, `WEATHER_TYPES`, `PALETTE_TOKENS`

- `TILE_TYPES.GROUND`: `GRASS=0, GRASS_LUSH=1, GRASS_CLOVER=2, HILL_GRASS=3, STADIUM_TURF=4, SOIL=5`
- `TILE_TYPES.PATH`: `NONE=0, DIRT_PATH=1, COBBLE=2, BRICK_PLAZA=3, GRANITE_PLAZA=4, ASPHALT=5, SIDEWALK=6, CROSSWALK_H=7, CROSSWALK_V=8, BRIDGE=9, STAIRS=10`
- `TILE_TYPES.WATER`: `NONE=0, CREEK=1, FOUNTAIN=2, POOL=3`
- `TILE_TYPES.DECOR`: `NONE=0, POPPY_PATCH=1, WILDFLOWER=2, PEBBLES=3, CLOVER=4, FALL_LEAVES=5, SHADE_FERN=6`
- `ZONES`: `downtown`, `west_campus`, `central_campus`, `faculty_glade`, `sproul`, `northside`, `east_hills`, `southside`
- `WEATHER_TYPES`: `['sunny', 'fog', 'drizzle', 'golden']`

---

## 3. World Map Exports (`src/world/mapData.js`)

`createWorldMap()` returns:
```js
{
  width, height, tileSize,
  ground, paths, water, decor, collision, elevation, // Uint8Array(MAP_W * MAP_H)
  buildings,   // Array<BuildingDef> (36 architectural buildings/structures)
  landmarks,   // Array<LandmarkDef> (9 micro-landmarks / scenic plazas)
  props,       // Array<{ type, tx, ty, solid, lightRadius?, lightColor?, variant? }>
  zones,       // ZONES object
  spawnTile,   // { x: 78, y: 76, dir: 'up' }
  creekPoints, // Array<{ x, y }> east->west centerline in tile coords
  getZoneAt(tx, ty),
  isBlocked(px, py, radius = 5), // pixel coordinates
  isTileBlocked(tx, ty),
  getInteractableNear(px, py, dir, maxDist = 30), // returns { kind:'building'|'landmark', id, data, dist, x, y } | null
  getLocationById(id), // looks up building or landmark by id
  getTileAt(tx, ty),
  findNearestWalkableTile(tx, ty),
}
```

### Canonical Building IDs (`worldMap.buildings` — 36 total)

| ID | Name | Zone | Category | Footprint `(tx, ty, w, h)` | `doorTile` | Notes |
|---|---|---|---|---|---|---|
| `asha_tea` | Asha Tea House | `downtown` | `shop` | `(7, 31, 6, 5)` | `(10, 36)` | Boba/matcha shop |
| `marugame_udon` | Marugame Udon | `downtown` | `shop` | `(21, 31, 7, 5)` | `(24, 36)` | Udon & tempura shop |
| `bart_plaza` | Downtown Berkeley BART | `downtown` | `transit` | `(6, 48, 8, 5)` | `(10, 53)` | Transit hub (Berkeley Bowl / Cheese Board) |
| `heytea` | HEYTEA | `downtown` | `shop` | `(21, 45, 6, 5)` | `(24, 50)` | Fruit tea & cheese foam |
| `jupiter` | Jupiter | `downtown` | `shop` | `(21, 60, 8, 6)` | `(24, 66)` | Beer garden, wood-fired pizza, fire pits |
| `sliver_downtown` | Sliver Pizzeria | `downtown` | `shop` | `(7, 65, 6, 5)` | `(10, 70)` | Daily sourdough pizza + green sauce |
| `vlsb` | Valley Life Sciences Building | `west_campus` | `academic` | `(41, 32, 11, 7)` | `(46, 39)` | Bio class + T. rex glass atrium |
| `rsf_haas_pavilion` | RSF & Haas Pavilion | `west_campus` | `athletics` | `(37, 71, 11, 7)` | `(42, 78)` | Campus gym & Cal hoops |
| `cv_starr` | C.V. Starr East Asian Library | `central_campus` | `library` | `(72, 22, 10, 6)` | `(77, 28)` | Study spot, bronze lattice |
| `moffitt_fsm` | Moffitt Library & FSM Café | `central_campus` | `library` | `(55, 37, 9, 7)` | `(64, 41)` | Study + sunny FSM Café patio |
| `doe_library` | Doe Memorial Library | `central_campus` | `library` | `(71, 51, 12, 7)` | `(77, 50)` | Grand Beaux-Arts library facing Glade |
| `south_hall` | South Hall | `central_campus` | `landmark` | `(86, 52, 7, 6)` | `(89, 58)` | 1873 red-brick Victorian hall |
| `campanile` | Sather Tower (The Campanile) | `central_campus` | `landmark` | `(95, 45, 5, 6)` | `(97, 51)` | 307-ft granite tower + carillon |
| `wheeler_hall` | Wheeler Hall | `central_campus` | `academic` | `(81, 62, 10, 6)` | `(85, 68)` | Lecture hall north of Sather Gate |
| `hearst_mining` | Hearst Memorial Mining Bldg | `central_campus` | `landmark` | `(101, 26, 11, 6)` | `(106, 32)` | Arches + Mining Circle (`x:103..109,y:33..37`) |
| `physics_hall` | Physics Hall | `central_campus` | `academic` | `(105, 41, 9, 6)` | `(109, 47)` | Oppenheimer Nobel lecture Easter egg |
| `faculty_club` | The Faculty Club | `faculty_glade` | `landmark` | `(105, 59, 8, 5)` | `(108, 64)` | Historic brown-shingle redwood lodge |
| `sather_gate` | Sather Gate | `sproul` | `landmark` | `(75, 74, 7, 2)` | `(78, 75)` | `passUnder: true`, pillars only at x=75 & x=81 |
| `mlk_union` | MLK Jr. Student Union | `sproul` | `landmark` | `(61, 77, 9, 6)` | `(70, 80)` | West Sproul terrace |
| `sproul_hall` | Sproul Hall | `sproul` | `landmark` | `(86, 77, 9, 7)` | `(85, 80)` | East Sproul Free Speech steps |
| `lavals_pizza` | La Val's Pizza | `northside` | `shop` | `(67, 8, 7, 5)` | `(70, 13)` | Historic 1951 Northside pizza |
| `northside_cafe` | Northside Café | `northside` | `shop` | `(79, 8, 7, 5)` | `(82, 13)` | Breakfast burritos & coffee |
| `soda_cory_jacobs` | Soda / Cory / Jacobs Hall | `northside` | `academic` | `(91, 9, 12, 6)` | `(96, 15)` | EECS / CS 61A engineering hub |
| `foothill_dorm` | Foothill Student Housing | `northside` | `dorm` | `(126, 10, 11, 6)` | `(131, 16)` | Brown-shingle hillside dorms |
| `greek_theatre` | Hearst Greek Theatre | `east_hills` | `event` | `(126, 27, 13, 10)` | `(125, 32)` | Semi-circular amphitheater + shows |
| `haas_business` | Haas School of Business | `east_hills` | `academic` | `(120, 48, 10, 8)` | `(124, 56)` | Courtyard complex |
| `memorial_stadium` | California Memorial Stadium | `east_hills` | `event` | `(133, 48, 20, 16)` | `(132, 56)` | Football bowl + CAL endzones + scoreboard |
| `chicha_san_chen` | Chicha San Chen | `southside` | `shop` | `(66, 88, 6, 4)` | `(69, 92)` | Taiwanese teapresso boba |
| `gypsys` | Gypsy's Trattoria Italiana | `southside` | `shop` | `(81, 88, 6, 5)` | `(84, 93)` | Legendary Durant Ave pasta |
| `top_dog` | Top Dog | `southside` | `shop` | `(89, 88, 6, 5)` | `(92, 93)` | Iconic 1966 Durant Ave hot dog stand |
| `caffe_strada` | Caffe Strada | `southside` | `shop` | `(103, 88, 7, 5)` | `(106, 93)` | Ivy pergola coffeehouse |
| `unit3_dorm` | Unit 3 Residence Hall | `southside` | `dorm` | `(51, 97, 8, 6)` | `(55, 103)` | Southside dorm |
| `blackwell_dorm` | Blackwell Hall | `southside` | `dorm` | `(61, 97, 7, 6)` | `(64, 103)` | Modern Durant dorm |
| `mezzo` | Mezzo | `southside` | `shop` | `(69, 97, 6, 5)` | `(72, 102)` | Telegraph massive salads & sandwiches |
| `unit1_dorm` | Unit 1 Residence Hall | `southside` | `dorm` | `(98, 97, 9, 6)` | `(102, 103)` | Classic Southside dorm |
| `unit2_dorm` | Unit 2 Residence Hall | `southside` | `dorm` | `(112, 97, 9, 6)` | `(116, 103)` | Southside dorm towers |

### Canonical Micro-Landmark IDs (`worldMap.landmarks` — 9 total)

| ID | Name | Zone | Tile `(tx, ty, w, h)` | `doorTile` | Notes |
|---|---|---|---|---|---|
| `uc_seal` | The Bronze UC Seal | `central_campus` | `(79, 48, 2, 2)` | `(80, 49)` | `walkable: true`, `triggerOnStep: true` (GPA curse!) |
| `four_oh_ball` | The 4.0 Ball | `central_campus` | `(98, 56, 2, 2)` | `(98, 58)` | `solid: true`, lifts UC Seal curse + blessing |
| `ludwigs_fountain` | Ludwig's Fountain | `sproul` | `(71, 81, 3, 3)` | `(74, 82)` | `solid: true`, animated water jets |
| `founders_rock` | Founders' Rock | `northside` | `(118, 16, 4, 3)` | `(119, 19)` | `solid: true`, 1860 boulder |
| `nl_parking` | Nobel Laureate ("NL") Parking | `central_campus` | `(105, 49, 5, 2)` | `(107, 50)` | `walkable: true`, painted NL bays |
| `big_c_hill` | The Big "C" (Charter Hill) | `east_hills` | `(146, 22, 5, 4)` | `(148, 26)` | Golden hillside concrete C overlook |
| `memorial_glade` | Memorial Glade | `central_campus` | `(79, 39, 2, 2)` | `(80, 40)` | `walkable: true`, glade heart / graduation banner |
| `eucalyptus_grove` | Eucalyptus Grove & West Crescent | `west_campus` | `(46, 51, 2, 2)` | `(46, 53)` | Trail plaque amidst towering eucalyptus |
| `faculty_glade` | Faculty Glade | `faculty_glade` | `(99, 63, 2, 2)` | `(100, 65)` | Redwood meadow creek plaque |

### Canonical Prop Types (`worldMap.props`)
- Trees: `tree_oak`, `tree_eucalyptus`, `tree_redwood`, `tree_plane`
- Flora: `poppies`, `lavender`, `bush`, `flower_bed`
- Campus & Town: `lamppost` (`lightRadius: 76`), `firepit` (`lightRadius: 88`), `canopy_blue`, `canopy_gold`, `bench`, `picnic_blanket` (`solid: false`), `bike_rack`, `signpost`, `cafe_table`

---

## 4. Key Walkable Road Corridors & Bridges (for NPC Placement & Pathing)

- **Shattuck Ave:** `x = 16..18, y = 24..84`
- **Oxford St:** `x = 32..34, y = 20..88`
- **University Ave:** `y = 39..41, x = 5..35`
- **Center St / West Crescent Gateway:** `y = 55..57, x = 5..46`
- **Bancroft Way:** `y = 85..86, x = 42..120` (connects to Downtown `y = 79..80` via RSF corner)
- **Durant Ave:** `y = 94..95, x = 48..118`
- **Haste St:** `y = 104..105, x = 48..122`
- **Telegraph Ave:** `x = 76..78, y = 85..107`
- **Hearst Ave:** `y = 17..19, x = 42..135`
- **Euclid Ave:** `x = 75..77, y = 4..18`
- **Gayley Rd / Piedmont Ave:** `x = 117..119, y = 18..88`
- **Sather Road / Sproul Promenade:** `x = 76..80, y = 58..85` (passes directly under `sather_gate` at `y = 74..75` & over bridge at `y = 72..73`)
- **Strawberry Creek Bridges (all 100% walkable!):**
  1. West Crescent Bridge: `x = 40..44, y = 54..58`
  2. Eucalyptus Grove Footbridge: `x = 52..56, y = 61..65`
  3. Sather Gate Bridge: `x = 75..81, y = 71..74`
  4. Faculty Glade Bridge: `x = 102..106, y = 66..70`
  5. Haas Creek Bridge: `x = 114..118, y = 64..68`

---

## 5. Module Interface Expectations

### `src/art/renderer.js` (`pixel-world`)
- `createRenderer(canvas, worldMap)` → `{ resize(), render(dt, renderState, renderables, camera) }`
- `renderState`: `{ gameState, player, wildlife, nearbyInteractable, time, timeOfDayInfo, weather }`
- `renderables`: array of `{ y, sortOffset?, draw(ctx, time, nightFactor) }` where `ctx` is already camera-transformed to world pixel coordinates.

### `src/entities/*` (`characters`)
- `spriteGen.js`: `renderPortraitToCanvas(canvas, appearance, mood)`, `PLAYER_PRESETS` (optional, or accept appearance obj)
- `player.js`: `createPlayer(worldMap, gameState)` → `{ x, y, tx, ty, dir, frame, moving, ridingBike, heldItem, update(dt, input, worldMap, gameState, audio), getFacingTile(), setPosition(tx, ty), setAppearance?(app), getRenderable() }`
- `roster.js`: `BERKELEY_ROSTER` (50 characters with valid walkable `homeTile: {x, y}`)
- `npcSystem.js`: `createNpcSystem(worldMap, gameState)` → `{ npcs, update(dt, worldMap, player, gameState, audio), getNearestNpc(px, py, maxDist), startTagGame(npc), getActiveTag(), getRenderables() }`
- `oskiAndWildlife.js`: `createWildlifeSystem(worldMap)` → `{ oski, squirrels, turkeys, falcons, update(dt, worldMap, player, gameState), getOskiDistance(px, py), getNearestOski(px, py, maxDist), interactOski(gameState), getRenderables(), getSkyRenderables() }`

### `src/gameplay/*` & `src/audio/*` (`gameplay-audio`)
- `state.js`: `ITEM_CATALOG`, `createGameState()`, `saveGameState(state)`, `loadGameState()`, `advanceClock(state, dt)`, `getTimeOfDayInfo(state)`, `addItem(state, itemId, qty)`, `consumeItem(state, slotIndex)`, `discoverLandmark(state, landmarkId)`, `addFriendship(state, npcId, amount)`, `advanceToNextMorning(state)`
- `interactions.js`: `SHOP_MENUS`, `TRANSIT_DESTINATIONS`, `handleWorldInteraction(target, gameState, player, audio)`, `executeShopPurchase(gameState, itemId, audio)`, `executeTransitTrip(gameState, destId, audio)`, `executeGiftNpc(gameState, npc, slotIndex, audio)`
- `quests.js`: `QUEST_DEFINITIONS`, `initQuests(gameState)`, `checkQuestProgress(gameState, eventType, payload)`, `getActiveQuests(gameState)`, `getCompletedQuests(gameState)`
- `soundEngine.js`: `createSoundEngine()` → `{ unlock(), setMuted(m), isMuted(), updateAmbient(phase, weather, nearCreek), playFootstep(tileType), playBlip(pitch), playClick(), playPickup(), playPurchase(), playQuestComplete(), playCarillonChime(hour), playOskiFanfare(), playCurseChime(), playBlessingChime(), playScooterBell(), playTagBeep() }`

### `src/ui/*` (`ui-stardew`)
- `titleScreen.js`: `createTitleScreen(container, callbacks)` → `{ show(), hide(), isVisible() }`
  - `callbacks`: `{ onStartStory(name, appearance), onStartFreeExplore(name, appearance), onContinue(), hasSave() }`
- `hud.js`: `createHud(container, callbacks)` → `{ update(gameState, player, wildlife, worldMap), showZoneBanner(name, subtitle), showToast(text, icon), showFloatingText(screenX, screenY, text, color), setPhotoMode(on) }`
  - `callbacks`: `{ onSelectSlot(idx), onUseSlot(idx), onToggleMap(), onToggleJournal(), onToggleMute(), onTogglePhoto(), onToggleScooter(), onCycleWeather(), onMobileMove(dx, dy), onMobileInteract() }`
- `dialogue.js`: `createDialogueUI(container, callbacks)` → `{ openNpcDialogue(npc, gameState), openShopModal(shopData, gameState), openTransitModal(destinations, gameState), openInfoBox(title, body, opts), close(), isOpen() }`
  - `callbacks`: `{ onChat(npc), onGift(npc), onStartTag(npc), onBuyItem(itemId), onTransitTrip(destId), onSleepConfirm(), onClose() }`
- `worldMap.js`: `createWorldMapUI(container, worldMap, callbacks)` → `{ open(gameState, player, wildlife), close(), toggle(gameState, player, wildlife), isOpen() }`
  - `callbacks`: `{ onFastTravel(locationId), onClose() }`
- `journalAndDiploma.js`: `createJournalAndDiplomaUI(container, worldMap, callbacks)` → `{ openJournal(gameState, tab), openSleepSummary(summaryData, onContinue), openDiploma(gameState), close(), isOpen() }`
  - `callbacks`: `{ onClose(), onLocateNpc(npc) }`

### Debug QA Hook (`window.__BERKELEY_VALLEY__`)
Exposed by `src/main.js` for `verifier`:
- `startGame(mode, studentName)`
- `teleport(locationIdOrTx, ty)`
- `setTime(minutes)` / `setWeather(weather)` / `setZoom(z)`
- `interact()` / `toggleScooter()` / `togglePhotoMode(on)`
- `openNpcDialogue(npcId)` / `openShop(shopId)` / `openMap()` / `openJournal(tab)` / `openDiploma()` / `closeModals()`
- `getState()`


---

## 6. Founder Storyline, Startup Craft & Walkable Studio Interior Contract ("From Sproul Table to SkyDeck")

> Appended for the Haas × Engineering Founder Storyline, Pure Startup Craft loop (NO plant farming), and 3-Tier Walkable Cozy Stardew Interior Startup HQ.

### 6.1 New Overworld Landmarks (`src/world/mapData.js`)

| ID | Name | Zone | Footprint `(tx, ty, w, h)` | `doorTile` | Notes |
|---|---|---|---|---|---|
| `sproul_booth` | Your Sproul Launch Booth | `sproul` | `(76, 78, 2, 1)` | `(77, 79)` | `category: 'startup'`, upgradable Tier 1→2→3 pixel booth right on Upper Sproul Plaza! 0 overlaps, >=2.8 tiles clear of all Sproul NPCs. |
| `skydeck_hq` | Berkeley SkyDeck HQ | `downtown` | `(14, 49, 1, 1)` | `(14, 50)` | `category: 'startup'`, Downtown Berkeley BART Plaza entrance sign to step inside your Studio HQ (plus all 5 Dorms also open Studio HQ / Sleep menu!). |

**Rival Spawn Tile (`characters`):**
- `chadwick-vance` (**Chadwick Vance**, BlitzScale / Sand Hill Road Patagonia Vest rival): `homeTile: { x: 79, y: 80 }` on Upper Sproul Plaza (verified open, 0 overlaps, clear of `sproul_booth` & all existing NPCs).

### 6.2 Walkable Cozy Studio Interior (`src/world/studioInterior.js`)

Exports `createStudioInterior(tier = 1)` returning:
```js
{
  tier,           // 1 = Dorm Desk, 2 = Jacobs Makerspace Studio, 3 = Downtown SkyDeck Penthouse HQ
  tierName,       // 'Cozy Dorm Desk' | 'Jacobs Makerspace Studio' | 'Downtown SkyDeck Penthouse HQ'
  width: 22,
  height: 16,
  tileSize: 16,   // 352 x 256 logical px
  spawnTile: { x: 11, y: 13, dir: 'up' },
  exitTile: { x: 11, y: 14 },
  stations,       // Array<InteriorStation>
  isBlocked(px, py, radius = 4.2),
  isTileBlocked(tx, ty),
  getTileAt(tx, ty),
  findNearestWalkableTile(tx, ty),
  getInteractableNear(px, py, dir = 'down', maxDist = 28),
  getStationById(id),
}
```

**Canonical Interior Station IDs (`22×16` grid):**
- `studio_exit`: `tx: 10, ty: 14, w: 3, h: 1`, `doorTile: { x: 11, y: 14 }`, `solid: false`, `unlockTier: 1` (also triggers exit when stepping onto `y >= 14 && x >= 10 && x <= 12` facing down or pressing `[E]`!)
- `studio_bed`: `tx: 2, ty: 3, w: 2, h: 3`, `doorTile: { x: 4, y: 5 }`, `solid: true`, `unlockTier: 1`
- `station_milestone_board`: `tx: 10, ty: 2, w: 3, h: 1`, `doorTile: { x: 11, y: 3 }`, `solid: false`, `unlockTier: 1`
- `bench_0`..`bench_8` (`kind: 'workbench'`, `w: 2, h: 1`, `slotIndex: 0..8`):
  - Tier 1 (`unlockTier: 1`): `bench_0` `(6,6)` door `(6,7)`, `bench_1` `(9,6)` door `(9,7)`, `bench_2` `(12,6)` door `(12,7)`
  - Tier 2 (`unlockTier: 2`): `bench_3` `(6,9)` door `(6,10)`, `bench_4` `(9,9)` door `(9,10)`, `bench_5` `(12,9)` door `(12,10)`
  - Tier 3 (`unlockTier: 3`): `bench_6` `(15,6)` door `(15,7)`, `bench_7` `(15,9)` door `(15,10)`, `bench_8` `(18,6)` door `(18,7)`
- `station_3d_printer`: `kind: 'refiner'`, `stationKind: 'printer'`, `tx: 17, ty: 4, w: 2, h: 1`, `doorTile: { x: 17, y: 5 }`, `solid: true`, `unlockTier: 1`
- `station_packaging`: `kind: 'refiner'`, `stationKind: 'packaging'`, `tx: 17, ty: 10, w: 2, h: 1`, `doorTile: { x: 17, y: 11 }`, `solid: true`, `unlockTier: 1`
- `station_sweep_bell`: `kind: 'sweep'`, `tx: 14, ty: 12, w: 1, h: 1`, `doorTile: { x: 14, y: 13 }`, `solid: true`, `unlockTier: 1` (functional once Milestone 4 unlocks `sweepUnlocked`!)

### 6.3 Startup Craft Engine (`src/gameplay/startup.js` — `gameplay-audio`)

Exports:
- `MAJORS`: `{ haas, engineering, met }`
- `BLUEPRINTS`: 8 pure startup blueprints (`riso_zine`, `boba_coaster`, `solar_lamp`, `bearmap_app`, `matcha_kit`, `squirrel_box`, `lofi_synth`, `golden_carillon`)
- `QUALITY_TIERS`: `1` Regular (`1.0×`), `2` Silver (`1.25×`), `3` Gold (`1.5×`), `4` 4.0 Quality (`2.0×`)
- `REFINERY_STATIONS`: `printer` (Jacobs 3D Printer → Polished Hardware `2.4×`), `packaging` (Haas Packaging Desk → Boxed Launch Edition `3.4×`)
- `PARTNER_SHOPS`: `top_dog`, `asha_tea`, `chicha_san_chen`, `jupiter`, `caffe_strada`, `berkeley_bowl`
- `MILESTONES`: `m1_proof`, `m2_partners`, `m3_lab_stacks`, `m4_berkeley_soul`, `m5_demo_day`
- `STORY_BEATS`: Act I intro (`intro_sather`), `m1_proof`, `m2_partners`, `m3_lab_stacks`, `m4_berkeley_soul`, `m5_demo_day`, `demo_day_finale`
- Functions:
  - `createStartupState(major = 'met', startupName = 'Golden Bear Labs')`
  - `getUnlockedBlueprints(state)` / `estimateProductValue(state, productOrBlueprintId, quality, refinedStage)`
  - `startWorkbenchProject(state, slotIdx, blueprintId)`
  - `tinkerWorkbenchSlot(state, slotIdx)`
  - `harvestWorkbenchSlot(state, slotIdx)`
  - `sweepAllWorkbenches(state)`
  - `startRefining(state, stationKind, productIdx)`
  - `collectRefined(state, stationKind)`
  - `sellAtSproulBooth(state, productIdx, nearbyNpcs)`
  - `unlockShopPartner(state, shopId)`
  - `advanceStartupMorning(state)`
  - `evaluateMilestones(state)` / `upgradeHqIfReady(state)`
  - `getStoryBeat(id)` / `getNextPendingStoryBeat(state)` / `markStoryBeatSeen(state, id)`

**Canonical `gameState.startup` Shape:**
```js
{
  major: 'haas' | 'engineering' | 'met',
  startupName: 'Golden Bear Labs',
  hqTier: 1 | 2 | 3,          // 1=Dorm Desk (3 benches), 2=Jacobs Studio (6), 3=SkyDeck Penthouse (9)
  boothTier: 1 | 2 | 3,       // Sproul Launch Booth visual tier
  totalRevenue: 0,
  valuation: 1000,            // Scales smoothly with revenue, partners, milestones & quality!
  chadwickHype: 5000,         // Rival BlitzScale hype meter
  unitsSold: 0,
  productsRefined: 0,
  todayRevenue: 0,
  todayPartnerIncome: 0,
  todayUnitsSold: 0,
  unlockedBlueprints: [...],
  workbenches: Array(9),      // null or { blueprintId, daysDone, daysRequired, tinkeredToday, quality, ready }
  refiners: {
    printer: null | { blueprintId, quality, ready, refinedStage, startedAt },
    packaging: null | { blueprintId, quality, ready, refinedStage, startedAt },
  },
  inventory: [],              // Array<{ uid, blueprintId, quality, refinedStage: 'raw'|'polished'|'boxed' }>
  partners: [],               // Array of unlocked PARTNER_SHOPS IDs
  milestonesCompleted: [],    // Array of completed milestone IDs ('m1_proof'..'m5_demo_day')
  seenStoryBeats: [],         // Array of seen story beat IDs
  autoBotUnlocked: false,     // Unlocked by m3_lab_stacks (Maya's Solar Auto-Builder Bot)
  sweepUnlocked: false,       // Unlocked by m4_berkeley_soul (One-Tap Harvest Sweep)
  demoDayReady: false,        // Unlocked by m5_demo_day
  demoDayCompleted: false,
}
```
Also `gameState.founderBuff`: `null | { name, icon, qualityBonus, speedBonus, expiresAt }`.

### 6.4 Studio Interior Renderer (`src/art/studioRenderer.js` — `pixel-world`)

- Exports `createStudioRenderer(canvas)` returning `{ resize?(), render(dt, renderState, playerRenderable, camera) }`.
- `renderState` matches `renderer.js`: `{ gameState, player, studioInterior, nearbyInteractable, time, timeOfDayInfo, weather, showHints, transitionAlpha }`.
- `renderer.js` also honors `renderState.transitionAlpha` (0..1 smooth fade curtain) and `renderState.gameState?.startup?.boothTier || 1` for `sproul_booth`!

### 6.5 Characters & Sproul Buzz (`src/entities/*` — `characters`)

- `roster.js` adds `chadwick-vance` at `{ x: 79, y: 80 }` + `founderTip`/`majorReaction` on Maya Chen, Ethan Patel, Devon Brooks, Priya Nair, Sofia Ramirez.
- `spriteGen.js` supports Chadwick Vance pixel sprite & `mood: 'smug' | 'shocked' | 'happy'` portrait.
- `npcSystem.js` exports `triggerSproulBoothBuzz(boothWorldX, boothWorldY, productName)` on the returned instance!

### 6.6 Stardew Startup UI (`src/ui/*` — `ui-stardew`)

- `titleScreen.js`: `onStartStory(name, appearance, presetIdx, major, startupName)` & `onStartFreeExplore(name, appearance, presetIdx, major, startupName)`.
- `dialogue.js` adds:
  - `openStoryBeatModal(beat, gameState, onClose)`
  - `openWorkbenchModal(slotIdx, gameState, callbacks)` — `callbacks: { onStartProject(slotIdx, blueprintId), onTinker(slotIdx), onHarvest(slotIdx), onSweepAll(), onClose() }`
  - `openRefinerModal(stationKind, gameState, callbacks)` — `callbacks: { onStartRefine(stationKind, productIdx), onCollect(stationKind), onClose() }`
  - `openSproulBoothModal(gameState, callbacks)` — `callbacks: { onSellProduct(productIdx), onClose() }`
  - `openDormEntryModal(dormName, gameState, callbacks)` — `callbacks: { onEnterStudio(), onSleep(), onClose() }`
- `journalAndDiploma.js` adds:
  - First tab `'milestones'` (`MILESTONES (5)`) + `openMilestoneBoard(gameState)`
  - Startup ledger breakdown in `openSleepSummary`
  - Major, Startup Name, Final Valuation & Shop Partners in `openDiploma`
- `hud.js`: updates with `activeScene` (`'overworld' | 'studio'`), `gameState.startup` (Major & Valuation pill, Studio HQ tier badge, Founder Flow Buff badge).

### 6.7 Extended QA Debug Hooks (`window.__BERKELEY_VALLEY__`)

Added alongside existing hooks:
- `startGame(mode, name, major, startupName)`
- `enterStudio(returnTo)` / `exitStudio()`
- `setHqTier(tier)`
- `openSproulBooth()` / `openWorkbench(slotIndex)` / `openRefiner(kind)` / `openMilestoneBoard()`
- `triggerStoryBeat(id)` / `triggerDemoDayFinale()`
- `getStartupState()`


---

## 7. Mega-Expansion Contract (`200×140` World, 73 Buildings, True-to-Life Memorial Glade, 6 Mobility Toys, Skill Tree, 4 Minigames & Online Tag/CTF)

### 7.1 Expanded Map Bounds & True-to-Life Memorial Glade (`src/config.js`, `src/world/mapData.js`)

- `MAP_W = 200`, `MAP_H = 140` (`3200 × 2240` logical pixels, `TILE_SIZE = 16`).
- **Spawn:** `spawnTile = { x: 88, y: 93, dir: 'up' }` facing NORTH under **Sather Gate** (`85..91, 91..92`, `passUnder: true`) across **Strawberry Creek Bridge** (`85..91, 88..91`).
- **True-to-Life Sweeping Memorial Glade:** `worldMap.gladeOval = { cx: 88, cy: 48, rx: 14, ry: 8 }` (`28 × 16` tiles, `x: 74..102, y: 40..56`) — **ZERO sidewalks inside the bowl!** Clean curved granite perimeter path hugs the outside. `doe_library` sits directly south at `(82, 62, w:12, h:7)` facing north across the unbroken emerald bowl, with **`uc_seal` (`87..88, 59..60`)** right on Doe's granite north landing plaza!
- **New `worldMap` helpers:**
  - `worldMap.gladeOval`: `{ cx: 88, cy: 48, rx: 14, ry: 8 }`
  - `worldMap.isBuildingTile(tx, ty)`: `true` if tile is inside a solid building footprint (Spider-Bear rooftop standing/parkour!).
  - `worldMap.isLowObstacle(px, py, radius)`: `true` for jumpable bushes/benches/Strawberry Creek (Pogo Stick hopping!).
  - `worldMap.getNearestRoofAnchor(px, py, maxDist = 280, dirVec = null)`: returns `{ x, y, landX, landY, buildingId, name, dist } | null` (Spider-Bear web-swinging!).
  - `worldMap.roofAnchors`: precomputed array of rooftop anchor points for all 73 buildings.

### 7.2 Complete 73-Building Registry (`worldMap.buildings` — 0 Overlaps, 100% BFS Walkable)

#### Downtown Berkeley & North Shattuck Gourmet Ghetto (`DOWNTOWN_BUILDERS` — 16 total: 6 existing + 10 NEW)
| ID | Name | Footprint `(tx, ty, w, h)` | `doorTile` | Status |
|---|---|---|---|---|
| `chez_panisse` | Chez Panisse | `(8, 6, 8, 6)` | `(12, 12)` | NEW |
| `cheese_board_bakery` | Cheese Board Collective | `(22, 6, 7, 6)` | `(25, 12)` | NEW |
| `cha_thai_tea` | Cha Thai Tea | `(30, 6, 6, 6)` | `(33, 12)` | NEW |
| `imm_thai` | Imm Thai Street Food | `(4, 37, 6, 5)` | `(7, 42)` | NEW |
| `asha_tea` | Asha Tea House | `(11, 37, 6, 5)` | `(14, 42)` | existing |
| `marugame_udon` | Marugame Udon | `(22, 37, 7, 5)` | `(25, 42)` | existing |
| `teaspoon` | Teaspoon | `(30, 37, 6, 5)` | `(33, 42)` | NEW |
| `bart_plaza` | Downtown Berkeley BART | `(7, 56, 8, 5)` | `(11, 61)` | existing |
| `skydeck_tower` | Berkeley SkyDeck Penthouse Tower | `(22, 48, 7, 6)` | `(25, 54)` | NEW |
| `heytea` | HEYTEA | `(22, 56, 6, 5)` | `(25, 61)` | existing |
| `bampfa` | BAMPFA (Art Museum & Film Archive) | `(29, 55, 8, 6)` | `(33, 61)` | NEW |
| `ippudo` | Ippudo Berkeley | `(4, 68, 6, 5)` | `(7, 73)` | NEW |
| `sliver_downtown` | Sliver Pizzeria | `(11, 74, 6, 5)` | `(14, 79)` | existing |
| `jupiter` | Jupiter | `(22, 69, 8, 6)` | `(25, 75)` | existing |
| `toss_noodle` | Toss Noodle Bar | `(31, 74, 6, 5)` | `(34, 79)` | NEW |
| `berkeley_bowl_market` | Berkeley Bowl Original | `(7, 102, 10, 7)` | `(12, 109)` | NEW |

#### Campus Core (`CAMPUS_CORE_BUILDERS` — 8 existing)
| ID | Name | Footprint `(tx, ty, w, h)` | `doorTile` | Notes |
|---|---|---|---|---|
| `sather_gate` | Sather Gate | `(85, 91, 7, 2)` | `(88, 92)` | `passUnder: true`, solid piers `x=85, 91` |
| `mlk_union` | MLK Jr. Student Union | `(71, 94, 9, 6)` | `(80, 97)` | West Sproul |
| `sproul_hall` | Sproul Hall | `(96, 94, 9, 7)` | `(95, 97)` | East Sproul |
| `wheeler_hall` | Wheeler Hall | `(93, 76, 10, 6)` | `(97, 82)` | NE of Sather Gate |
| `doe_library` | Doe Memorial Library | `(82, 62, 12, 7)` | `(88, 61)` | Faces north across `gladeOval`! |
| `moffitt_fsm` | Moffitt Library & FSM Café | `(61, 44, 9, 7)` | `(70, 48)` | West rim of `gladeOval` |
| `south_hall` | South Hall | `(97, 63, 7, 6)` | `(100, 69)` | Beside Campanile |
| `campanile` | Sather Tower (The Campanile) | `(108, 56, 5, 6)` | `(110, 62)` | East of Glade + Esplanade |

#### Campus Outer, Historic Halls, Frat Row & Sports Venues (`CAMPUS_OUTER_BUILDERS` — 23 total: 10 existing + 13 NEW)
| ID | Name | Footprint `(tx, ty, w, h)` | `doorTile` | Status |
|---|---|---|---|---|
| `vlsb` | Valley Life Sciences Building | `(46, 36, 11, 7)` | `(51, 43)` | existing |
| `rsf_haas_pavilion` | RSF & Haas Pavilion | `(43, 86, 11, 7)` | `(48, 93)` | existing |
| `zellerbach_hall` | Zellerbach Hall | `(58, 92, 10, 7)` | `(63, 99)` | NEW |
| `cv_starr` | C.V. Starr East Asian Library | `(82, 30, 11, 6)` | `(87, 36)` | existing |
| `california_hall` | California Hall | `(63, 59, 9, 6)` | `(67, 65)` | NEW |
| `evans_hall` | Evans Hall | `(105, 37, 10, 7)` | `(110, 44)` | NEW (Boring 8AM Lecture!) |
| `hearst_mining` | Hearst Memorial Mining Building | `(119, 29, 11, 6)` | `(124, 35)` | existing |
| `physics_hall` | Physics Hall | `(129, 44, 9, 6)` | `(133, 50)` | existing |
| `chemistry_plaza` | Pimentel Hall & Chemistry Plaza | `(120, 56, 9, 6)` | `(124, 62)` | NEW |
| `dwinelle_hall` | Dwinelle Hall | `(69, 74, 11, 7)` | `(74, 81)` | NEW |
| `hertz_morrison` | Morrison & Hertz Music Hall | `(110, 74, 8, 5)` | `(114, 79)` | NEW |
| `faculty_club` | The Faculty Club | `(122, 74, 8, 5)` | `(125, 79)` | existing |
| `wurster_hall` | Bauer Wurster Hall | `(113, 91, 9, 8)` | `(117, 99)` | NEW |
| `boalt_law` | UC Berkeley Law (Boalt / Simon) | `(126, 91, 11, 7)` | `(131, 98)` | NEW |
| `soda_cory_jacobs` | Soda / Cory / Jacobs Hall | `(108, 13, 12, 6)` | `(114, 19)` | existing |
| `greek_theatre` | Hearst Greek Theatre | `(152, 27, 13, 10)` | `(151, 32)` | existing |
| `witter_soccer` | Witter / Maxwell Soccer Field | `(170, 38, 18, 12)` | `(169, 44)` | NEW (Soccer Minigame!) |
| `haas_business` | Haas School of Business | `(149, 54, 10, 8)` | `(154, 62)` | existing |
| `memorial_stadium` | California Memorial Stadium | `(162, 54, 20, 16)` | `(161, 62)` | existing (Big Game!) |
| `bowles_hall` | Bowles Hall | `(164, 74, 11, 7)` | `(169, 81)` | NEW (Castle Dorm!) |
| `ihouse` | International House (I-House) | `(150, 88, 11, 8)` | `(149, 92)` | NEW (Tiled Dome Dorm!) |
| `piedmont_frat_row` | Piedmont Ave Frat Row | `(150, 102, 14, 8)` | `(149, 106)` | NEW |
| `hellman_tennis` | Hellman / Channing Tennis Courts | `(167, 102, 15, 11)` | `(166, 107)` | NEW (Tennis Minigame!) |

#### Southside, Northside Food/Culture & Dorms (`SOUTHSIDE_DORM_BUILDERS` — 26 total: 12 existing + 14 NEW)
| ID | Name | Footprint `(tx, ty, w, h)` | `doorTile` | Status |
|---|---|---|---|---|
| `stuffed_inn` | Stuffed Inn | `(67, 13, 6, 5)` | `(70, 18)` | NEW |
| `lavals_pizza` | La Val's Pizza | `(75, 13, 7, 5)` | `(78, 18)` | existing |
| `northside_cafe` | Northside Café | `(89, 13, 7, 5)` | `(92, 18)` | existing |
| `abes_cafe` | Abe's Cafe | `(98, 13, 6, 5)` | `(101, 18)` | NEW |
| `foothill_dorm` | Foothill Student Housing | `(146, 13, 11, 6)` | `(151, 19)` | existing |
| `chicha_san_chen` | Chicha San Chen | `(66, 107, 6, 5)` | `(69, 112)` | existing |
| `yifang_tea` | Yifang Taiwan Fruit Tea | `(73, 107, 6, 5)` | `(76, 112)` | NEW |
| `blondies_pizza` | Blondie's Pizza | `(80, 107, 6, 5)` | `(83, 112)` | NEW |
| `ibs_cheesesteaks` | IB's Cheesesteaks | `(91, 107, 6, 5)` | `(94, 112)` | NEW |
| `gypsys` | Gypsy's Trattoria Italiana | `(98, 107, 6, 5)` | `(101, 112)` | existing |
| `top_dog` | Top Dog | `(105, 107, 6, 5)` | `(108, 112)` | existing |
| `artichoke_pizza` | Artichoke Basille's Pizza | `(114, 107, 6, 5)` | `(117, 112)` | NEW |
| `caffe_strada` | Caffe Strada | `(121, 107, 6, 5)` | `(124, 112)` | existing |
| `freehouse` | **The Freehouse** | `(131, 107, 9, 6)` | `(135, 113)` | **NEW (Tudor Pub!)** |
| `dyar_med` | D'Yar Mediterranean | `(66, 116, 6, 5)` | `(69, 121)` | NEW |
| `coffee_1951` | 1951 Coffee Company | `(73, 116, 6, 5)` | `(76, 121)` | NEW |
| `mezzo` | Mezzo | `(80, 116, 6, 5)` | `(83, 121)` | existing |
| `amoeba_music` | Amoeba Music | `(91, 116, 7, 5)` | `(94, 121)` | NEW |
| `cal_gyro` | Cal Gyro Mediterranean | `(99, 116, 6, 5)` | `(102, 121)` | NEW |
| `bears_ramen` | Bear's Ramen House | `(105, 116, 6, 5)` | `(108, 121)` | NEW |
| `bansho_ramen` | BanSho Ramen | `(114, 116, 6, 5)` | `(117, 121)` | NEW |
| `moes_books` | Moe's Books | `(78, 125, 7, 6)` | `(81, 131)` | NEW |
| `unit3_dorm` | Unit 3 Residence Hall | `(53, 125, 8, 6)` | `(57, 131)` | existing |
| `blackwell_dorm` | Blackwell Hall | `(66, 125, 8, 6)` | `(70, 131)` | existing |
| `unit1_dorm` | Unit 1 Residence Hall | `(114, 125, 10, 6)` | `(118, 131)` | existing |
| `unit2_dorm` | Unit 2 Residence Hall | `(132, 125, 10, 6)` | `(137, 131)` | existing |

#### Updated 11 Micro-Landmark Coordinates (`worldMap.landmarks` on `200×140`)
- `uc_seal`: `(87, 59, 2, 2)`, door `(88, 60)` (granite north landing directly in front of Doe Library!)
- `four_oh_ball`: `(111, 67, 2, 2)`, door `(111, 69)`
- `ludwigs_fountain`: `(81, 98, 3, 3)`, door `(84, 99)`
- `founders_rock`: `(138, 21, 4, 3)`, door `(139, 24)`
- `nl_parking`: `(129, 51, 5, 2)`, door `(131, 52)`
- `big_c_hill`: `(181, 20, 5, 4)`, door `(183, 24)`
- `memorial_glade`: `(87, 47, 2, 2)`, door `(88, 48)` (center of unbroken `gladeOval`)
- `eucalyptus_grove`: `(52, 61, 2, 2)`, door `(52, 63)`
- `faculty_glade`: `(118, 80, 2, 2)`, door `(119, 82)`
- `sproul_booth`: `(86, 95, 2, 1)`, door `(87, 96)`
- `skydeck_hq`: `(15, 57, 1, 1)`, door `(15, 58)`
- **Rival Chadwick Vance (`chadwick-vance`):** `homeTile: { x: 89, y: 97 }` (Upper Sproul, 0 overlap)

#### Key `200×140` Streets & Strawberry Creek Bridges
- **Shattuck Ave:** `x=18..20, y=6..126` | **Oxford St:** `x=38..40, y=6..128` | **Telegraph Ave:** `x=86..90, y=103..137` | **College Ave:** `x=127..129, y=104..135` | **Gayley/Piedmont:** `x=145..147, y=22..135` | **Euclid Ave:** `x=85..87, y=4..22`
- **Vine St (Gourmet Ghetto):** `y=13..15` | **Hearst Ave:** `y=22..24` | **University Ave:** `y=44..46` | **Center St:** `y=64..66` | **Kittredge:** `y=84..86` | **Bancroft Way:** `y=103..105` | **Durant Ave:** `y=114..115` | **Channing Way:** `y=123..124` | **Haste St:** `y=133..134` | **Oregon St:** `y=113..115`
- **Strawberry Creek Bridges (all 100% walkable):** West Crescent `(47..51, 66..70)`, Eucalyptus `(60..64, 76..80)`, Sather Gate `(85..91, 88..91)`, Faculty Glade `(120..124, 83..87)`, Haas Creek `(140..144, 81..85)`.

### 7.3 6-Mode Mobility & Sandbox Toys (`src/entities/player.js`, `spriteGen.js`)
- `MOBILITY_MODES = ['walk', 'scooter', 'bike', 'pogo', 'glider', 'spider']`
- Methods on `player`: `setMobility(mode, audio)`, `cycleMobility(audio)`, `triggerMobilityAction(worldMap, audio, targetWorldPos)`
- State properties on `player`: `mobility`, `altitude` (`0..42px`), `onRoof` (bool), `webLine` (`null | { fromX, fromY, toX, toY, timer, maxTimer }`)
- `spriteGen.js` exports `drawRemotePlayer(ctx, x, y, appearance, dir, frame, opts)` for `onlineArena.js`.

### 7.4 Deepened 3D Printer Skill Tree, Pitches, Boring Class & Trophies (`src/gameplay/startup.js`)
- `SKILL_TREE`: 9 skills across 3 branches (`cad_speed`, `carbon_filament`, `multi_printer` | `pitch_charm`, `angel_pitch`, `retail_empire` | `dorm_upgrade_1`, `dorm_upgrade_2`, `caffeine_mastery`)
- `PITCH_CHALLENGES`: 3 interactive 3-question rounds (`local_shop_pitch`, `haas_angel_pitch`, `skydeck_demo_pitch`)
- Functions: `addFounderXp(state, xp, audio)`, `unlockSkill(state, skillId, audio)`, `getPitchChallenge(id)`, `evaluatePitchResult(state, pitchId, score, audio)`, `runBoringLecture(state, choice, audio)`, `awardTrophy(state, trophyId, audio)`
- `gameState.startup` extended fields: `level`, `xp`, `xpToNext`, `skillPoints`, `skills: []`, `trophies: []`, `pitchesWon: 0`, `boringLecturesSurvived: 0`, `activeEvent: null | 'finals_week' | 'big_game'`.

### 7.5 Online Multiplayer Tag & CTF (`src/multiplayer/onlineArena.js`)
- `createOnlineArena(worldMap, gameState, callbacks)` → `{ joinRoom(roomCode?), leaveRoom(), getRoomCode(), getShareUrl(), getPeers(), startTagMatch(), startCtfMatch(), stopMatch(), getMatchState(), update(dt, player, gameState, audio), getRenderables(), getHudSummary() }`
- CTF Bases: **Blue Base** at Sather Gate / Upper Sproul `(88, 93)` vs. **Gold Base** at Memorial Glade `(88, 48)`.
- Running drains `gameState.energy`; below 20 Energy slows player and sets `lowEnergyWarning: true` so eating boba/food from hotbar or shops fuels speed mid-match!

### 7.6 4 Playable Stardew Minigames (`src/minigames/campusGames.js`)
- `createCampusMinigames()` → `{ launch(gameType, canvas, gameState, audio, onFinish), stop(), isRunning(), handleKey(code, isDown), handlePointer(normX, normY, isDown) }`
- `gameType`: `'tennis' | 'soccer' | 'finals_week' | 'big_game'`
- `onFinish(result)`: `{ won, gameType, score, bucksEarned, xpEarned, gpaDelta, vibeDelta, trophyId, summary }`.

### 7.7 Extended QA Hooks (`window.__BERKELEY_VALLEY__`)
- `setMobility(mode)` (`'walk'|'scooter'|'bike'|'pogo'|'glider'|'spider'`)
- `triggerWebSwing()`
- `launchMinigame(type)` (`'tennis'|'soccer'|'finals_week'|'big_game'`)
- `startOnlineTag()` / `startOnlineCtf()` / `stopOnlineMatch()` / `openOnlineLobby()`
- `openSkillTree()` / `openPitchChallenge(pitchId?)` / `triggerBoringClass()`

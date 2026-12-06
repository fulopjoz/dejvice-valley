# Geographic fidelity audit — Dejvická Valley vs real Dejvice

**Status:** research artifact (read-only), 2026-12-05 · branch `feature/dejvice-world` · no implementation.
**Question:** the user wants buildings "placed as they are in Google Maps". How far is the current map from that, why, and what would it cost to fix?

---

## 0. Verdict

| axis | finding |
|---|---|
| **Projection** | **Sound.** 160×112 tiles cover 4078 × 2781 m at ~25 m/tile; one uniform equirectangular affine, rounding ≤0.5 tile = 12.7 m, anisotropy 2.7%. At 25 m resolution this *is* Google-Maps-faithful. |
| **Placement** | **The problem.** 24/40 buildings are >2 tiles (50 m) from their true position; mean 3.79 tiles = 96 m; worst `ciirc` +11.6 tiles E = 295 m. Only 10/40 are within one tile. |
| **Root cause** | **Frozen v1 pins + oversized footprints.** 22 of the 23 `v1_pins` are off by >1 tile (1 correct, 20 of 23 >50 m); footprints are a median 1.9× the real area, so the packer must move buildings to fit them. Local distances (<300 m) are inflated 1.40×. |
| **Landmark defect** | **Kulaťák is wrong at the source.** `dejvice-landmarks.json` uses OSM **node 55552358 — a tram stop on the square's south edge** — as the square. The true square centroid is 188 m away; the plaza is drawn +3.0 E / +6.9 S tiles from it and the ring corridor is off by up to 9.4 tiles. |
| **Fix** | **Re-project at the current grid size** with true-scale footprints, no pins, and the Kulaťák fix. No grid resize needed. Accuracy ≤1 tile; only 3 one-tile collisions to hand-resolve. |

---

## 1. Method and sources

**Inputs (what the map was built from):** `docs/research/osm/tile-coords.json` (projection output: 27 landmarks, 208 named buildings, 54 street polylines) and the `BUILDING_SPEC` + `v1_pins` inside `scripts/gen-world-contract.mjs` / `docs/contract/world-contract.json`.

**Ground truth for "real Dejvice":**

| quantity | source | field |
|---|---|---|
| real building centre + footprint | `docs/research/osm/extract-buildings.json` (Overpass snapshot 2026-12-03 — the map's own provenance) | `elements[].bounds` midpoint / extents (31/40 buildings) |
| real centre, no building polygon | `docs/research/dejvice-landmarks.json` (verified coordinates) | `lat`, `lon` (9/40 buildings) |
| in-game centre | `docs/contract/world-contract.json` | `buildings[].tile,w,h`; `landmarks[].tile,w,h` |
| Kulaťák square | **live** OSM API 0.6 `way/502786275/full`, 2026-12-05 | area centroid + bbox |
| tram stops | **live** Nominatim / OSM nodes, 2026-12-05 | node 3414492195 (Dejvická), node 55552100 (Thákurova) |
| parks | OSM `way/903579699` (Letenské sady), `relation/7835590` (Královská obora) | bbox |

**Overpass note.** `overpass-api.de` answered **HTTP 502 (queue full)** on 2026-12-05; `overpass.kumi.systems` and `overpass.private.coffee` answered with OSM3S backend errors. Live spot-checks therefore used `api.openstreetmap.org/api/0.6` and Nominatim, and the bulk comparison used the archived T1 Overpass extract — which is the actual provenance of the map, and is *better* for reproducibility than a fresh query. **No number below depends on an Overpass response.**

All metric conversions use WGS84 geodesics (pyproj 3.8 `Geod`) and EPSG:32633 for areas.

---

## 2. The projection

### 2.1 Formula

`docs/research/osm/project-to-tiles.mjs:14-18` (repeated verbatim at `scripts/gen-world-contract.mjs:56-57`, emitted as `map.origin`/`map.tileDeg` in the contract):

```js
const ORIGIN_LAT = 50.118;                    // north edge
const ORIGIN_LON = 14.368;                    // west edge
const TILE_DEG_LAT = (50.118 - 50.093) / 112; // 0.000223214…
const TILE_DEG_LON = (14.425 - 14.368) / 160; // 0.00035625
const toTile = (lat, lon) => [
  Math.round((lon - ORIGIN_LON) / TILE_DEG_LON),
  Math.round((ORIGIN_LAT - lat) / TILE_DEG_LAT),   // north = low y
];
```

So the map is **one affine lat/lon → tile transform** on a 160×112 grid; north is up, east is +x.

### 2.2 Ground truth in metres

| quantity | value |
|---|---|
| 0.025° of latitude (112 rows) | 2780.8 m → **24.83 m per tile row** |
| 0.057° of longitude at 50.1055°N (160 cols) | 4077.7 m → **25.49 m per tile column** |
| anisotropy | **1.027** (tiles 2.7% wider than tall) |
| total map footprint | **4078 × 2781 m** (= the real Dejvice bbox) |
| quantisation error | **≤0.5 tile = 12.7 m** |
| aspect mismatch | drawn 160:112 = 1.429 vs real 1.466 → 2.6% (same anisotropy) |

### 2.3 Uniformity

The scale is constant to <0.1% across the bbox (solved as one affine, not per-region). If square tiles are wanted: `TILE_DEG_LON = 0.00034706` instead of `0.00035625` (**−2.6%**), or keep 25.49 m columns and use a **164×112** grid for the same coverage.

### 2.4 Conclusion

The transform is accurate to ~13 m and the grid already covers the correct ground area at true scale (25 m/tile). **The projection is not the source of the mismatch on screen.**

---

## 3. Building placement audit (40 buildings)

**Reading the table.** `in-game ctr` = footprint centre `(tile.x + w/2, tile.y + h/2)`; the contract stores the top-left tile. `real ctr` = projected real centre. `Δ` = in-game − real, in tiles (**+x = east, +y = south**). `area×` = game footprint area ÷ real bbox area († matched way is one part of a multi-building representation, see cause; ‡ game models the whole sports site). Class: **correct** ≤1 tile in both axes; **shifted 1–2** = 25–50 m; **shifted >2** = >50 m. Rows are ordered by |Δ|, worst first.

| # | building | zone | in-game ctr | w×h | real ctr | Δ tiles | Δ metres | class | real w×h | area× | cause |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `ciirc` | rektorat | 86.0,62.0 | 8×6 | 74.41,64.22 | +11.59,-2.22 | 295 m E / 55 m N | shifted >2 | ≈3.5×5.0 † | ≈2.7 † | PIN + oversize |
| 2 | `fsv` | thakurova | 49.0,59.0 | 8×6 | 59.14,60.18 | -10.14,-1.18 | 258 m W / 29 m N | shifted >2 | 7.0×7.0 † | 1.0 † | PIN; complex centroid ≈(57.0,62.0) → Δ(−8.0,−3.1), same class |
| 3 | `dejvicka_kolej` | thakurova | 48.5,70.0 | 7×6 | 56.99,72.50 | -8.49,-2.50 | 216 m W / 62 m N | shifted >2 | 1.0×0.9 | 50.0× | PIN + oversize (50×) |
| 4 | `menza_studentsky_dum` | technicka | 66.0,53.5 | 6×5 | 58.34,55.79 | +7.66,-2.29 | 195 m E / 57 m N | shifted >2 | 3.1×3.9 | 2.5× | PIN + oversize |
| 5 | `ustav_organicke_chemie_a_biochemie_av_cr` | technicka | 72.5,52.0 | 5×4 | 65.47,54.58 | +7.03,-2.58 | 179 m E / 64 m N | shifted >2 | 4.6×4.4 | 1.0× | PACK (cascade: mis-pinned menza) |
| 6 | `fs` | technicka | 71.0,60.0 | 8×6 | 66.47,65.72 | +4.53,-5.72 | 115 m E / 142 m N | shifted >2 | – | – | PIN |
| 7 | `sinkuleho_kolej` | thakurova | 59.5,81.0 | 7×6 | 61.56,74.01 | -2.06,+6.99 | 53 m W / 174 m S | shifted >2 | 2.3×1.4 | 13.2× | PIN + oversize (13×) |
| 8 | `bistro_muvs` | thakurova | 49.5,83.0 | 5×4 | 50.55,75.98 | -1.05,+7.02 | 27 m W / 174 m S | shifted >2 | – | – | PIN |
| 9 | `letensky_zamecek` | letna_edge | 155.0,95.5 | 6×5 | 161.67,97.13 | -6.67,-1.63 | 170 m W / 40 m N | shifted >2 | – | – | CLAMP (off-grid east) |
| 10 | `rektorat` | rektorat | 81.0,69.0 | 8×6 | 74.50,67.60 | +6.50,+1.40 | 166 m E / 35 m S | shifted >2 | 1.3×1.8 | 20.2× | PIN + oversize (20×) |
| 11 | `fit` | thakurova | 58.0,53.0 | 8×6 | 61.04,57.79 | -3.04,-4.79 | 78 m W / 119 m N | shifted >2 | 3.9×3.2 | 3.8× | PIN + oversize |
| 12 | `kotlarka` | sarka_edge | 40.0,51.5 | 10×7 | 44.18,53.72 | -4.18,-2.22 | 107 m W / 55 m N | shifted >2 | 2.4×1.6 | ≈18× | PIN + oversize |
| 13 | `letenska_vodarenska_vez` | letna_edge | 146.5,84.5 | 1×1 | 145.62,79.92 | +0.88,+4.58 | 23 m E / 114 m S | shifted >2 | 0.6×0.6 | 2.8× | PACK (topology order) |
| 14 | `technicka_menza` | rektorat | 78.5,61.0 | 5×4 | 74.48,63.05 | +4.02,-2.05 | 102 m E / 51 m N | shifted >2 | – | – | PIN + oversize |
| 15 | `masarykova_kolej` | thakurova | 47.5,77.0 | 7×6 | 51.90,76.17 | -4.40,+0.83 | 112 m W / 21 m S | shifted >2 | 3.6×6.1 | 1.9× | PIN |
| 16 | `cafe_prostoru` | technicka | 62.5,67.0 | 5×4 | 63.58,63.03 | -1.08,+3.97 | 27 m W / 98 m S | shifted >2 | – | – | PIN |
| 17 | `bubeneska_kolej` | podbaba | 84.0,52.5 | 6×5 | 83.41,56.50 | +0.59,-4.00 | 15 m E / 99 m N | shifted >2 | 2.3×3.9 | 3.3× | PIN + oversize |
| 18 | `ntk` | technicka | 61.0,60.5 | 10×7 | 63.57,63.03 | -2.57,-2.53 | 65 m W / 63 m N | shifted >2 | 3.4×3.5 | 5.9× | PIN + oversize (5.9×) |
| 19 | `vn_laborator` | rektorat | 73.5,71.5 | 1×1 | 73.29,67.95 | +0.21,+3.55 | 5 m E / 88 m S | shifted >2 | 1.0×0.9 | 1.1× | PACK |
| 20 | `fel` | technicka | 71.5,67.0 | 9×6 | 67.98,67.49 | +3.52,-0.49 | 90 m E / 12 m N | shifted >2 | 7.2×7.0 | 1.1× | PIN |
| 21 | `ppf_gate` | thakurova | 54.0,81.5 | 2×3 | 57.18,82.12 | -3.18,-0.62 | 81 m W / 15 m N | shifted >2 | 2.2×2.7 | 1.0× | PACK |
| 22 | `slechtovka` | letna_edge | 137.0,58.5 | 6×5 | 139.27,59.63 | -2.27,-1.13 | 58 m W / 28 m N | shifted >2 | 2.4×1.2 | ≈10× | PIN + oversize |
| 23 | `hotel_international` | podbaba | 69.5,41.0 | 7×8 | 70.65,38.77 | -1.15,+2.23 | 29 m W / 55 m S | shifted >2 | 3.8×5.3 | 2.8× | PIN + oversize |
| 24 | `vozovna_stromovka` | letna_edge | 150.0,56.5 | 6×5 | 152.06,57.89 | -2.06,-1.39 | 52 m W / 35 m N | shifted >2 | – | – | PIN + oversize |
| 25 | `masarykuv_ustav_vyssich_studii` | thakurova | 52.5,75.5 | 1×3 | 50.68,76.07 | +1.82,-0.57 | 46 m E / 14 m N | shifted 1–2 | 0.7×2.7 | 1.6× | PACK |
| 26 | `metro_dejvicka` | vitezne_namesti | 72.0,79.5 | 8×5 | 70.34,78.58 | +1.66,+0.92 | 42 m E / 23 m S | shifted 1–2 | – | – | PIN (curated station box) |
| 27 | `svaty_vojtech` | thakurova | 54.0,69.5 | 2×1 | 52.36,69.95 | +1.64,-0.45 | 42 m E / 11 m N | shifted 1–2 | 2.1×1.5 | 0.7× | PACK |
| 28 | `dum_armady` | vitezne_namesti | 74.5,84.0 | 3×2 | 75.41,82.68 | -0.91,+1.32 | 23 m W / 33 m S | shifted 1–2 | 2.8×2.4 | 0.9× | PACK |
| 29 | `utvs_pod_juliskou` | podbaba | 66.0,32.0 | 12×8 | 65.06,33.07 | +0.94,-1.07 | 24 m E / 27 m N | shifted 1–2 | ≈12×16 ‡ | ≈0.5 ‡ | PIN; building matches, but the site's pitches (y20–31) are not covered |
| 30 | `informacni_centrum_cvut` | technicka | 57.5,65.5 | 1×1 | 57.32,64.45 | +0.18,+1.05 | 5 m E / 26 m S | shifted 1–2 | 0.5×0.6 | 3.0× | MIN1 (0.5×0.6 real) |
| 31 | `skautska_klubovna` | sarka_edge | 14.5,45.5 | 1×1 | 13.81,44.69 | +0.69,+0.81 | 17 m E / 20 m S | correct | 0.3×0.3 | 11.0× | MIN1 (0.3×0.3 real) |
| 32 | `vscht` | technicka | 60.5,73.5 | 9×7 | 61.43,73.05 | -0.92,+0.45 | 23 m W / 11 m S | correct | ≈4.5×7.6 † | ≈1.9 † | PIN; anchor is budova C — the 9×7 footprint spans the campus, correct as a block |
| 33 | `mistodrzitelsky_letohradek` | letna_edge | 130.5,59.5 | 1×1 | 129.62,59.92 | +0.88,-0.42 | 22 m E / 10 m N | correct | 1.6×1.0 | 0.6× | CLEAN |
| 34 | `ustav_leteckeho_zdravotnictvi_praha` | vitezne_namesti | 73.5,90.5 | 3×1 | 73.43,89.53 | +0.07,+0.97 | 2 m E / 24 m S | correct | 3.2×0.8 | 1.1× | CLEAN |
| 35 | `victoria_palace` | technicka | 78.5,74.0 | 3×2 | 79.02,73.19 | -0.52,+0.81 | 13 m W / 20 m S | correct | 3.4×2.2 | 0.8× | CLEAN |
| 36 | `stara_cistirna_odpadnich_vod` | podbaba | 95.5,35.0 | 3×2 | 95.92,35.36 | -0.42,-0.36 | 11 m W / 9 m N | correct | 2.7×2.5 | 0.9× | CLEAN |
| 37 | `husuv_sbor` | vitezne_namesti | 81.0,91.0 | 2×2 | 81.29,91.36 | -0.29,-0.36 | 7 m W / 9 m N | correct | 1.6×1.7 | 1.5× | CLEAN |
| 38 | `skleneny_palac` | vitezne_namesti | 87.0,75.5 | 2×3 | 87.06,75.10 | -0.06,+0.40 | 1 m W / 10 m S | correct | 2.1×3.2 | 0.9× | CLEAN |
| 39 | `urad_prumysloveho_vlastnictvi` | podbaba | 92.0,45.0 | 2×2 | 91.86,45.37 | +0.14,-0.37 | 4 m E / 9 m N | correct | 2.3×2.2 | 0.8× | CLEAN |
| 40 | `nadrazi_praha_dejvice` | vitezne_namesti | 88.5,93.5 | 3×1 | 88.49,93.49 | +0.01,+0.01 | — | correct | 3.3×1.3 | 0.7× | CLEAN |

**Counts:** correct **10/40** (25%) · shifted 1–2 tiles **6/40** (15%) · shifted >2 tiles **24/40** (60%), of which **11** are >5 tiles (>125 m). Mean |Δ| **3.79 tiles = 96 m**, median 3.40, max 11.80 (`ciirc`, 295 m). Classes **mirrored = 0, rotated = 0, missing = 0** (all 40 are present; x and y are monotone with lon/lat, corr +0.99/+0.99).

**Discrepancy-class counts (40 buildings):**

| class | count | definition |
|---|---|---|
| correct | **10** (25%) | centre within 1 tile (≈25 m) in both axes |
| shifted, minor | **6** (15%) | 1–2 tiles (25–50 m) |
| shifted, major | **24** (60%) | >2 tiles (>50 m); **11** of these are >5 tiles (>125 m) |
| wrong scale | **15** (38%) / **12** after complex correction | footprint ≥2× the real area; see §3.2 |
| mirrored | **0** | x/y correlations +0.99/+0.99 |
| rotated | **0** | best-fit rotation +0.36° |
| missing | **0** | all 40 present in the contract |

### 3.1 v1 pins vs wave placements — the decisive split

| set | n | mean \|Δ\| | median | correct (≤1 tile) | >50 m |
|---|---|---|---|---|---|
| `v1_pins` (frozen) | 23 | 5.25 tiles | 4.51 | **1** | **20** |
| wave-a/b (packer-placed) | 17 | 1.82 tiles | 1.06 | **9** | 2 |

`gen-world-contract.mjs:453`: *"pinned v1 buildings are not re-placed"*. The 23 pins freeze a layout made **before** the pin mechanism existed. The wave algorithm — which starts at the projected anchor and only moves to resolve gaps — lands a **median 1.06 tiles (27 m)** away. Dropping the pins alone is the single largest accuracy win available.

### 3.2 Footprint scale

- Real footprints: median **2.3 × 2.2 tiles** (≈58 × 55 m). Game footprints: median **5.5 × 4.5 tiles** (≈140 × 112 m).
- Per-building area ratio: median **1.93×**. It is small where the real building is large (`fel`/T2 1.1×, `fsv` 1.0×, `vscht` campus ≈1.9×) and huge where the real building is small (`rektorat` 20×, `dejvicka_kolej` 50×) — i.e. the map enforces a *minimum* visual building size, not a uniform scale. 15 buildings are ≥2× against the matched way, **12 after collapsing multi-building complexes**.
- Worst offenders: `rektorat` **20.2×** (real 33×45 m) · `dejvicka_kolej` **50×** (real 24×22 m) · `sinkuleho_kolej` **13.2×** · `ntk` **5.9×** (real 87×87 m) · `ciirc` ≈2.7× · `menza_studentsky_dum` 2.5× · `hotel_international` 2.8× · `bubeneska_kolej` 3.3× · `fit` 3.8×.
- Three buildings have both dimensions below one tile and are drawn at 1×1: `skautska_klubovna` (0.3×0.3), `informacni_centrum_cvut` (0.5×0.6), `letenska_vodarenska_vez` (0.6×0.6) — unavoidable at 25 m/tile. A further three have one dimension below a tile (`dejvicka_kolej` h 0.9, `masarykuv_ustav` w 0.7, `vscht`/budova C 0.7×0.9).
- The oversize footprints are **why** the packer moves things: at current sizes, capping displacement is the only way to keep the 1-tile gap. §8 shows current footprints at true centres overlap in **26 pairs**; true-scale footprints overlap in **3**.

### 3.3 The contract's `displacement` field under-reports

`displacement` is the *nearest-tile* Manhattan distance from the anchor to the placed footprint (`gen-world-contract.mjs:288-291`). A large footprint can still contain its anchor while its centre moves tiles away. **10 buildings report `displacement ≤ 2` but have a centre error >2 tiles**: `ntk` (0 → 3.6), `rektorat` (2 → 6.7), `fel` (0 → 3.5), `kotlarka` (0 → 4.7), `vozovna_stromovka` (0 → 2.5), `slechtovka` (0 → 2.5), `hotel_international` (0 → 2.5), `bubeneska_kolej` (2 → 4.0), `cafe_prostoru` (2 → 4.1), `letensky_zamecek` (2 → 6.9). Do not use it as a fidelity metric.

---

## 4. Landmark audit (8)

| landmark | in-game ctr | real ctr | Δ tiles | Δ metres | class | source of truth | note |
|---|---|---|---|---|---|---|---|
| `kulatak_plaza` [77,82] 6×6 | 80.0,85.0 | 76.98,78.08 | +3.02,+6.92 | 77 m E / 172 m S | major | OSM way/502786275 area centroid (live OSM API) | ground-truth landmark is node 55552358 (tram stop), not the square |
| `kulatak_booth` [79,87] 2×1 | 80,87.5 | – | – | – | n/a | fictional prop | sits on the plaza south edge; inherits the plaza error |
| `tram_stop_dejvicka` [76,77] 1×1 | 76.5,77.5 | 63.39,79.11 | +13.11,-1.61 | 334 m E / 40 m N | major | OSM node/3414492195 (Nominatim, live) | curated (`source_tile:null`); the real Dejvická stop is 335 m west; the roundabout stop (node 55552358) is at 77.3,83.1 |
| `tram_stop_thakurova` [55,80] 1×1 | 55.5,80.5 | 53.33,80.06 | +2.17,+0.44 | 55 m E / 11 m S | minor | OSM node/55552100 (Nominatim, live) | curated; lands between the east/west stop pair (50.3 and 53.3) |
| `sincoolka_club` [46,68] 1×1 | 46.5,68.5 | – | – | – | correct | interior annex of Dejvická kolej | lies inside the dorm footprint (45–51, 67–72) — correct by construction, no independent geo |
| `sportoviste_sinkuleho` [52,70] 3×2 | 53.5,71 | – | – | – | n/a | no OSM feature in the T1 extract | description says "behind Sinkuleho"; the game dorm is 56–62,78–83, so ≈8 tiles away — internally inconsistent |
| `park_letna` [132,97] 1×1 | 132.5,97.5 | – | – | – | correct | Letenské sady way/903579699 bbox x113–151,y83–111 | marker inside the real park |
| `park_stromovka` [139,50] 1×1 | 139.5,50.5 | – | – | – | correct | Královská obora relation/7835590 bbox x101–177,y33–69 | marker inside the real park |

**Findings.**

- **`kulatak_plaza` — ground-truth defect.** `dejvice-landmarks.json:287-296` stores `lat 50.09946, lon 14.39552`, which is exactly OSM **node 55552358** (`railway=tram_stop`, "Vítězné náměstí") on the square's **south edge**. The square itself is **way 502786275** (`place=square`, 39,250 m²); its area centroid is **50.1005716, 14.3954233 → tile (76.98, 78.08)**, bbox 246×239 m (9.7×9.6 tiles). The plaza at `[77,82]` 6×6 has centre (80,85): **+3.0 E / +6.9 S tiles = 77 m E / 172 m S (188 m)**. Its 6×6 size (153×149 m) is 0.58× the square's bbox area.
- **`vitezne_namesti` ring corridor** inherits the error: the contract ring `[76,81]–[83,88]` vs the real ring-road tiles x75–79, y76–80 → mean vertex error **4.8 tiles, max 9.4**.
- **`tram_stop_dejvicka`** is curated (`source_tile: null`). The real "Dejvická" stop (node 3414492195) is at (63.4, 79.1) — **334 m west**. If the intent was the roundabout stop (node 55552358, 77.3, 83.1), the game sprite is **5.6 tiles north** of it. It is both misnamed and misplaced.
- **`tram_stop_thakurova`** is +2.2 tiles E (55 m) — acceptable.
- **`sportoviste_sinkuleho`** has no OSM source and sits ≈8 tiles from the dorm whose description says it is "behind" it — a stale v1-era prop.
- **Both parks are correct** (inside their real polygons). There is **no "Freyova" park** in the contract or the research set; the green square by NTK (**Flemingovo náměstí**) is not modelled at all.

---

## 5. The big spatial relationships

`az` = compass bearing from the first feature to the second. `ratio` = game distance ÷ real distance.

| relationship | real | in-game | ratio | bearing error | verdict |
|---|---|---|---|---|---|
| NTK → Kulaťák | 506 m @ 138° | 777 m @ 141° | 1.54× | 4° | inflated ×1.5 |
| NTK → metro Dejvická | 423 m @ 156° | 549 m @ 149° | 1.30× | 7° | inflated ×1.3 |
| metro → Kulaťák | 170 m @ 86° | 245 m @ 124° | 1.45× | 38° | inflated ×1.4 |
| spawn dorm → metro | 372 m @ 114° | 644 m @ 111° | 1.73× | 2° | inflated ×1.7 |
| NTK → rektorát | 301 m @ 112° | 552 m @ 112° | 1.83× | 0° | inflated ×1.8 |
| NTK → CIIRC | 278 m @ 96° | 638 m @ 93° | 2.30× | 3° | inflated ×2.3 |
| FSv → FIT | 77 m @ 39° | 274 m @ 57° | 3.57× | 18° | inflated ×3.6 |
| Hotel International → Kulaťák | 989 m @ 171° | 1125 m @ 166° | 1.14× | 4° | consistent |
| Bubenečská kolej → hotel | 547 m @ 324° | 467 m @ 308° | 0.85× | 16° | consistent |
| ÚTVS Pod Juliskou → hotel | 201 m @ 135° | 241 m @ 158° | 1.20× | 23° | inflated ×1.2 |

**Reading.** The periphery and the north–south axis are roughly right (`Hotel→Kulaťák` 1.14×, `Bubenečská→hotel` 0.85×), but **every campus-core distance is inflated**: NTK→Kulaťák 1.54×, NTK→rektorát 1.83×, NTK→CIIRC 2.30×, FSv→FIT 3.57×, spawn dorm→metro 1.73×. `metro→Kulaťák` is **38° off** (real due east, game south-east) because the plaza was moved south while the metro was not. Local pairs (real <12 tiles) are **1.40×** too far apart while all pairs average **1.02×** — the map keeps its overall size but explodes the campus core outward.

**Streets.** Real Technická tiles have a 40.9° principal axis vs the contract staircase's 45.8°; corridor vertices sit a mean 0.95 tile from the real street (max 2.24). Evropská: 174.0° vs 175.7°, mean 0.93, max 3.16 within the grid. The staircase stylisation is faithful enough; **the only badly off street is the Kulaťák ring** (§4).

---

## 6. Root causes

| id | cause | evidence |
|---|---|---|
| **R1** | **v1 pins freeze a pre-pin layout** | `v1_pins`; `gen-world-contract.mjs:165-191,453`. 1/23 correct, 20/23 >50 m. |
| **R2** | **Footprints oversized** — median 1.9× area, up to 50× on the small buildings | §3.2. The campus row (rektorát 33×45 m, CIIRC 41×124 m, NTK 87×87 m) cannot be drawn at these sizes and stay in place. |
| **R3** | **Packer gap rule + displacement caps** | `gen-world-contract.mjs:48-55`. Non-pinned buildings move up to 14 tiles (campus) / 6 (edge) to keep a 1-tile gap. Median wave error is only 1.06 tiles, but oversize footprints push neighbours outward (`ustav_organicke…` +7.5 E because the mis-pinned menza occupies its site). |
| **R4** | **Ground-truth defects** | (a) Kulaťák = a tram-stop node; (b) the two tram stops and the sports court have no OSM coordinate (`source_tile: null`). The clamped `letensky_zamecek` is intentional (real tx 161.7 > 159). |
| **R5** | **`displacement` metric under-reports** | §3.3, 10 buildings. |
| **R6** | **Minor**: 2.7% tile anisotropy; road polylines flattened in OSM-way-id order (`docs/research/osm/README.md`, deviation 3) | corridors are stylised but stay within ~1–2 tiles except the Kulaťák ring. |

**Mirroring / rotation:** none. Real-vs-game coordinate correlations are +0.99 (x) and +0.99 (y) (no mirror), and the best-fit similarity rotation is **+0.36°** (no block rotation).

---

## 7. Would a re-projection fix it?

Two different things, two different answers:

- **A global affine correction — no.** Fitting a similarity transform (real projected tiles → game centres) gives scale **0.998**, rotation **+0.36°**, and still leaves **4.81 tiles (121 m) RMS**. The errors are per-building and cancel globally (mean Δx −0.02, Δy −0.09 tiles), so no single shift/scale/rotation repairs them.
- **Recomputing every anchor from lat/lon and placing there — yes.** The projection already produces the correct anchor for every building; the error comes from the pins and the packer. Make the projection the placement and the map is right.

---

## 8. Options for Google-Maps-accurate placement

### Option A — re-project at the current 160×112 grid *(recommended)*

**What changes**
1. Placement = `round(proj(real centre)) − floor(w/2, h/2)` for all 40; **no pins, no 1-tile gap** (allow touching).
2. Footprints = the real `footprint_tiles` already computed in `docs/research/osm/tile-coords.json` (min 1×1); multi-wing complexes keep one combined footprint.
3. Kulaťák = the real square (76.98, 78.08); plaza 10×10 at `[72,73]` (centre 77, 78) so the footprint covers the real bbox (9.3×9.8 tiles).
4. Corridors re-derived from the real polylines, keeping the axis-aligned stylisation.
5. Zones re-derived around corrected anchors; spawn moved to the true dorm door.

**Feasibility (measured).** At true footprints and true centres there are **3 colliding pairs** — `fel`/`ntk` 1×1, `fit`/`menza_studentsky_dum` 1×2, `masarykova_kolej`/`masarykuv_ustav` 1×3 — each a one-tile nudge. The other 34 placements are free. Six buildings have a real dimension below one tile and are clamped to the 1-tile minimum on that axis.

**Accuracy.** ≤1 tile (≤25 m) for every building and landmark; footprint within ±0.5 tile of reality.

**Visual.** Median building 2.3×2.2 tiles = **37×35 px at 16 px/tile**. If that reads too small, raise `TILE_SIZE` 16→24 or 32 (render-only; map 3840×2688 or 5120×3584 px, no gameplay change).

**Cost.** `scripts/gen-world-contract.mjs` gains a `--geo-exact` placement mode (~60–100 lines) + plaza/zones; regenerate `docs/contract/world-contract.json`; re-baseline `v1_pins`, `spawn`, slice anchors, `scripts/verify-*-teleport.mjs`, `tests/verify-qa-sweep.mjs`, `verify-station-adapter.mjs`, `verify-studio-tiers.mjs` (invariant-16 asserts the old values); update the hardcoded plaza tile in `src/multiplayer/onlineArena.js:349,356`; review the 6 one-tile sprites and the 3 shrunk campus rows (art is procedural — `src/art/buildings/helpers.js` derives every sprite from `w×h`, so nothing is redrawn by hand); re-check the ~40 hardcoded tile pairs in `src/`. **Estimate: 1–2 focused days, low risk, no renderer or grid change.** Save-version bump (old tile positions break).

### Option B — enlarge the grid so the current art is true-scale

- To keep the **median** current footprint true, the grid must grow ~1.2–1.7× per axis (the median game/real linear ratio is 1.69 in x, 1.20 in y → 160×112 becomes ≈270×135); to keep the **largest** current footprints true (`dejvicka_kolej` 7 tiles for 24 m) it would need 7–13×, so the outliers must shrink anyway.
- Practical version: **3×** = 480×336 (161k tiles vs 17.9k; 16 px → 7680×5376 px). NTK's 10 tiles then ≈ true 87 m.
- **Cost:** 9× tile arrays/memory, 3× walking distances in tiles, every hardcoded tile-pair literal (~40 in `src/`), `config.js` MAP_W/MAP_H, zones, corridors, NPC schedules, world/minimap, collision masks, save format, the whole test suite. High regression risk.
- **Accuracy:** ≤1 tile at 8.5 m/tile — better than needed for "Google Maps at this scale", i.e. it buys accuracy the projection already has.
- **Verdict:** only if bigger sprites are a product requirement.

### Option C — hybrid: true anchors now, shrink only what collides

- Put every building at its true projected centre; keep current footprints in the periphery; shrink only the campus core (NTK, rektorát, CIIRC, FEL, FS, FSv, FIT, VŠCHT, dorms, menzy) where the 26 overlaps occur.
- **Accuracy:** ≤1 tile positions; footprints stylised (1.5–3×) in the periphery, true in the core.
- **Cost:** ~60% of Option A's contract work, no art review outside the core. **≈1 day.**
- **Risk:** two footprint conventions in one map; the core/periphery seam may look inconsistent.

### Option D (rejected) — keep everything, add per-building nudges

Centres can be made exact but the **26 overlaps remain**, so buildings visually merge. Fails the "as in Google Maps" test.

### Comparison

| option | grid | accuracy | art | code blast radius | effort |
|---|---|---|---|---|---|
| **A** true-scale re-projection | 160×112 unchanged | ≤25 m | procedural, resized | contract + pins/tests + 1 arena constant | 1–2 days |
| **B** enlarged grid | 480×336 (3×) | ≤8.5 m | unchanged | config, all tile constants, schedules, saves, tests | days–weeks |
| **C** hybrid | 160×112 unchanged | ≤25 m | resized in core only | contract + pins/tests | ~1 day |

---

## 9. Recommendation

**Option A.** It delivers what was asked — every building at its real position at true scale — at the current grid size, with the smallest blast radius: one generator mode, one contract regeneration, re-baselined pins/tests, no renderer or grid change. The Kulaťák fix and the square-tile constant are one-line riders. If keeping today's visual bulk matters, ship **C** first and A later.

**Order of work** (each step independently shippable, smallest first):

1. **Fix the Kulaťák ground truth** — `dejvice-landmarks.json:292-296` → `50.10057, 14.39542`; move the plaza to `[72,73]` 10×10 (centre 77, 78) and rebuild the ring. Removes +3.0 E/+6.9 S tiles and cuts the ring error from 9.4 to ~1 tile. *(Minutes.)*
2. **Fix `tram_stop_dejvicka`** — either rename to "Vítězné náměstí" and move to (77.3, 83.1), or move to the real Dejvická stop (63.4, 79.1). *(Minutes.)*
3. **Drop the v1 pins** and regenerate with current footprints — median error 4.5 → ~1.1 tiles, at the cost of new save/teleport baselines. *(Hours.)*
4. **Switch to true-scale footprints (Option A)** — closes the remaining 1.5–6× scale error and the 26-fit problem. *(1–2 days.)*

---

## 10. Reproduction and limits

**Recompute the placement table** (repo root, `python3`; no third-party packages):

```python
import json, re
C = json.load(open('docs/contract/world-contract.json'))
EB = json.load(open('docs/research/osm/extract-buildings.json'))
BY = {e['id']: e for e in EB['elements']}
LM = {x['id']: x for x in json.load(open('docs/research/dejvice-landmarks.json'))}
DLAT, DLON = C['map']['tileDeg']['lat'], C['map']['tileDeg']['lon']
OLAT, OLON = C['map']['origin']['lat'], C['map']['origin']['lon']
P = lambda la, lo: ((lo - OLON) / DLON, (OLAT - la) / DLAT)

def real_centre(b):
    ids = [int(b['osm_way_id'])] if b.get('osm_way_id') else []
    for s in b.get('sources', []):
        m = re.search(r'openstreetmap\.org/way/(\d+)', s)
        if m: ids.append(int(m.group(1)))
    for i in ids:                                  # 31 buildings resolve this way
        if i in BY:
            bb = BY[i]['bounds']
            return (bb['minlat'] + bb['maxlat']) / 2, (bb['minlon'] + bb['maxlon']) / 2
    lm = LM[b['id']]                               # the other 9
    return lm['lat'], lm['lon']

for b in C['buildings']:
    rx, ry = P(*real_centre(b))
    cx, cy = b['tile'][0] + b['w'] / 2, b['tile'][1] + b['h'] / 2
    print(f"{b['id']:42s} d=({cx-rx:+6.2f},{cy-ry:+6.2f}) tiles")
```

`osm_way_id` exists only on the wave buildings; the other OSM way ids sit in `sources[]` as `openstreetmap.org/way/<id>`, which `real_centre()` parses. Multiply Δ tiles by 25.49 m (x) / 24.83 m (y) for metres. The single exception in the table is `vscht`: its reference centre is the **campus** centroid (61.43, 73.05, midpoint of budovy A and C), because the 9×7 game footprint is the campus, not one wing; the snippet prints the budova-C delta (+0.61, −2.84) instead.

**What this audit did NOT do:** no Google Maps data was used (all ground truth is OSM); no new OSM extract was pulled (the T1 snapshot is 2026-12-03); building **orientation** was not audited beyond principal-axis checks, because bounding boxes cannot reveal rotation — a rotated-block check would need full polygon geometry; interiors, NPC paths and quest triggers were not audited.

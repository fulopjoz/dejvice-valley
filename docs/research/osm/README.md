# OSM extracts — Dejvická Valley ground truth (T1)

All queries were run on **2026-12-03** against the public Overpass API
`https://overpass-api.de/api/interpreter` with headers
`Accept: application/json` and `User-Agent: dejvice-valley/0.1 (github.com/fulopjoz)`.
Bbox for all queries: `50.093, 14.368, 50.118, 14.425` (design-doc §4 map area, 160×112 tiles).

## Files

| file | scope | result |
|---|---|---|
| `extract-buildings.json` | all `way["building"]` in bbox | 6,482 ways (208 named) |
| `extract-roads.json` | major roads in bbox (highway=primary/secondary/tertiary plus adjoining named-street fragments: incl. 23 residential, 9 pedestrian, 2 service, 1 cycleway) | 619 ways (609 named, 54 unique street names) |
| `extract-landmarks.json` (extra) | campus POIs: faculty/amenity/leisure nodes and ways, place nodes, parks, `ref:cvut` buildings, pitches, metro station node | 168 elements (39 nodes, 111 ways, 18 relations) |
| `extract-tram-lines.json` (extra) | tram route relations serving the Dejvice stops (Dejvická, Lotyšská, Thákurova, Vítězné náměstí, Podbaba) | 10 relations — lines 8, 18, 20, 26, night 91 (each line appears twice: both directions) |

Buildings query (archived verbatim):

```
[out:json][timeout:90];
way["building"](50.093,14.368,50.118,14.425);
out tags bb;
```

The roads / landmarks / tram queries targeted the scopes in the table above; their exact
QL text was not archived — scope statements above were verified by inspecting the
returned elements (type/`highway`/tag distributions). All seven target streets
(Evropská, Jugoslávských partyzánů, Thákurova, Technická, Studentská, Podbabská,
Koulova) are present in `extract-roads.json`.

## `project-to-tiles.mjs`

`node project-to-tiles.mjs` reads `../dejvice-landmarks.json`, `extract-buildings.json`
and `extract-roads.json` and writes `tile-coords.json`. Grid constants (single source of
truth, top of the script): `ORIGIN_LAT=50.118`, `ORIGIN_LON=14.368`,
`TILE_DEG_LAT=(50.118-50.093)/112`, `TILE_DEG_LON=(14.425-14.368)/160`,
`tx=round((lon-ORIGIN_LON)/TILE_DEG_LON)`, `ty=round((ORIGIN_LAT-lat)/TILE_DEG_LAT)`
(north = low y). Output last run: **27 landmarks, 208 named buildings, 54 named roads**.

- **landmarks**: verified entries of `dejvice-landmarks.json`; the script recomputes
  each tile and throws on mismatch with the stored value.
- **buildings**: named elements only; lat/lon = bbox midpoint; `footprint_tiles`
  = `[max(1, round(Δlon/TILE_DEG_LON)), max(1, round(Δlat/TILE_DEG_LAT))]`; id =
  diacritics-stripped snake_case slug of the name, de-duplicated with `_2`, `_3` suffixes.
- **roads**: ways grouped by street `name` (unnamed skipped), segments ordered by OSM
  way id, geometry flattened to tile runs with consecutive duplicate tiles removed —
  the result is one polyline per street name, so a street with disjoint branches
  produces a connected run; split at will if a gap matters to the map.

## Deviations from the brief

1. **Buildings extract uses `out tags bb`, not `out center tags`.** Footprint sizes
   need the bounding box; the centre is derived as the bbox midpoint in the
   projection script. Element records carry `bounds`, not `center`.
2. **Clamping.** Two landmarks fall outside the grid: Divoká Šárka (50.09932,
   14.32038, ~3.5 km west of the bbox; raw tx = −134) and Letenský zámeček (50.0963194,
   14.4255950, just past the east edge; raw tx = 162). Their tiles are clamped to
   `tx=0` / `tx=159`; `tile-coords.json` keeps `tile_raw` and `tile_clamped: true`
   for both, and their `art_notes` in `dejvice-landmarks.json` carry a render hint
   (off-map destination / east-edge placement).
3. **Extra extracts.** `extract-landmarks.json` and `extract-tram-lines.json` are
   beyond the brief's two required extracts, kept as provenance for landmark
   coordinates and the tram-line sanity check.
4. **Endpoint.** `overpass-api.de` only; the private.coffee mirror returned an HTML
   error page even on a probe and was not used.

# Glossary — Dejvická Valley

- **Landmark candidate**: a real Dejvice place proposed for the map (design doc §5.2), pending source verification.
- **Verified landmark**: a candidate with ≥1 primary source URL recorded in `docs/research/dejvice-landmarks.json`. Only verified landmarks get placed.
- **Slice**: a ticket that cuts one complete playable path through every layer (map, sprites, NPCs, story, QA). See `docs/adr/0001`.
- **Wave**: an additive expansion ticket (buildings, NPCs, content) landing after the first playable slice.
- **CONTRACT-DEJVICE.md**: the world contract — zones, building IDs, footprints, doorTiles, road corridors, module interfaces. Every agent builds against it; regenerate from `config.js`, never trust upstream's stale `CONTRACT.md` numbers.
- **QA hook**: `window.__DEJVICE_VALLEY__` — the debug API (`startGame`, `teleport`, `getState`, …) used by tests and verification.
- **check:i18n**: `npm run check:i18n` — the bilingual parity gate. Fails when `locales/cs.js` and `locales/en.js` key sets differ, or when a module on its scan list contains an unkeyed user-facing literal. Stays green at the committed scan scope.
- **i18n core**: `src/i18n.js` (`t(key)`, `L(cs, en)`, `getLang`/`setLang`) + `locales/cs.js` + `locales/en.js`; language persists in the save.
- **Integration branch**: `feature/dejvice-world` — all ticket work lands here; merged at ship (T10).
- **Integration owner**: the GLM-5.3 main session. Only it merges/pushes; ticket implementers commit on the integration branch.
- **Provenance artifacts**: the raw OSM extract, the tile-projection script and its constants, and `dejvice-landmarks.json` — the traceable basis of every map coordinate.
- **Rival**: the Czech startup-bro foil character (counterpart of upstream's Chadwick Vance).

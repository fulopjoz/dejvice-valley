# ADR-0001: Fork Berkeley Valley's engine, rebuild the world content layer

Date: 2026-12-03 · Status: accepted

## Context

We want a cozy Stardew-style browser game about the CTU Dejvice campus. Options:
build a game engine from scratch, or fork Berkeley Valley (MIT, 50,427 lines,
zero runtime dependencies, fully procedural art/audio, a `CONTRACT.md` swarm
contract and a QA debug hook designed for multi-agent development).

## Decision

Fork `tigerjpeg/berkeley-valley` @ `71c9752` and keep its engine layer (renderer,
camera, input, player physics, NPC system, state, procedural audio, UI shell,
multiplayer) as-is. Rebuild only the world content layer: `config.js` map/zones,
`world/mapData.js`, building sprites, roster, story/quest content, and strings.

Execution is slice-first (see the design doc §7): one complete playable corridor
first, then additive expansion waves — never a "rebuild everything" blob ticket.

## Boundary amendments (recorded 2026-12-05, T9 review)

The engine layer is not bit-identical to upstream. Recorded deviations, all
content-driven, none changing render/input/physics semantics:

- `src/entities/npcSystem.js` — the schedule table was introduced and
  re-pointed to Dejvice venues for the `DEJVICE_ROSTER` students (T3,
  `6440302`), and a time-driven retargeting pass over those roster NPCs was
  added (T7); `triggerSproulBoothBuzz` renamed `triggerBoothBuzz` (T8);
  `getAllNpcs` exported for the QA hook. The rival's booth canvas
  (`getRivalBoothCanvas`) is an additive renderable.
- Dead Berkeley content inside engine files was deleted rather than preserved
  (T7/T8: landmark dispatches, lecture/library rosters, commerce chains) after
  zero-dispatch verification — the deletion rule from the fork standard.

Anything beyond content re-pointing, deletion of dead surface, and additive
exports still requires a new ADR.

## Consequences

- Upstream `CONTRACT.md` §1 is stale (160×112 vs the actual 200×140 config) —
  we regenerate our own contract from code, never trusting upstream doc numbers.
- Upstream's `verify_*.mjs` suites assume the author's macOS environment — they
  are ported (CHROME_PATH, repo-local artifacts) rather than trusted.
- Staying close to upstream's engine keeps future upstream improvements mergeable.
- Map geometry comes from OSM (Overpass) via a committed projection script —
  no coordinates from model memory.

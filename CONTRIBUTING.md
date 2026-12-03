# Contributing to Berkeley Valley

Thanks for wanting to help expand **Berkeley Valley**! The codebase is organized into clean ES modules so students, alumni, and pixel artists can easily add new buildings, shops, characters, blueprints, quests, or minigames.

---

## Getting Started

1. Fork this repository and clone your fork locally.
2. Install dependencies and start the dev server:
   ```bash
   npm install
   npm run dev
   ```
3. Read [CONTRACT.md](./CONTRACT.md) to see the `200×140` tile coordinate system, existing building IDs, and module boundaries.

---

## How to Add New Content

### 1. Adding a New Berkeley Building or Shop
1. **Place the footprint** in `src/world/mapData.js` (ensure zero overlap with existing buildings and connect `doorTile` to a walkable sidewalk or path).
2. **Draw the pixel sprite** in the matching module under `src/art/buildings/`:
   - `campusCore.js` — Central UC Berkeley landmarks
   - `campusOuter.js` — Outer campus halls, athletics & hills
   - `downtownShops.js` — Downtown Berkeley & Gourmet Ghetto
   - `southsideAndDorms.js` — Southside, Northside & residence halls
   - Stay on the crisp `1×` logical pixel grid (`16 px/tile`), use warm colored outlines from `src/art/palette.js`, and include both `baseCanvas` (day) and `nightCanvas` (glowing windows/signage).
3. **Add the interaction / shop menu** in `src/gameplay/interactions.js` (and any new food/drink items in `src/gameplay/state.js`).

### 2. Adding a New Campus Character (NPC)
- Add an entry to `BERKELEY_ROSTER` in `src/entities/roster.js` with a valid walkable `homeTile`, appearance parameters, major, story, greeting, and favorite Berkeley food.

### 3. Adding a New 3D-Printed Blueprint or Quest
- Add new startup blueprints or skills in `src/gameplay/startup.js` (and a matching 16×16 pixel icon in `src/ui/hud.js`).
- Add new quests in `src/gameplay/quests.js` and link them to one of the 5 storyline milestones.

---

## Before Opening a Pull Request

- Run a clean production build to ensure zero bundling errors:
  ```bash
  npm run build
  ```
- Keep all pixel art crisp (`imageSmoothingEnabled = false`, no mixels) and check that desktop (`1280×720`) and mobile (`390×844`) layouts remain overlap-free.
- Include a screenshot of your new building, character, or feature in your PR description!

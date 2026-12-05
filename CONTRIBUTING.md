# Contributing to Dejvická Valley

Thanks for wanting to help expand **Dejvická Valley**! The codebase is organized into clean ES modules so students, alumni, and pixel artists can easily add new buildings, shops, characters, blueprints, quests, or minigames.

---

## Getting Started

1. Fork this repository and clone your fork locally.
2. Install dependencies and start the dev server:
   ```bash
   npm install
   npm run dev
   ```
3. Read the **generated** contract at [`docs/contract/CONTRACT-DEJVICE.md`](./docs/contract/CONTRACT-DEJVICE.md) (from [`docs/contract/world-contract.json`](./docs/contract/world-contract.json)) to see the `160×112` tile coordinate system, the 40 building IDs, module boundaries, and the 17 invariants. Regenerate with `node scripts/gen-world-contract.mjs` — never hand-edit the generated files.

---

## How to Add New Content
### 1. Adding a New Dejvice Building or Shop
1. **Do not hand-edit `src/world/mapData.js` directly** — it derives from the
   generated contract. Add the building to the world-contract source
   (`scripts/gen-world-contract.mjs` inputs + the OSM projection data),
   regenerate (`node scripts/gen-world-contract.mjs`), and verify with
   `node scripts/check-world-contract.mjs`. The door must land on a walkable tile.
2. **Draw the pixel sprite** in the matching module under `src/art/buildings/` (the themed bake modules — see the file headers for the venue groupings).
   - Stay on the crisp `1×` logical pixel grid (`16 px/tile`), use warm colored outlines from `src/art/palette.js`, and include both `baseCanvas` (day) and `nightCanvas` (glowing windows/signage).
3. **Add the interaction / shop menu** in `src/gameplay/interactions.js` (and any new food/drink items in `src/gameplay/state.js`).
4. **Every user-facing string goes through `t()`/`L()`** in both `locales/cs.js` and `locales/en.js` — `npm run check:i18n` enforces parity, key existence, and the call-arg literal classes.

### 2. Adding a New Campus Character (NPC)
- `DEJVICE_ROSTER` is derived (via `sliceNpcSlots()` in `src/entities/roster.js`) from the generated contract's NPC slots — add the character through the contract's profile source + the locale name/dialog keys, then regenerate.


### 3. Adding a New 3D-Printed Blueprint or Quest
- Add new startup blueprints or skills in `src/gameplay/startup.js` (and a matching 16×16 pixel icon in `src/ui/hud.js`).

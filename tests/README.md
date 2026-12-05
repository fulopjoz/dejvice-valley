# Tests — Dejvická Valley

QA suites live here. The repo's `tests/verify-*.mjs` files are the Dejvice-flavored
battery; the legacy CDP suites (see "Retired legacy CDP suites" below) were removed.

## Running the battery

```bash
npm ci

# Pure Node (no browser) — fast, no Chrome needed:
node scripts/check-i18n.mjs
node scripts/check-world-contract.mjs
node scripts/check-studio-walkability.mjs
node scripts/verify-npc-schedule.mjs
node scripts/verify-slice-teleport.mjs
node scripts/verify-wave-a-teleport.mjs
node tests/verify-roster.mjs
node tests/verify-save-migration.mjs
node tests/verify-tier-gates.mjs
node tests/verify-station-adapter.mjs

# Browser (playwright-core + headless Chromium; default discovery is
#   CHROME_PATH → DV_CHROMIUM → ms-playwright headless shell → /usr/bin/google-chrome).
#   Build first, or pass --skip-build if you already built dist/:
node tests/verify-i18n-live.mjs
node tests/verify-studio-tiers.mjs
node tests/verify-minigame-chain.mjs
node tests/verify-quest-chain.mjs
node tests/verify-rival-arc.mjs
node tests/verify-finale-smoke.mjs
node tests/verify-qa-sweep.mjs   # the T8 sweep — see the README env doc
```

## Environment (documented for clean checkout)

| Variable        | Default                    | Meaning                                        |
| --------------- | -------------------------- | ---------------------------------------------- |
| `CHROME_PATH`   | `/usr/bin/google-chrome`   | Chrome binary for the CDP/playwright suites    |
| `DV_CHROMIUM`   | —                          | Fallback for the hyphen-named suites (legacy)  |
| `QA_SCREENSHOT_DIR` | `<repo>/artifacts/qa`  | Screenshot directory for the T8 sweep           |
| `QA_URL`        | spawn own preview          | Override target URL if you run a custom preview |
| `QA_PORT`       | `4183`                     | Port for the sweep's own `vite preview`        |

Every suite either spawns `vite preview` on its own port (or waits for one you
started) and drives the game via the `window.__DEJVICE_VALLEY__` QA hook. The
sweep writes artifacts under `artifacts/qa/` (gitignored; generated, never
hand-edited).

## Suites that RETIRE with reasons (T8, 2026-12-05)

| File (deleted)                   | Why retired |
| -------------------------------- | ----------- |
| `tests/verify_valley.mjs`        | Berkeley-era CDP suite (legacy teleport, references deleted Berkeley shops). Out of battery since T3. Replaced by `tests/verify-qa-sweep.mjs` + the hyphen-named battery. |
| `tests/verify_mega_expansion.mjs` | Same class — Berkeley-era 200x140 "Mega-Expansion" surface, references deleted Berkeley shops. Deleted, not ported; the Dejvice contract (160x112, 40 buildings, 8 landmarks) has no analogue. |
| `tests/verify_all36.mjs`         | Same class — Berkeley-era all-36-buildings visual sweep. Kept no Dejvice-flavored path alive; superseded by the T8 sweep (all 40 contract buildings, day + night, 0 console errors). |
| `tests/verify_founder_storyline.mjs` | Same class — Berkeley-era founder storyline / SkyDeck HQ CDP suite (presets, majors, SkyDeck ids that no longer exist). Deleted; replaced by the hyphen battery + the T8 sweep. |

None of these suites could be honestly "ported" to green without re-authoring them
against the Dejvice contract — that is exactly what the T8 sweep + the hyphen-named
battery do. If a future ticket needs a Berkeley-era render check, re-author it from
the contract (or rename to `verify-<surface>` and run it) rather than resurrecting
these files.

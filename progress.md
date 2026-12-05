
## T9 — two-axis adversarial review + fix waves (CLOSED 2026-12-05, #11)

**Verdict arc:** both axes FAIL round 1 (4 I + 3 M standards; 2 C + 3 I + 1 M spec) → fix wave A (gameplay, inkling) + B (i18n content, inkling) + controller items (15 commits) → FAIL round 2 narrowed (1 I + 4 M; 1 C NTK dual-use regression + 3 smaller) → fix round 2 C + controller → PASS ×2 → delta-confirm PASS ×2 on final HEAD 6636077.

**Landed:** NTK tier-entrance venue semantics (P1) + its round-2 dual-use restructure (study flow preserved at tier≥2, Q4 completable — probe-verified); demo-day pitch-guard negative case; transit player-movement to contract targets; 14 dead Berkeley dispatches + dead sliceData exports deleted; arena/campusGames canvas keying + SCAN_LIST; inflection-free CS templates; 48 map.desc descriptions; craft UI/HUD keying; scanner shape extension (fillText class — caught 6 real literals incl. CS compass S/TY marker); 11+1 blueprint name/shortName/tagline pairs; ADR-0001 boundary amendments + 'amended' generator parity; runtime renames; gift-path ReferenceError + reversed toast fixed; Hotel International provenance (Koulova).

**Park ruling:** S7 commit hygiene — pushed history immutable (task-9-rulings.md).

**Flake watch:** verify-finale-smoke 'demoDayReady armed' failed once in fix wave 1, passed twice on rerun, no file change — timing race in the suite's arm flow; not papered over. Recurred: no.

**Battery on 6636077:** build, check:i18n (parity + 10 fixtures + Part C), contract 17/17, slice-teleport 5/5+40/40, quest-chain, i18n-live, rival-arc, save-migration, studio-tiers (entrance matrix), finale-smoke — all green.

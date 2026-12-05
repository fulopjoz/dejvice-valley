# T9 SPEC-axis round-2 re-verdict — 82ff90e..cccfe63

READ-ONLY follow-up. No supplied build, parity, contract, or browser gate was re-run. Source inspection and focused in-memory probes covered the four prior findings; no remaining SPEC finding was reproduced.

## Resolution evidence

1. **N1 [C] — resolved.** At tier ≥2, NTK returns the contracted `enter_studio` result plus a `studyOption` (`src/gameplay/interactions.js:370-390`). Main presents that option and routes its selection through the real `runNtkStudySession` interaction (`src/main.js:974-1004`), whose event carries `finals_week` with NTK as the venue. 
   
   **Focused probe run:** using the previous failing order (`productsRefined=1`, `classesAttended=1` → m3/tier 2), real NTK dispatch returned `enter_studio` with `studyOption`; the study path returned `finals_week`; a subsequent venue-`ntk` win set both `study_ntk` and `win_seat_hunt`, and completed `zapoctovy_tyzden`. Tier-1 study behavior remains the direct branch.

2. **N2 [I] — resolved.** Start/tinker/harvest and booth-sale feedback now calls the shared blueprint resolver (`src/main.js:697,715,774`; `src/gameplay/startup.js:362-367,1735-1736,1780`). Refiner-ready, product inventory, and booth rows use `blueprintName(bp)` rather than stored raw product names (`src/ui/dialogue.js:1438,1513,1685`). Raw names remain only inside stored save records, preserving compatibility.
   
   **Focused probe run:** all 12 blueprints have both `name` and `shortName` keys in both locales (zero missing pairs). Czech resolution returned `Tramvajní zvonek` and `Podtácek`, not the former raw English values. The previously cited raw-display patterns no longer occur outside stored records.

3. **N3 [I] — resolved.** The ordinary gift reaction is now `Páni, ${itemName} pro mě?! Děkuji, to je od tebe moc milé!` (`src/gameplay/interactions.js:817`). The former calque is absent.

4. **N4 [M] — resolved.** Both locale subtitles now use the sourced street spelling `Koulova` without the added accent (`locales/cs.js:1078`; `locales/en.js:1077`), matching the contract/research/OSM evidence and raw fallback.

The prior round's fixes for wrong-pitch substitution and frozen-target transit movement remain intact in the reviewed range. Nothing from the four-finding FAIL verdict remains open.

VERDICT: SPEC PASS

# Dejvická Valley

Agent conventions for this repo. Authoritative design:
[`docs/specs/2026-12-03-dejvice-valley-design.md`](docs/specs/2026-12-03-dejvice-valley-design.md) (v1.1).

## Agent skills

### Issue tracker
Issues live in GitHub Issues via the `gh` CLI; tickets use native blocking edges and
the `ready-for-agent` label. See `docs/agents/issue-tracker.md`.

### Triage labels
Canonical five, unchanged: `needs-triage`, `needs-info`, `ready-for-agent`,
`ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs
Single-context: `GLOSSARY.md` at repo root + `docs/adr/`. See `docs/agents/domain.md`.

## Project rules (binding for every agent)

- **No untraceable facts.** Every landmark placed on the map cites a source in
  `docs/research/dejvice-landmarks.json`. No source → not placed.
- **Bilingual from birth.** All user-facing strings are authored as `{cs, en}` via
  `t()` / `L(cs, en)` from `src/i18n.js`; `npm run check:i18n` must stay green at the
  committed scan scope. Czech is the default language.
- **Pixel art stays procedural and crisp.** 16 px logical tiles, no image assets,
  `imageSmoothingEnabled = false`, no mixels; day + night canvases per building.
- **Single integration owner.** The GLM-5.3 main session controls history. Ticket
  implementers commit on `feature/dejvice-world` only; nobody merges or pushes except
  the integration owner.
- **Verifiable done.** A ticket closes only with its evidence artifact (screenshot
  file, build log, test output) referenced in its report file.
- **Gateway discipline.** ≤3 concurrent agents, one tool call at a time per agent.

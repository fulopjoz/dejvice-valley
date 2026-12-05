# Dejvická Valley

A cozy Stardew-Valley-style pixel-art browser game about student life on the
**CTU Dejvice campus in Prague**: your dorm room at Dejvická kolej (Zikova 538/19),
startup dreams, Kulaťák, NTK all-nighters, pogo sticks and rooftop web-slinging.

Unofficial community project, not affiliated with ČVUT.

## Upstream attribution

Fork of [Berkeley Valley](https://github.com/tigerjpeg/berkeley-valley) by
**[tigerjpeg](https://github.com/tigerjpeg)** — **MIT License**
([LICENSE](https://github.com/tigerjpeg/berkeley-valley/blob/main/LICENSE)).

Fork point: commit `71c9752`. Berkeley Valley's engine layer — renderer,
player, wildlife, state, quests, soundEngine, UI — is reused with attribution;
the world content layer (40 buildings, 8 landmarks, bilingual cs/en — 1075+
keys, Czech-first) was rebuilt for Dejvice. See
[ADR-0001](docs/adr/0001-fork-berkeley-valley-engine.md) for the boundary
amendments. This project's own LICENSE is included; upstream's copyright is
preserved above and in the fork history.

## Screenshots

| | |
| --- | --- |
| **Campus overview** (CS default, photo mode) | **Studio interior** (tier 2 — Polytechnic Makerspace) |
| ![Campus overview](docs/screenshots/campus-overview.png) | ![Studio interior](docs/screenshots/studio-interior.png) |
| **Demo Day finale** | |
| ![Finale](docs/screenshots/finale.png) | |

## How to run

Requires Node.js 22 (see [.github/workflows/deploy.yml](.github/workflows/deploy.yml)).

```bash
npm ci             # install exact locked deps
npm run dev        # vite dev server → http://localhost:5220
npm run build      # production build → dist/ (vite `base: './'`)
npm run preview    # serve dist/ → http://localhost:5221
```

The built `dist/` artifact is what ships: `.github/workflows/deploy.yml` builds
it on every push to `main` and deploys it to GitHub Pages.

### Tests

`tests/README.md` documents the full suite — 10 pure-Node + 7 headless-browser
suites, plus the T8 env vars:

| Variable | Default | Meaning |
| --- | --- | --- |
| `CHROME_PATH` | `/usr/bin/google-chrome` | Chrome binary for the browser suites |
| `DV_CHROMIUM` | — | Fallback for the hyphen-named suites (legacy) |
| `QA_SCREENSHOT_DIR` | `<repo>/artifacts/qa` | Screenshot directory for the T8 sweep |
| `QA_URL` | spawn own preview | Override target URL if you run a custom preview |
| `QA_PORT` | `4183` | Port for the sweep's own `vite preview` |

Every suite either spawns `vite preview` on its own port (or waits for one you
started) and drives the game via the `window.__DEJVICE_VALLEY__` QA hook.

## Status

**Playable** — bilingual cs/en, 40 buildings, rival arc, studios, minigames.
See [`docs/specs/2026-12-03-dejvice-valley-design.md`](docs/specs/2026-12-03-dejvice-valley-design.md)
and the [test battery](tests/README.md).

Built by a multi-model agent pipeline on the e-INFRA LLM gateway
(GLM-5.3 orchestration · Kimi K3.1-Pro adversarial review · DeepSeek V4.1 bulk Czech
content · Inkling-2-mini code inspection).

# Dejvická Valley — Cost & Effort Report

Date: 2026-12-06 · Scope: full project through the v2 spec (T0–T10 + v2 research wave) · Committed on `v2-onboarding`

> **Bottom line:** $0 out of pocket (e-INFRA academic gateway — no billing at point of use).
> API-equivalent: **≈ $75 ± 40** (two accounting bases, separately stated below).
> ~0.3–0.45B tokens, ~50 subagents + 1 controller session, 3 days 6.5 h elapsed.

## Cost — two bases, never blended

The harness has two price sheets and they disagree on `mini`; each total below is derived
on its own basis only.

### Basis A — harness `model_usage` sheet (cache-priced, mini = $0)

Source: per-request `model_usage` records in the session transcripts
(`~/.omp/agent/sessions/-tmp/2026-12-03T07-38-…/<Agent>.jsonl`). Sparse but exact:
900 of ~7,500 requests (~12% coverage — e.g. 13 of T9FixA's 246).

| | |
|---|---|
| Exact recorded | **$3.91** — 900 requests, 53.2M tokens (86% cache reads) |
| Scaled (per-model rate × proxy request count) | kimi ≈ $30 · glm-5.3 ≈ $90 · inkling ≈ $15 · deepseek ≈ $13 · mini $0 |
| **Basis A total** | **≈ $60–150** — the glm-5.3 rate rests on 44 sampled records, all context-heavy |

### Basis B — wait-display accounting (list-price flavor)

Source: the per-agent cost displays observed while jobs ran (deduplicated to each
agent's final cumulative figure — the displays re-print on every poll).

| | |
|---|---|
| Exact measured | **$15.80** — 1,540 requests, 20 agents (the largest) |
| Scaled | + unobserved kimi reviews (~740 req × $0.03) ≈ $22 · + inkling/deepseek ≈ $5 · + controller ≈ $30–55 |
| **Basis B total** | **≈ $70–95** |

### Merge

- **API-equivalent total: ≈ $75 ± 40.** The two bases converge there once each is scaled
  on its own prices.
- Correction history, kept visible: an initial "$100 ± 50" ignored that `mini` is priced
  $0 by the harness and that 86% of tokens are discounted cache reads; a later "$20–30"
  ignored ~740 unobserved kimi review requests and the controller entirely. The
  see-saw came from blending the two sheets; this report is the final, unblended statement.
- The dominant uncertainty is the **controller session** (the main glm-5.3 instance —
  ~600–900 requests at 100–200K context each, never itemized on any display).
  Everything else is measured to within a factor of ~2.
- `mini` shows $0.17 (T9FixA) on the wait display but $0.00 in every `model_usage`
  record: the display prices the underlying model at list, the transcript sheet is the
  gateway's own accounting. Not reconcilable from available data — both stated, not averaged.

## Tokens

| | |
|---|---|
| Recorded exactly | 53.2M tokens (input 11.6M · output 1.6M · cache-read 39.9M) |
| **Project total (est.)** | **≈ 0.3–0.45B tokens** |
| Mean per request | ~59K, ~86% cache reads (contexts re-sent each request, cache-discounted) |

Per model (exact sample): mini 27.1M · inkling-2-mini 10.9M · glm-5.3 6.4M · kimi-k3.1-pro 6.3M · deepseek-v4.1-flash 1.6M · glm-5.3-flash 0.9M.

## Time

| | |
|---|---|
| Project window | 2026-12-03 07:38 → 12-06 14:06 = **3 days 6.5 h** |
| 1.0 fork→live (shipped game) | **~2 days 4.5 h** (fork → Pages deploy green) |
| v2 research + spec | ~half a day |
| Subagent runtime | measured 4.6 h across 20 agents + ~8–12 h unmeasured ≈ **13–17 h of agent compute** |
| Controller session | one continuous session, 3,758 records, interleaved with the agents |

## Models used

| Model | Role | Gateway requests (86 h window) |
|---|---|---|
| glm-5.3 | Controller + research | 2,070 |
| mini | Default task agents (fix waves, impl) | 6,521 |
| inkling-2-mini | Substantial implementation (1M-window attempts) | 2,700 |
| kimi-k3.1-pro | Adversarial two-axis reviews | 1,136 |
| deepseek-v4.1-flash | Graphics/geo research agents | 1,685 |
| glm-5.3-flash | Small research/probe work | 546 |

Gateway counts include minor other-session traffic on this machine (~5–10%).
Reviews consistently cost more than implementation per agent
(kimi reviews $1.10–3.35 each vs implementation agents $0.05–0.41).

**~50 subagents** spawned (49 distinct names in the task records) + 1 controller.
**12,238 tool calls** (project-scoped, exact): mini 5,656 · inkling 2,622 ·
glm-5.3 1,748 · kimi 1,247 · glm-flash 542 · deepseek 423.

## How it was delegated

SDD swarm pipeline — one controller session holding all merges/pushes, agents as
disposable workers:

1. **Spec-first**: design doc → GitHub Issues as 11 tickets with blocking edges.
2. **Model routing by job class**: implementation → inkling (1M window), bulk content →
   deepseek, adversarial review → kimi (deliberately out-of-family to break correlated
   errors), controller decisions → glm-5.3.
3. **Disjoint-file parallel fix agents** (T9FixA/B/C pattern): two agents on one branch,
   each staging only their own paths, never `git add -A`.
4. **Verdict arcs, not single passes**: every ticket closed only after review
   FAIL → fix → re-verdict → **delta-confirm on the final HEAD** — the pattern that
   caught real regressions (e.g. the NTK soft-lock introduced by its own fix).
5. **Falsification over assertion**: each fix carries a probe the reviewer re-runs
   (scanner-shape fixtures that caught 6 raw literals live, B14→1st-floor-B room
   resolution, transit position before/after).
6. **Artifact handoff, not telephone**: agents write files and return paths; the
   controller reads just-in-time.
7. **Free compute discipline**: everything on the academic gateway; Metacentrum untouched.

Failure modes hit and worked around: inkling routing collapsed to 131K windows on ~50%
of spawns (fix: per-finding commit discipline + resume-on-stop); advisory feedback
arriving stale (triage-verify-then-act — it caught the tagline gap after both reviews
had passed); one fix landed uncommitted through a round (the N3 stray — committed as
residue).

## Measurement provenance

- Wait-display costs: deduped from session transcripts via archive grep
  (`\$X · N req` pattern), taking each agent's maximum cumulative figure.
- `model_usage` records: aggregated with correct field names
  (`usage.{input,output,cacheRead,totalTokens,cost.total}`) from the two project
  session dirs; the main session file contributes 296 records.
- Gateway request counts: `einfra-fifo-watch stats 86h` (proxy journal; no token lines).
- Tool-call counts: `archive.stats(by=model, subagents=true)` — project-scoped.
- Agent inventory: 49 distinct names from `task` tool call records.
- Known gaps: no per-request token records exist for ~88% of requests; the proxy
  journal logs requests/latency only; the controller's cost was never displayed.

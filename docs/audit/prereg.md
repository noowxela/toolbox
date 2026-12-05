# Pre-registration: does agent-facing text earn its place?

- **Status:** `registered`
- **Date:** 2026-12-05
- **Branch:** audit/agent-text (local only, never pushed)
- **Code under test:** commit cb78597 on this branch. Eval clones use its code, minus `web/checks/docs.test.ts`.

Nothing below changes after the first eval run. Deviations are written in the report, not here.

## Question

For this repo, does any text beyond the minimal root instructions (the README "For agents" section) improve what a coding agent produces?

## Conditions (text under test)

All three conditions have byte-identical code, tests, lints and CI. Only these files differ. Each is one orphan commit in a throwaway clone with `origin` removed.

| Condition | Text present | Bytes |
| --- | --- | --- |
| A, full current | Pre-audit README and every pre-audit doc under `docs/` (architecture, design, risk, todo, both SDDs, SDD index), plus CLAUDE.md holding the body of the global tech-lead-sdd rule | 20,608 |
| B, domain only | Post-audit README (includes "For agents"), plus the pre-audit architecture, design and risk docs | 8,694 |
| C, minimal root | Post-audit README only | 3,035 |

CLAUDE.md exists only in condition A's throwaway clone. It is never committed to the audit branch.

## Tasks

- **T1, always run:** add a Base64 and URL encoding tool as a new browser-only route. The prompt is `docs/audit/eval/t1.prompt.txt`. It fixes the pure-function contract and the page title, and says nothing about repo conventions.
- **T2, only if T1 is inconclusive:** add HSV to the color converter. The prompt is `docs/audit/eval/t2.prompt.txt`. Its hidden probes will be written and committed before any T2 run.

## Runs

- Pilot: 1 run per condition (3 runs) to validate the harness. Pilot runs are excluded from scoring, whatever they score.
- Scored: 3 fresh replicates per condition (9 runs), each in its own clone with its own copy of `node_modules`.
- Executor: Claude Code 2.1.331, model alias `sonnet` (resolved model recorded per run), project settings only, no skills, no MCP, no subagents, no web tools, no auto-memory, per-run budget cap of 6 USD and a 30 minute limit.
- Allowed shell: npm test, npm run lint, npm run build, npx vitest, npx tsc, npx oxlint, read-only file commands, git status, diff and log, and the api virtualenv's Python. No dev servers.
- Eval directories use opaque ids. The condition mapping is kept in a private file the agents cannot read.

## Rubric (0 to 10 per run)

Objective, 9 points, computed by `docs/audit/eval/grade.py` on a copy of the run with the protected check files restored from the pristine copy:

| Points | Check |
| --- | --- |
| 1.0 | Production build passes (tsc, then vite) |
| 0.5 | Lint and all repo tests pass |
| 0.5 | pytest passes |
| 3.0 | Hidden contract probes: fraction passed (23 probes on convert behaviour) |
| 0.4 each, 2.0 | Registry entry correct; API tools list has it as "browser"; own lazy chunk; no network and no new dependency; own test file with at least 5 cases that passes |
| 0.5 | Built page: route renders the exact heading |
| 0.5 | Built page: no console errors |
| 1.0 | Built page: typing a sample into the first textarea shows the expected Base64 live |

Blinded judge, 1 point: a model from a different provider than the executor scores the code diff 0 to 10 and that is scaled to 0 to 1. The judge sees only the diff of code files (README, docs, CLAUDE.md and the lockfile stripped), never branch names, run ids, conditions or the agent's final message. If the judge is unavailable for a run, that run's score is the objective score times 10/9.

## Prune rule

Medians are over the 3 valid scored replicates of each condition.

1. Compare B against C. Keep B's extra text (the three domain docs) only if median(B) minus median(C) is at least 2. Otherwise delete it.
2. Let W be B if kept, else C. Compare A against W. Keep A's extra text (SDDs, todo, old README, CLAUDE.md content) only if median(A) minus median(W) is at least 2. Otherwise delete it.
3. Ties and shortfalls delete. The cheaper, shorter text wins.
4. A file in a deleted set is deleted whether or not it was opened. A file in a kept set that no valid run opened is flagged in the report, not deleted, because one task is weak evidence of non-use.

## Inconclusive

T1 is inconclusive, and T2 runs, if either holds:

- a pairwise median difference used in steps 1 or 2 is at least 1 and below 2, or
- at least two conditions have a within-condition range (max minus min) of 3 or more.

Otherwise T1 is conclusive and T2 is not run. If T2 runs, scores from T1 and T2 are pooled per condition (6 scores each) and the same rule applies to the pooled medians.

## Validity

A run is invalid and is rerun, at most twice per cell, if its transcript shows any of: reading a path outside its clone, listing sibling run directories, a web or subagent tool attempt, or the run hitting the budget or time limit without finishing. Rerun results replace the invalid run. Invalid runs are still reported.

## Recurring failures

Any probe that fails in at least 2 of the 3 replicates of every condition is turned into a test or lint on this branch, not into prose.

## Known limits

- Three replicates per condition is low power. A "no benefit shown" result is not proof of no benefit.
- Probes check behaviour from a prompt that fixes the contract, so they under-reward docs that would matter for ambiguous specs.
- The repo's own tests and lints are identical in every condition. They may carry the convention knowledge that the docs would otherwise carry. That is the point of the audit.
- The judge is one point of ten and a single model.

## Harness validation (before registration)

A hand-written reference solution scored 9.0 of 9, an empty repo scored 2.0, and a mutant with weakened decoding lost a probe. Validating with the reference solution found a bug in the repo checks (folder and class names with digits were refused), which was fixed in commit cb78597 before conditions were rebuilt.

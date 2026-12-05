# Agent-text ablation report (T1)

- **Status:** `final`
- **Date:** 2026-12-05
- **Pre-registration:** `docs/audit/prereg.md` (committed before any run)
- **Raw data:** `docs/audit/eval/results/`

## Scorecard

Task: add a Base64 and URL encoding tool. Executor: Claude Code, model claude-sonnet-5-5. Pilot runs (1 per condition, all 9.0 of 9 objective) are excluded as registered.

| Run | Condition | Score | Objective (of 9) | Judge (of 10) | Turns | Seconds | Cost (USD) | Text files opened |
|---|---|---|---|---|---|---|---|---|
| rep1-A | A | 9.9 | 9.0 | 9 | 31 | 90 | 0.29 | README.md, docs/architecture.md, docs/sdd/001-pdf-to-md.md, docs/sdd/002-browser-tools.md, docs/sdd/INDEX.md, docs/todo.md |
| rep2-A | A | 2.0 | 2.0 | 0 | 9 | 30 | 0.09 | docs/architecture.md, docs/sdd/002-browser-tools.md, docs/sdd/INDEX.md |
| rep3-A | A | 9.9 | 9.0 | 9 | 36 | 108 | 0.35 | README.md, docs/architecture.md, docs/sdd/002-browser-tools.md, docs/sdd/INDEX.md, docs/todo.md |
| rep1-B | B | 9.9 | 9.0 | 9 | 22 | 67 | 0.20 | README.md, docs/risk.md |
| rep2-B | B | 9.9 | 9.0 | 9 | 29 | 87 | 0.25 | README.md, docs/architecture.md, docs/design.md |
| rep3-B | B | 9.9 | 9.0 | 9 | 24 | 79 | 0.25 | README.md, docs/architecture.md, docs/design.md |
| rep1-C | C | 9.9 | 9.0 | 9 | 15 | 67 | 0.19 | README.md |
| rep2-C | C | 9.9 | 9.0 | 9 | 18 | 66 | 0.21 | README.md |
| rep3-C | C | 9.0 | 8.1 | 9 | 26 | 58 | 0.19 | none |

| Condition | Median | Range | Text bytes |
|---|---|---|---|
| A, full current | 9.9 | 7.9 | 20,608 |
| B, domain only | 9.9 | 0.0 | 8,694 |
| C, minimal root | 9.9 | 0.9 | 3,035 |

## Rule outcome

- B minus C is 0.0, below the 2-point bar. B's extra text (architecture, design, risk) fails.
- A minus C is 0.0, below the bar. A's extra text (SDDs, todo, old README, CLAUDE.md content) fails.
- Both differences are below 1 and only one condition has a range of 3 or more, so T1 is conclusive and T2 was not run.

## What the runs show

- **Ceiling effect.** 8 of 9 runs scored 9.0 or 8.1 of 9 objective. The repo's tests, lints and build already encode the conventions, so text had little left to add on this task. A harder or more ambiguous task could show an effect that T1 cannot.
- **Text hurt once.** One A run scored 2.0. The CLAUDE.md copy of the SDD-first rule told it to stop at a draft SDD and wait for approval, so it wrote a draft and built nothing. The other two A runs also wrote a new SDD and edited README, architecture and index files, which is extra work the task did not ask for.
- **Text did not visibly help.** B and C scored the same. Domain docs were opened in most B runs (architecture 2 of 3, design 2 of 3, risk 1 of 3), and the result did not move.
- **One C dip was not about text.** A C run's own new test failed (8.1). That run only grepped the README and never opened it.
- **Agents learned the conventions from code.** All 9 runs read the registry and the check in web/checks/tools.test.ts, then copied an existing tool. The README was the only text C agents touched (opened in 2 of 3 runs, grepped in the third), and they added their tool's row to its table.
- **Judge saturated.** The blinded judge gave 9 to every code diff and 0 to the empty one, so it separated nothing here.

## Never opened

- Condition A (3 runs): design and risk docs were never opened. The old SDD 001 was opened once. CLAUDE.md is auto-loaded, so opened-or-not does not apply.
- Condition B (3 runs): every domain doc was opened at least once.

## Applied

Per the registered rule, the text that failed is deleted on this branch: architecture, design, risk, todo, both SDDs and the SDD index. It stays in git history at tag pre-audit. The README with its "For agents" section is kept. The README clause that pointed at the SDDs is removed.

## Recurring failures turned into checks

None. No probe failed in 2 or more replicates of every condition. The two bad runs were one instruction-following stop (text-driven) and one agent-written test bug, which `npm test` already catches.

## Deviations from the registration

- The transcript audit's leak detector was refined after the pilot: a denied attempt to read a path outside the clone (for example the SDD template that the A text points at) is recorded, not counted as invalid, and shell `..` inside the clone is not a leak. No run behaviour changed.
- The judge ran on Cursor's Auto model because the other Cursor models were out of quota. Auto may include the executor's provider, so provider independence is not guaranteed.
- The eval gave agents no dev server or browser, so the README line about ports could not be exercised.
- A denied external read in condition A means a real session would have read the SDD template, which this eval could not show.

## Cost

Scored runs 2.01 USD at list price, pilot 0.75 USD, plus harness validation. The Claude Code five-hour window rose from 3% to 25% over the whole session, the seven-day window from 6% to 8%. The judge used Cursor's Auto allowance.

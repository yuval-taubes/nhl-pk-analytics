# Offensive-zone windows · December 13, 2026

This revision affects new ingestion. Do not mix it with earlier rows when estimating trends. No database backfill, model refit or snapshot refresh was performed. Use a separate database and a frozen list of games for comparison. Preserve the prior database and record the code revision, source hashes and ingest date before any reprocessing.

## Interpretation

- A possession is a sequence of observed events, not verified continuous control. Start at an offensive-zone faceoff win, takeaway/recovery, or an observed same-team neutral-to-offensive transition. A shot can be the first event. Do not infer when the puck crossed the line.
- Without evidence of the method, label the transition UNKNOWN_ENTRY. Explicit carry/pass and dump events can supply method labels. The standard feed may yield **zero** classified entries. Models 1 and 4 that require those labels may have insufficient data after refresh. Do not impute a treatment from the shot result. The separate Model 1 entry-attempt heuristic still uses proxies and is not validated by this change.
- Use play order even at tied clocks. Break at period changes, clock reversals, strength changes, whistles, a new faceoff, a known exit or opposing evidence of control. Hits alone do not prove control. Shot ownership uses the shooter's team where known. Count the first attempt, including a goal, exactly once.
- Use the preceding in-window event when the next event belongs outside the window. Duration is the time between included endpoints, not exact possession time. Retain shotless windows longer than five seconds and all shot windows. That filter is selective. Never compute success probabilities from retained possessions alone.
- Use original indices, team and strength for shot linkage, not serial ID ordering. A goal-only window provides no pre-shot coverage.

## Offline comparison

Same archived play-by-play as Phase 0, not a database query. All 3,936 games checked for overlapping windows, count/duration mismatches and period or strength crossings. The baseline reflects the prior local checkout. Strength is away v home. The 5v4 goal cohort requires both goalies and a goal by the five-skater side.

| Season | 5v4 goals | OZ before → after | Goal-ending windows before → after | Timing-screened candidates | Spanning before → after | Faceoff starts after |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 2023–24 | 1,519 | 761 → 1,519 | 334 → 734 | 664 | 148 → 316 | 302 |
| 2024–25 | 1,373 | 630 → 1,373 | 286 → 601 | 575 | 117 → 235 | 217 |
| 2025–26 | 1,444 | 728 → 1,443 | 315 → 639 | 593 | 132 → 258 | 241 |
| Total | 4,336 | 2,119 → 4,335 | 935 → 1,974 | 1,832 | 397 → 809 | 760 |

The defensive-zone exception (game 2025020068, event 158) agrees with the source zone. Of 1,974 links, 76 begin on the goal itself. In the separate timing-screened cohort, a spanning link requires a goal-ending window lasting at least two seconds plus the estimated release-to-goal time. Clock rounding, inferred frame timing and unobserved zone exits remain limitations. Coverage is not accuracy. Only 49 spanning links were non-faceoff starts.

## Validation before adoption

Run `dotnet test Data_ingestion.sln -c Release`. In a separate database compare event counts and orientation, unlinked shots, short windows and entry distributions against a frozen baseline. Review short, long, linked and unlinked sequences. Check both special-teams directions, including 4v3. Re-run the coordinate and manpower diagnostics in [coordinate conventions](coordinate_conventions.md). Do not regenerate training data until reviewed.

The local 30-play review sheet is a failure-discovery sample from 2024–25. Among timing-screened cases with an NHL highlight URL, sample ten each from faceoff spans (214 eligible), other spans (18), and no span (336), then shuffle (seed 20241213). This is deliberately unrepresentative. Review before opening the separate key. Record whether the correct goal is shown, whether the attack stayed in the offensive zone for the two seconds before release, the visible start type, and estimated flight time if observable. Use unknown for an unseen start, cuts, missing video or uncertain timing. A clip that starts too late cannot verify the possession boundary. Have a second reviewer label independently before adjudication. These examples cannot establish accuracy for all possessions or formation effectiveness.

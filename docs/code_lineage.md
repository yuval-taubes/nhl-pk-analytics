# Code lineage and ownership · 13 December 2026

The checkout at 5ad9327 (the local origin/main when cloned) contained the event pipeline, models, API and reports. The first demo baseline is 13562bc, not the first .NET-only commit. Counts describe the pre-release working tree before the v3 documentation and version edits. This is a point-in-time comparison, not proof of every intermediate edit or current upstream state.

| Compared with checkout | Source lines then | Retained | Now | % of original retained |
|---|---:|---:|---:|---:|
| Analytics | 10,049 | 10,024 | 10,878 | 99.8% |
| Ingestion | 3,281 | 2,257 | 2,675 | 68.8% |
| API | 1,074 | 1,047 | 1,164 | 97.5% |
| Frontend including scripts | 7,806 | 7,663 | 16,060 | 98.2% |
| Whole repo including tests and root scripts | 22,278 | 21,054 | 31,133 | 94.5% |

The checkout contributes 67.6% of today's counted lines. All 151 original files are present, 106 unchanged. Against the earlier 1.0 demo, 8,447 of 9,955 lines survive (84.9%). Do not add the two baselines together. Counts are not execution coverage, model equivalence or a measure of quality.

Method: count lines at each revision with git grep -c -e '^' and subtract deletions from git diff --no-renames --numstat --ignore-cr-at-eol REV against the working tree. Count current files using git ls-files --cached --others --exclude-standard. Extensions: cs, py, sql, ts, tsx, js, mjs, css, html, ps1. Include blank lines, tests and comments. Exclude datasets, reports, generated build output and dependency locks. Moves and formatting can count as deletions; unchanged code can still change behaviour when inputs change.

## Usage audit · after the small cleanup

The table above predates the CSS split. Retention is **not** execution coverage. Use these narrower measurements instead of a single repository-wide dead-code percentage:

- **Startup:** the default 2025–26 map requested plays-2025.json and games.json. No report JS, report snapshot, private tracking or live API was required. The season shot export reads MoneyPuck files directly; visiting the map does not run the old models. In a normal Vite production build, entry JS + CSS fell from 419.83 + 96.63 kB to 248.33 + 38.55 kB (146.05 → 89.58 kB gzip). This is a 44% raw / 39% gzip reduction in **initial code and styles**, not all traffic or load time. Both builds used the same data. Most savings are deferred loading, not deleted code. Explorer now loads about 172 kB JS on demand; reports load about 97 kB JS and 54 kB CSS. The portable HTML intentionally embeds everything it needs.
- **Actual browser exercise:** a clean Edge production session visited all six Lab views, filtered goals, opened Scouting, changed a zone and season, then opened Overview, About, Data honesty, Models and all ten archive links. Before cleanup, 2,144 of 2,471 mapped retained App.tsx lines were touched (86.8%). After, 2,029 of 2,446 (83.0%). The change includes skipping old chart code when its source tables are absent. Only original lines that still have a source mapping count. One covered mapping counts as a line hit; that does not mean every branch ran. Untouched lines are **not** automatically removable.
- **Model folders:** of 4,166 original Python lines under models and models_v2, 1,670 are in modules on the v2 runner's import path (1,521 in models_v2 + 146 in model_utils + 3 in the models package initializer). This is a file-level dependency count, not Python runtime coverage. The other 2,496 belong to older models, xG and scouting helpers reached through main.py or run_models.py. The 9 v2 classes match the 9 snapshot model-card keys. The Models overview summarizes 6 selected topics. Legacy results and the 10 archive pages are not additional current v2 models.
- **Infrastructure:** 3,436 original analytics diagnostic lines and 575 test lines are not client code. The API supplies live and export paths; the default static site skips it. Neither a full ingestion, refit nor live PostgreSQL path was exercised. The 67-line Analytics/utils/rink_utils.py had no in-repo Python caller found; check outside notebooks and coordinate conventions before retiring it. Keep the old CLI entry points until their users and reproduction requirements are known.
- **Confirmed cleanup:** removed superseded header, logo, status pill and background styling. Retained shared defaults and reduced-motion rules in base.css, and kept Explorer layout styles in their original cascade order. No model or dataset removed. Dashboard fallback samples are explicitly marked. No unsupported legacy numbers are substituted for missing v2 charts.

To repeat the browser measurement, build locally with hidden source maps in a private temporary output folder; never deploy those maps. Use Playwright Chromium JS/CSS coverage on a fresh map session and a separate full tour as above. Map V8 executed offsets to App.tsx via the generated maps, excluding added lines from zero-context git diff against 5ad9327. Compare build sizes for the entry assets only. Use qa:lab, qa:scouting and the portable qa:lab run for regressions.

## Where changes belong

- [main.tsx](../Frontend/src/main.tsx) mounts [Shell](../Frontend/src/lab/Shell.tsx). The newer Lab is the default view. Extend its existing routes and team context. [App.tsx](../Frontend/src/App.tsx) still powers the reports under More, including Models and Scouting. 2,969 of its original 3,099 lines survive. [useDashboard](../Frontend/src/hooks/useDashboard.ts) handles API and dashboard snapshot access. A working report does not by itself verify a live database.
- The Lab reads season shot files via [data.ts](../Frontend/src/lab/data.ts). [Explorer](../Frontend/src/lab/Explorer.tsx) opens a goal by season and shot ID. The local [Replay](../Frontend/src/lab/replay/Replay.tsx) uses a separate opt-in source because tracking is private and only covers selected goals. Reuse its player selection, transport and [geometry](../Frontend/src/lab/replay/geometry.ts); do not add another rink or a second copy of the calculations. See [handbook](tactical_replay.md).
- [PossessionTracker](../NhlPkIngest/Services/PossessionTracker.cs), coordinate normalization and zone-entry logic account for much of the ingestion change. Follow the [reprocessing rules](possession_reconstruction.md) before comparing old snapshots with new ingestion. Retaining almost all [model code](../Analytics/models_v2) does not mean every view uses a model.
- Maintain the existing regression checks. Run qa:lab for navigation and reports, qa:replay with private inputs for geometry and the production build for separation. Keep private inputs outside Git. Create reviewed source-only checkpoints before major changes; do not bulk-stage local data or credentials.

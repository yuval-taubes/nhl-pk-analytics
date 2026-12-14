# Tactical replay | Analyst and maintenance handbook

Version 1.2 · 13 December 2026 · Private research · 5-on-4 regular-season goals, 2023–24 through 2025–26

**Question:** When Edmonton moves the puck, who moves with it, who stays home, and when does the next option appear? Start with the video. Use the positions to test an explanation. Leave an alternative that a second reviewer can challenge.

## A five-minute shift review

1. Open [Tactical replay](http://127.0.0.1:5173/#/replay) from More, or **Check replay** on a goal in Play Explorer. A link means “check availability,” not “validated.” No matching sequence means no reconstruction for that shot. The private server is required; see setup below.
2. In EDM, 2025–26, Power play, search `2025-12-23`. There are three Draisaitl finishes against Calgary. Watch the NHL highlight first. Write down who moved, when the lane changed, and what the killer might have been protecting. Ignore the numbers until you have a read.
3. **Start** goes to the earliest continuous sample; **−2 s** begins the more strictly checked window. Scrub or use the frame arrows (0.1 s). Zero is the estimated release, not the goal. Play at ¼, ½ or normal speed. Clicking play at the end restarts from the beginning. Pause for identities and passing lines.
4. Edmonton is orange on either side; read the PP/PK legend. Attack goes right, yellow is puck, white ring is the studied attacker. Select a jersey or use the dropdown when players overlap. Selecting a killer inspects that player without changing the studied attacker. Full rink includes the distant goalie. Turn off trails, outline or lanes to simplify.
5. On **Lanes**, choose #97 and #29 as possible receiver. Step through the final pass. On **Coverage**, compare the unit centre and the goalie. On **Review**, save a frame, your film verdict, a correction if needed and a competing explanation. Reopen a note to jump back. Do not infer possession from the selected player.
6. Compare with a counterexample. Sort by east–west or north–south travel; these sorts use exactly the last two seconds, unlike the live one-second panel. Select NHL and All seasons, clear search, then expand **Compare** below the rink. Rows use the active PP or PK role, season and filters. Select a row to see its plays. A date, team or scorer search also narrows the comparison. ARI and UTA are distinct.

### Calgary review anchors

These are analyst hypotheses from the first viewing, **not** machine labels or independently adjudicated film. The original “screen” interpretation was rejected on all three. Net-front proximity does not establish obstruction. Check the [game recap](https://www.nhl.com/oilers/news/game-recap-oilers-5-flames-1-12-23-25) and film separately; player influence, the final touch and credited assists need not be the same thing.

- [P1](http://127.0.0.1:5173/#/replay?shot=2025-205850114): Did a killer move toward McDavid and away from Draisaitl? Follow the **same** defender against both players. Check Hyman's involvement before attributing the last pass. Puck travel: 21.7 ft along the rink, 43.8 ft across it.
- [P2](http://127.0.0.1:5173/#/replay?shot=2025-205850130): Quick slot play. The closest PK skater to the line between #97 and #29 was 0.2 ft away at −1.5 s, 5.2 ft at −0.5 s, 1.6 ft at release. Did the pass actually travel through that window? A release-only snapshot misses the change.
- [P3](http://127.0.0.1:5173/#/replay?shot=2025-205850267): Did the puck change sides faster than the goalie could follow? Check for a loose puck or extra touch. The diagram cannot tell what fraction of the net was open.

## What is actually here?

Source: the [archived NHL goal recreations](https://zenodo.org/records/21608977) and [pipeline schema](https://github.com/eker3777/nhl-tracking-pipeline/blob/main/docs/SCHEMA.md), joined to the local event and shot snapshot. This is a third-party archive of recreation coordinates, not a direct live feed, guaranteed ground truth, or raw sensor access. The release estimate, filtering, interpretation and measurements are ours. The ordinary shot archive can include later seasons; tracking here stops at 2025–26.

| Regular season | Retained goals | With >2 s | Median usable lead-up |
|---|---:|---:|---:|
| 2023–24 | 664 | 662 | 7.5 s |
| 2024–25 | 575 | 571 | 8.9 s |
| 2025–26 | 593 | 593 | 9.2 s |

Frozen Phase 0: 4,336 matched 5v4 goals → 3,407 geometry candidates → 1,832 timing-screened clips (146,970 samples **not** independent plays). Of these, 809 overlap a reconstructed possession over the whole last two seconds: 760 faceoff, 30 turnover, 19 unknown start. No spanning link for 1,023. Overlap does not prove continuous control, a trapped unit or fatigue. Never impute the missing links. See [possession reconstruction](possession_reconstruction.md).

| EDM 2025–26 | Explorer goals | Retained | Games | Links | Median N–S / E–W (ft) | E–W > N–S |
|---|---:|---:|---:|---:|---:|---:|
| PP | 63 | 27 | 23 | 10 | 37.7 / 34.7 | 16/27 |
| PK | 46 | 15 | 14 | 8 | 36.2 / 33.8 | 8/15 |

Both roles combined: 33 distinct games. All 18 EDM links started at a faceoff. Medians are separate, not a median of differences. Counts compare the two rounded distances within each play. No denominator for possessions without a goal. Use this table to find clips, not to rank teams.

## Reading the numbers

Positions are points in feet; x increases toward the attacking goal and y up the normalized diagram. Convert source inches to (x/12 − 100, 42.5 − y/12); rotate **both** axes by 180° when the attacking team goes left, using the recorded home defending side and scorer team. Multiply both by the saved sign to recover the original centred orientation. Do not mix these with adjusted shot locations; see [coordinate conventions](coordinate_conventions.md). The goal centre is (89, 0).

The live window ends at the selected frame and looks back at most 10 intervals (1 s). The first frame has zero history. Charts and trails join samples, not observed paths in between. Display rounds to a tenth; that is not measurement accuracy.

| Display | Calculation and limit |
|---|---|
| North–south / east–west | Sum absolute steps along x / y separately. A return pass adds distance, not displacement. Net shifts instead subtract starting position. A lateral reversal changes sign between y steps of at least 1 ft, ignoring smaller steps. Not a pass count. |
| Speed / change rate | Last planar step × 10; change between consecutive speeds × 10. No vertical puck height or smoothing. A deflection, jitter or tracking error can dominate. |
| Route / traded depth | Sum skater step distances; flag a pair swapping relative x order with ≥1 ft difference at both endpoints. Misses double switches and lateral rotations. Not a system identification. |
| Lines / gap | Shortest distance from any of the four PK skater centres to a finite segment joining two attackers, including endpoints. No goalie, stick reach, passing speed or interception timing. This is not a line from the puck unless it happens to be at the selected attacker. |
| Lane time / rate | Continuous sampled duration ending now with clearance ≥4 ft, potentially longer than 1 s, bounded by clip start. One qualifying frame alone has zero elapsed duration. Four feet is an arbitrary reference, not a validated threshold. Rate is the gap change divided by the live lookback. |
| Who closed? | Gap Δ = change in distance to selected attacker. PK only = same defender's distance change holding the attacker at the earlier point. Negative means closer. This is geometry, not attribution of why either player moved. |
| Shape / coverage | Four PK skaters only. Width and depth are y and x ranges. Cross marks their mean; outline connects points by angle about it. Compactness is mean distance to that centre. A narrow shape can intentionally protect the slot. |
| Gap closed on scorer | Largest nearest-PK distance to the scorer during the live lookback minus current distance. Time since the last occurrence of that peak. The closest player can change. Not proof of recovery, assignment or pressure. |
| Goalie | Depth = 89 − goalie x. Lateral travel sums absolute y changes. Signed shifts are end minus start. Angle change is the smaller endpoint difference of puck bearings from net centre, not goalie rotation. Unstable close to the origin. No evidence of sightlines, stance or pad coverage. |

### Tactical timeline · review cues, not labels

Open [P2 against Calgary](http://127.0.0.1:5173/#/replay?shot=2025-205850130). In Lanes select McDavid and Draisaitl, then expand **Tactical timeline** below the rink. Use each row's Start and End buttons to pause on the two positions. Defender rows also select that killer. At the **end**, the live one-second comparison matches the row. At the **start**, the live panel looks back from that earlier frame. Changing either attacker recomputes the list.

From −1.1 s to −0.1 s, Backlund finished 10.5 ft closer to #97 and 4.8 ft farther from #29. Holding each attacker's starting position fixed, Backlund moved 6.8 ft closer to one and 7.2 ft farther from the other. Check the video: a position change alone cannot tell us whether he reacted to McDavid, the puck or a different threat. The P1 play does **not** meet this specific paired movement test. A shorter move, a stationary defender or an earlier read can be missed.

The timeline reuses the live geometry, comparing 11 overlapping one-second windows ending every 0.1 s from −1.0 s through estimated release. It displays the strongest qualifying example per category, sorted by end time, earliest window on ties. These are exploratory cutoffs for finding film, not validated hockey thresholds:

- Defender: all four changes (closer to the selected attacker, farther from the receiver, with live and fixed starting positions) must be ≥2 ft in the indicated direction. Rank by the smallest of the four changes.
- Lane: clearance increased ≥2 ft. This is a hypothetical segment; no pass or ownership is inferred.
- Unit: absolute PK centre shift across the rink ≥4 ft. Count skaters moving ≥1 ft in that direction.
- Goalie: absolute net lateral shift ≥2 ft. Puck: planar path length ≥10 ft.
- Depth exchange: the selected attacker and a teammate switch order along x, separated by ≥2 ft at both endpoints. Rank by the smaller endpoint separation.

In the frozen 2025–26 Edmonton PP library, #97 and #29 appear together in 22 of 27 clips. With #97 as focus and #29 as target, 8 of those 22 have a defender cue and 12 have a widening lane. Counts can overlap. The pair is not necessarily on the puck. These are selected goals, not a rate per possession. Reproduce with the full-library QA below.

### Is the read sensitive to timing?

Expand **Release check** below the rink. Each row compares the scorer's distance to the nearest killer at the two ends of a one-second interval. The intervals run from −1.2 to −0.2 s, −1.1 to −0.1 s and −1.0 to 0.0 s. Click a row to pause at its end. All three rows stay anchored to the scorer and the estimated release even when studying another player or scrubbing the lead-up. This moves **both** endpoints. It does not test later releases: there are no post-release samples in this export. The three windows overlap; they are not independent trials or a statistical confidence interval.

An increase means more separation. A reversal requires strictly positive and negative changes across the windows before rounding. “Trace” means a nonzero change under 0.05 ft. The larger reversal screen requires at least +1 and at most −1 ft across the three changes; one foot is a reporting convention, not a calibrated error bound. Puck path compares cumulative absolute x and y travel over each one-second window, **not** the two-second library sort or net displacement.

| Timing check | All 1,832 | EDM PP 2025–26 (27) | EDM PK 2025–26 (15) |
|---|---:|---:|---:|
| Gap change reversed sign | 208 | 0 | 3 |
| Of those, ≥1 ft in each direction | 35 | 0 | 0 |
| Nearest PK identity changed at least once in the last second | 676 | 17 | 4 |
| Dominant puck travel axis switched between windows | 206 | 0 | 1 |

These counts can overlap. The identity check uses all 11 samples of the last second, including a switch back. Exact ties use the first player in roster order. A tiny change can switch the nearest skater without a real handoff. Do not turn a stable sign into a validated hockey label. Reproduce with the full-directory qa:replay command below.

**Exercise:** open the first Calgary goal above. Pause at Release, choose #97 as attacker and #29 as receiver, then select #37 Kuznetsov under **Lanes → Who closed?** Yellow segments connect the defender to both players with Lanes enabled. At −1 s the nearest killer was Kuznetsov; at 0 s it was Farabee. The nearest gap shrank 8.1 ft. Kuznetsov's own gap to #29 shrank only 2.8 ft. His distance to #29's **starting spot** actually grew by 4.8 ft. His gap to #97 shrank 5.3 ft while his distance to #97's starting spot changed by just +0.1 ft. This is why a changing gap alone does not establish who drew whom away. Changes use unrounded distances.

For contrast, inspect [Knies against Calgary](http://127.0.0.1:5173/#/replay?shot=2025-201510236): the scorer gains 3.0 ft in the earliest window and loses 2.1 ft in the last. The dominant puck direction switches too. Save the competing reads on film before settling on a description.

### Analyst validation before labels

Use coaching concepts as questions: was the nearest player challenging the puck, handing off a threat, taking away the middle, or protecting the far post? Check the other three killers before naming a mistake. Box, diamond, wedge-plus-one, rotations and broken coverage are hypotheses. A shape can change while the same principle holds.

1. Keep the Calgary teaching cases separate. For the existing 30-play review sheet, watch film without predictions. Record identity, direction, manpower, goalie, puck, release and whether a cut obscures the play. Distinguish set play, rush, rebound, tip, goalie exit and unknown. Check ±2 frames around each landmark where possible; post-release checks need source footage because the player stops at release. Stop on identity or orientation errors and re-audit before extending.
2. Save **Matches film**, **Needs correction**, **Not visible** or **Uncertain** with the frame and explanation. Report disagreements and visibility failures, not just matches. Proposed next gate: independent blind reviewers on 150 accepted and 50 rejected examples stratified by season, direction, shot type and link type, separated by game from development examples. Freeze criteria first; publish timing error distribution, agreement and exceptions before automated tags. This work is not complete.
3. Seek authorized matching non-goal shifts including exits without shots. Apply the same inclusion and measurement rules across outcomes. Keep all goal-derived variables, notes and final-window data out of pressure, xG and training features. Even representative rates would not establish causality.

### Blind film packet · prepared, not scored

From the checkout root with the local audit, the original pilot and the frozen export:

```powershell
python -B Analytics/spatial/prepare_review.py ../work ../outputs/PK-review-30.csv ../outputs/review-200-fresh
```

Use a **new** folder; the script refuses to replace existing sheets. The prepared packet is in the sibling outputs/review-200-blind folder. Give each reviewer only the separate READ-ME-FIRST.md instructions and their own review-A.csv or review-B.csv. Keep coordinator-key.csv and coordinator.json private until both sheets are locked. The script regenerates the data files; copy the instructions separately. Use case IDs, not row order.

The frame for sampling is the geometry cohort with syntactically valid NHL highlight links, excluding the pilot games and named development examples. 3,256 eligible records remained. URLs have not been checked for live availability. Sample one goal per game: 50 included per season plus 17/17/16 excluded from the **strict** release library in chronological season order. Excluded does not imply the timing alone was wrong; a shift, clock or geometry recheck can also fail. Earlier geometry rejects and non-goals are not sampled. Deterministic SHA-256 ordering cycles through available direction × shot type × spanning-link strata; excluded cases are drawn first within a season. These quotas overrepresent uncommon cases. Do not estimate a league error rate from this set.

Before viewing, freeze definitions. Compare reviewers first, then compare to the key. Report unavailable, unobservable and disputed cases separately from errors, with denominators per field and cohort. Review period, teams, manpower, scorer, orientation, puck and goalie visibility. Broadcast direction is camera-dependent; verify camera orientation before comparing with raw rink direction. Only compare release-to-goal durations measured from the same visible contact in real time. For tips, recheck event definitions. Summarize signed and absolute errors and investigate discrepancies exceeding 0.2 s. Do not silently replace missing footage. This video pass cannot prove tracking accuracy for every player, especially on excluded clips; use a separate paired reconstruction check before classification.

## Restart and maintain

Use PowerShell from the checkout root with Node 22.13+ and dependencies installed (tested with Node 24). The data directory is a **sibling of the checkout**, not under public. For the existing export:

```powershell
Set-Location Frontend
$env:PK_REPLAY_DIR = (Resolve-Path '../../work/replay-v1').Path
# Optional: enables the older Edmonton stills in Play Explorer.
$env:PK_REVIEW_FILE = (Resolve-Path '../../work/retake/edm-2025.json').Path
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Use exactly **127.0.0.1**, not localhost. No menu? Check the directory before starting Vite and restart after changes. No clip? Check index and export version; never substitute an adjacent goal. Stop with Ctrl+C. A clean clone lacks private staging data. The old portable HTML and public site do not include this module.

**Notes:** Save before changing plays or filters. Browser storage under `pk:film:1:<game>-<event>` is origin/profile specific. Export all notes downloads a JSON object with version 1 and rows containing sequence, original zero-based frame, status, text, correction, alternative and ISO save time. Editing replaces a note at the currently selected frame. No server sync, history or import. Keep backups with export provenance before changing libraries or clearing browser data. Never treat a different browser's empty list as data loss.

**Data handling:** This is local research, not a grant of rights. Check upstream terms and rights separately before sharing footage, identifiers or derived tracking. Do not commit archives, notes, generated clips or manifests. Vite serves only same-origin loopback GETs for the index and numeric clip names with no-store. This is not authentication. Do not expose the dev server through a proxy or tunnel.

### Re-export from the frozen audit

1. Keep the original private work folder. For each season S (20232024, 20242025, 20252026), keep `nhl-tracking-raw-S.zip`, `manifest-S.jsonl` and the separately verified audit inputs. Follow **work/ph0/README.md** for audit prerequisites. The exporter needs **ph0/quality.csv**, **ph0/accepted-Y.csv** and the revised **retake/current-Y.csv** from the offline possession harness (**retake/Program.cs**), not the earlier pos-Y files. Y is the four-digit starting year. Keep matching **Frontend/public/data/plays-Y.json** snapshots. These prerequisites are not downloaded by the script.
2. Stop the server and back up the old export first. The exporter replaces individual files and publishes the index last, not as one transaction. After failure discard the incomplete generation from use. From the checkout root:

```powershell
python Analytics/spatial/export_replay.py ../work
Set-Location Frontend
npm run qa:replay -- ../../work/replay-v1
npm run qa:lab
npm run build
```

Python 3.12 standard library suffices for the exporter. No Postgres connection. **qa:replay** alone runs synthetic geometry tests; with a folder it checks counts, unique identities, roster/shape constraints, measurements at each frame, independent two-second totals and a Calgary regression. Expected: 1,832 clips / 146,970 frames. Neither the tests nor timing screens validate against video.

3. Inspect **replay-v1/provenance.json** for SHA-256 of exporter, lookup inputs and manifests. Archive members read during export are checked against manifests; verify archive and manifest checksums against the source independently. Retain the audit alongside the export. The expected season totals and possession-link count are deliberate stop conditions. For new seasons make a new version and repeat the audit; don't relax a failed check to fill the library.

### Implementation map and quality rules

- **Analytics/spatial/export_replay.py** joins frozen rows by game/event and year/shot, verifies period, goal time, scorer, teams, strength, home direction and high-confidence shot frame. Release is the audit estimate; align to the event clock by subtracting the frame lag to the goal at 10 Hz. Require both goalies, matching shifts (JSON, HTML fallback), no changes over two seconds, puck within 10 ft of the recorded shot and a near-net sample within 1 s of release and 0.5 s of the goal estimate. This checks consistency, not ground truth.
- Walk backward from release. Stop at a missing or extra entity, invalid rink position, discontinuous timestamp, substitution or step exceeding 6 ft for a player or 18 ft for the puck per 0.1 s. Require at least 21 consecutive frames. Earlier lead-up also checks shift membership but has no separate possession guarantee. No interpolation or post-goal frames. A one-second lookback at −2 s may use earlier context.
- **index.json** is the searchable metadata. Each **game-event.json** stores original first/release frame indices, period, clock, shift source and an ordered roster (11 players sorted by ID). Each spots row is 11 [x,y] pairs in that order followed by the puck; length counts intervals, not rows. Compare frame offsets only within a clip. No time-only joins.
- **Frontend/vite.config.ts** and **src/lab/Shell.tsx** gate local access. **Explorer.tsx** supplies the deep link. In **src/lab/replay/**: Replay loads only the chosen clip; Board draws the rink with Stills markings; geometry computes measurements; Panel presents the hockey context; Notes handles local reviews. **scripts/qa-replay.mjs** guards the core geometry.
- Browser smoke check: Explorer → replay, switch roles and seasons, open a comparison row, pick #97 → #29, step/play/pause, save/edit/reload/export a note in a test profile. Check narrow and desktop layouts. Verify a production build has neither replay route nor private JSON.

**Revision 1.2:** Added tactical timeline inside Replay using the existing geometry. No additional route, data export, model or service.

**Revision 1.1:** Timing.tsx and releaseCheck add three-window comparisons. Lanes now follows an individual killer against two attackers. Same-tab shot links reset the review selection; save notes before navigating. No export schema or training changes.

**Revision 1:** supersedes the three-still pilot for interactive analysis, not its validation status. The original stills, general lab, event history, models and training data remain independent.

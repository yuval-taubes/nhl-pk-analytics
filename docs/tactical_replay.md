# Tactical replay | Analyst and maintenance handbook

## Finding a play again

Click the scorer/date beside the list icon to browse the filtered games. Search within this list by surname, date, opponent or period. Choose newest or oldest games; within each game, goals run in playing order. The goal link identifies the event, not its position in a changing list. The last goal and filters are remembered in the current tab. **Save moment** pauses and bookmarks one frame per goal on this browser and origin. **Saved** shows those goals across teams and seasons. Update or remove a bookmark beside the player controls. Bookmarks are not the film review notes.

Drag the coloured strip to seek. Back/Ahead move one second relative to the playhead; −2 s and −1 s jump to fixed times before zero. Outside interactive fields, use Space for play/pause, Left/Right for frames, Shift + Left/Right for seconds, and [ / ] for neighbouring goals.

## Compare two plays (local only)

Open **Compare plays** beside **Save moment**. A stays on the original goal; **Change B** searches the whole library, even outside the current filters. Saved goals come first, then related goals such as others from the same game. Escape closes the picker or comparison without changing the original playhead.

- With two saved moments, the shared clock reads zero at your chosen frames. Switch alignment to compare estimated releases instead. If either goal lacks an estimated release, automatic alignment uses clip ends, which may be before or after the shot.
- **Lead-up** jumps up to two seconds before zero. **Sync point** returns to zero. Drag the shared bar or step both rinks by 0.1 s. Only overlapping time is available; opposite-end bookmarks may leave just a still image. Both rinks use one playback clock; interpolation changes the display only.
- Pause and select a player to identify them. PK width is the lateral span of the four penalty killers. The other number always measures the scorer's distance to the closest PK skater, not the goalie. Neither tells you whether a defender could reach the puck. After estimated release, the corresponding rink hides measurements.

Example: choose EDM vs CGY, Dec 23 2025, periods 1 and 2. Align estimated releases, click **Sync point**, then step back once. Look at #29's separation and how the nearest defenders moved over the preceding second. This is visual review, not a new team comparison cohort or evidence of causality.

## Viewing versus analysis

The optional local viewing export adds 2,370 clips to 1,832 research clips. Of 4,336 NHL 5-on-4 goal events, 4,202 have playback (1,454 / 1,339 / 1,409 by season). 113 lacked a usable continuous half second, 10 lacked parsed tracking and 11 lacked direction or the goal marker. NHL events and the app's MoneyPuck rows are not identical. A unique game, team pair, period, time and scorer match uses the existing shot link; 26 viewing clips use a separate negative event-derived ID. EDM 2025–26 PP: 63 plays, including 27 analysis clips.

- **Analysis**: existing eligibility rules and release-relative comparisons below. Travel sorts only show these clips.
- **Playback**: zero is the last frame, not verified release. Show observed geometry and estimated control, not timing-dependent tests, notes or team comparisons.
- **Partial**: 360 of the viewing clips stop before the archive goal marker. Their missing frames are not reconstructed. The exporter selects one continuous span with a consistent 5-on-4 roster including the scorer, both goalies and puck; it checks rink bounds, timestamps and step distances. It does not require independent shift agreement or a verified crossing.

The count under **Tactical replay** shows matching goals versus the entire private library. **Show all** clears season, team and search filters while retaining the current goal. Select **All seasons** with EDM to see Edmonton only. PP shows goals scored; PK shows goals conceded.

Playback draws straight-line positions between consecutive 100 ms samples at the display refresh rate. These are visual estimates, not additional observations. Pause, scrub and step to inspect source samples. All metrics, possession decisions, review notes and timing checks use the original 10 Hz clock. No extra tracking files are generated.

Version 1.9 · 14 December 2026 · PK Lab 3.1 · Private research · 5-on-4 regular-season goals, 2023–24 through 2025–26

**Public alternative:** [Practice replay](https://yuval-taubes.github.io/nhl-pk-analytics/#/practice) uses fictional teams and two scripted routes. It shares the rink and analysis code, not the private clips, source checks or saved notes. Practice frames never enter the counts below.

**Question:** When Edmonton moves the puck, who moves with it, who stays home, and when does the next option appear? Start with the video. Use the positions to test an explanation. Leave an alternative that a second reviewer can challenge.

## A five-minute shift review

1. Select **Replay** beside **Play explorer**. With the local library enabled, this opens [Tactical replay](http://127.0.0.1:5173/#/replay); use **More → Practice replay** for the drill. On Pages, offline or without the library, **Replay** opens the fictional drill directly. A private goal link on those builds explains why the goal is unavailable.
   To check a specific goal, use **Check replay** in Play Explorer on the private server. A link means “check availability,” not “validated.” No matching sequence means no reconstruction for that shot. See setup below.
2. In EDM, 2025–26, Power play, search `2025-12-23`. There are three Draisaitl finishes against Calgary. Watch the NHL highlight first. Write down who moved, when the lane changed, and what the killer might have been protecting. Ignore the numbers until you have a read.
3. **Start** goes to the earliest continuous sample; **−2 s** begins the more strictly checked window. Scrub or use the frame arrows (0.1 s). Zero is the estimated release, not the goal. Play at ¼, ½ or normal speed. Clicking play at the end restarts from the beginning. Pause to inspect a skater or see passing lines.
4. Edmonton is orange on either side; read the PP/PK legend. Attack goes right, yellow is puck, white ring is the studied attacker. Select a jersey or use the dropdown when players overlap. Selecting a killer inspects that player without changing the studied attacker. Full rink includes the distant goalie. Turn off trails, outline or lanes to simplify.
5. On **Lanes**, choose #97 and #29 as possible receiver. Step through the final pass. On **Coverage**, compare the unit centre and the goalie. On **Review**, save a frame, your film verdict, a correction if needed and a competing explanation. Reopen a note to jump back. Do not infer possession from the selected player.
6. Compare with a counterexample. Sort by east–west or north–south travel; these sorts use exactly the last two seconds, unlike the live one-second panel. Select NHL and All seasons, clear search, then expand **Compare** below the rink. Rows use the active PP or PK role, season and filters. Select a row to see its plays. A date, team or scorer search also narrows the comparison. ARI and UTA are distinct.

### Did a passing lane widen?

Pause, choose **Lanes**, then select the two attackers. Use the two time buttons or **Watch ¼×**. For tracked clips, laneWindow compares all 16 half-second intervals within the last two seconds and shows the largest change in minimum distance to the straight segment. Ties use the earliest interval; no positive change means no widening. This is a selected extreme, not a typical change. It does not require either player to control the puck.

The main gap follows both attackers. The fixed-line comparison holds their starting positions still and moves only the defenders. It reports how far the original nearest defender ended from that line and whether someone else stepped closer. This is geometry, not a causal attribution. A wider gap does not establish a playable pass, stick reach or a PK error. The live table below uses a separate rolling lookback of up to one second.

In practice the demonstration instead fixes the interval at −1.8 to −1.3 s in both routes. With the original pair the starting gap is 0.7 ft; the end gap is 6.8 ft or 3.2 ft. No finish frames are used for either comparison.

### Follow possession and the finish

Open a goal link or choose a different goal to play once at 1×. Reduced motion starts paused at −2 s. A yellow ring marks **estimated control**; selecting a possession jumps to its first sample and inspects that skater. The time beside it is the span from first to last sample, not a verified time on stick. Gaps remain unassigned, including passes in flight, battles, isolated touches and some one-timers. Repeated names are separate stretches, not necessarily separate possessions. A pass, turnover or assist cannot be counted from adjacent names. The last button identifies the credited scorer at estimated release, not necessarily the last skater in control. NHL assists are listed primary first, separately from estimates.

The retrospective heuristic in **possession.ts** requires the same skater within 5 ft of the puck, at least 1.5 ft clear of the next closest player, for at least three consecutive 10 Hz samples. Goalies compete for proximity but cannot be labelled carriers. The puck's position relative to the skater may change at most 2.5 ft per step and must settle to at most 2.5 ft net change over at least one two-step window. Both teams are eligible. Nothing bridges a failed step. The heuristic looks ahead, ignores stick position and height, and can mistake a loose puck or deflection for control. Thresholds are exploratory. Validate against independent video before using these as labels; never feed them into pre-shot models. This is distinct from the 809 event-level possession links.

In replay-v2, 80,628 of 146,970 samples through release receive a handler. That is **coverage, not accuracy**. Calgary P2: Bouchard → Draisaitl → McDavid, then Draisaitl as scorer. Bahl's brief proximity does not qualify. Use the NHL highlight to check the give-and-go. For a counterexample, compare the P3 assists against the inferred stretches: rapid touches can be absent.

The optional **finish** array adds 7,203 playback-only samples across 1,781 clips. Require the same identities, timestamps at 0.1 s spacing, valid coordinates and the same step limits, stopping at the first sample at x=89–94 ft and |y|≤3 ft within one second after release and ±0.5 s of the archived goal estimate. This is a 2D goal-mouth check, not a verified crossing time or proof of puck height. No extrapolation. The remaining 51 clips and older v1 exports stop at release. Analytic windows, notes, tactical cues and all model inputs stay on the original timeline; **Review release** returns to analysis. The new export is separate from v1. Keep the private directory out of Git and restart Vite with the updated path below.

### Read the puck timeline

Drag the slider, or focus it and use Left/Right for a tenth of a second and Home/End for the endpoints. The status under the rink names the current estimate. The selected player in the inspection menu is **not** necessarily the handler.

| Band | Read it as | Review control |
|---|---|---|
| Yellow with jersey | Sustained proximity and movement consistent with control | Choose a name below the timeline to inspect that skater. Check team as well as number. |
| Blue stripes | Puck moving through open ice, not a verified pass | The Transit arrows jump to the start of the previous or next stretch, skipping the current one. Trails highlights up to the last second of that stretch. |
| Slate | No clear control or transit | Step through by frame; the estimator does not fill in a quick touch, battle or deflection. |
| Green after the release mark | Playback only | Review release returns to 0.0 s. Absent when no finish is available. |

The transit readout shows **net displacement** from the sample immediately before the blue stretch to the playhead. Across is absolute side-to-side change. Toward the goal line or back up ice describes the change in depth in attack-normalized coordinates. It does not measure a complete pass or its length. The Movement panel instead sums travel over its rolling window, so these numbers can differ.

Try Calgary P2 below: **−2 s**, then three frames forward. At −1.7 s the puck has moved 0.4 ft across and 17.3 ft down ice on the way toward McDavid. His estimated control starts at −1.5 s and ends at −0.3 s. The final three samples stay unclear, even though Draisaitl is credited with the goal. For a lateral example, open [Letang](http://127.0.0.1:5173/#/replay?shot=2024-208930110), choose **Release**, previous transit, then three frames forward. At −0.1 s the readout is 16.9 ft across and 3.8 ft toward the goal line. Use the port serving your private export.

### Check a touch

Use **Check quick touches** below Possession or on the finish screen to pause at estimated release and open **Review**. Select a cue to jump to it. **Watch ¼×** plays up to the preceding 0.6 s of tracking once, stops on the cue, and restores the prior playback speed. The three rows compare the nearest player on each side, including goalies, in feet at 0.1 s intervals. Click a row to inspect it. These are distances to tracked player positions, not stick blades. To follow up, step forward manually. The estimated release has no outgoing leg in the analysis.

Read these as questions for the NHL highlight, never as a completed pass:

- **Arrival at release:** did the player shoot immediately, tip a shot or simply happen to be close? The puck approaches an isolated skater at the last sample without enough evidence of sustained control.
- **Sharp turn:** did someone redirect the puck, or was it a rebound, near miss or tracking artefact? The earlier possible-touch rule supplies this flag; see Motion rules below.
- **Puck settles:** was it a reception or a recovery? The previous puck position was more than 5 ft from the player, the puck travelled at least 1.5 ft and closed at least 1.5 ft on that skater in one step, followed by three consecutive samples of estimated control by that skater.

On Calgary P2 at −0.1 s, Bahl (#7) is 2.0 ft from the puck, Draisaitl 6.0. At 0.0 s those gaps are 5.3 and 2.5 ft. Bahl is never awarded possession for that fly-by. Compare P3, where the puck instead meets the settle rule near Draisaitl at −0.2 s. A settle over three samples is not evidence of three separate touches.

Pause and use **Touch seen on film** to save a human read at any pre-release frame or at release. Leave the player unidentified unless visible. Use **Cannot tell** for an obscured play and **No contact** only for a visible miss. Store a timing bracket in Correction / timing if needed. These optional fields (`touch`, `playerId`) extend the existing local notes and JSON export; old notes need no migration. Changing the touch resets the player selection. No automatic identity, possession correction or model feature. These app-assisted observations are not blinded.

### PK read: did the player or the space become less covered?

Select **PK read** or **See PK reaction** after playback. Pick the attacker whose starting location interests you, then choose any of the four penalty killers. **Before**, **Middle** and **After** seek to the same three instants for every skater. **Watch ¼×** plays the full second and stops at After. The table always compares those endpoints, not the live playhead. The white trace follows the selected killer with Trails on; passing lines are hidden inside the window. Markers disappear outside it.

- **Blue dashed circle:** puck position at Middle. Closer means the defender finished nearer this fixed point than he started. The three distances below the table distinguish movement before and after the middle frame. This is not reaction time or distance to a moving puck.
- **Mint dashed circle:** attacker's position at Before. Compare the initial nearest killer to the other three. Did a teammate move closer to that space? Did the smallest gap actually shrink? The last line then finds the nearest killer to the attacker's **new** position. Goalies are excluded. Small differences and ties are not evidence of a switch.

**Calgary P2:** choose #29 and follow #11 Backlund from −2.0 to −1.0 s, around McDavid's estimated control at −1.5 s. Backlund moved 4.4 ft farther from Draisaitl's original location (5.1 → 9.5 ft). But Draisaitl finished 11.4 ft from that location, just 3.3 ft from Backlund. The space opened; the skater didn't gain separation over this interval. **P1:** around the estimated McDavid/Hyman change, Kuznetsov was closest to #29's initial spot at −1.5 s, Farabee at −0.5 s. Check the routes before inferring a handoff. **P3:** no qualifying control change; use Final second.

**Reproduction:** reaction.ts takes adjacent estimated control runs by different PP skaters at most 1.0 s from the previous last sample to the next first sample. Centre on the latter, allowing 0.5 s either side within the final two seconds. The previous run can extend earlier. No intermediate PK control run, confirmed pass, verified reception or causal response is implied. All clips also offer a fixed −1 to 0 s window regardless of estimates. No new model inputs or post-release data. Run qa-replay.mjs on replay-v2 for the counts: 575 qualifying windows across 569/1,832 clips (10/27 EDM PP 2025–26). In 165 of the 575 windows a different killer ended nearest the scorer's initial spot. Overlapping windows and goals from the same game are not independent; these are not rates of successful defensive coverage.

**Why check the gap too?** In P1 the closest distance to Draisaitl's starting spot was 23.5 ft at both endpoints, despite the change in nearest defender. The change of identity alone would miss that detail.

### Calgary: space already there vs space gained

Dec 23, 2025, Oilers vs Flames. Same Edmonton unit and goalie against different PK groups (only Bahl repeats among Calgary skaters). The [NHL scoring sheet](https://www.nhl.com/scores/htmlreports/20252026/GS020585.HTM) identifies the units; the [NHL game account](https://www.nhl.com/news/calgary-flames-edmonton-oilers-game-recap-december-23-2023) identifies the last passes. These are source descriptions, not a new independent film review.

| Seconds to estimated release | P1 closest to #29 | P1 PK width | P2 closest to #29 | P2 PK width |
| --- | --- | ---: | --- | ---: |
| −1.0 | Kuznetsov 21.1 ft | 20.9 ft | Backlund 3.3 ft | 21.8 ft |
| −0.5 | Farabee 19.6 ft | 13.5 ft | Backlund 5.2 ft | 20.8 ft |
| −0.1 | Farabee 14.3 ft | 12.4 ft | Backlund 7.5 ft | 19.5 ft |
| 0.0 | Farabee 13.0 ft | 12.6 ft | Bahl 7.3 ft | 18.7 ft |

**P1, 0:17 left — find the far side.** McDavid's shot, Hyman's recovery and backhand across the crease, Draisaitl arriving opposite. Half a second before release all four killers were on the other side of the rink centre line from #29 (lateral coordinates relative to the middle of the net). Kuznetsov was 2.5 ft from Hyman, Beecher 4.2 ft from McDavid. The puck crossed the middle while Wolf was still on Hyman's side at estimated release. Farabee was closing, but Draisaitl still had room. This is consistent with attention on the puck side; it doesn't establish that a particular defender abandoned #29 because of #97.

**P2, 18:01 left — beat the coverage into the slot.** Follow #29 after the puck goes down to McDavid. Backlund was 2.0 ft away at −1.5 s. As Draisaitl cut inside the gap to Backlund grew to 8.0 ft at zero, with Bahl now closer. McDavid's return feed stayed on the same half of the ice through estimated release. A much shorter window, not a second backdoor play. Proximity to Bahl is not a confirmed touch.

**What to watch:** the units were almost equally wide one second out, but the nearest gaps differed by nearly 18 ft. Width alone misses where the unit is relative to the receiver. Check both separation and whether it is growing. The last-second change is −8.1 ft vs +4.0 ft, calculated before rounding. Re-ending that second at −0.2, −0.1 or 0.0 s preserves both directions. Even allowing independent offsets from −0.2 to +0.2 s, P1 separation is larger and PK width smaller throughout (the positive offsets are a timing check on the finish only, not inputs to analysis). These are skater positions, not stick reach, intent or evidence of tactical effectiveness. Reproduce with the local replay QA below, clips 2025020585-512 and 2025020585-548.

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

Expand **Release check** below the rink. Each row compares the scorer's distance to the nearest killer at the two ends of a one-second interval. The intervals run from −1.2 to −0.2 s, −1.1 to −0.1 s and −1.0 to 0.0 s. Click a row to pause at its end. All three rows stay anchored to the scorer and the estimated release even when studying another player or scrubbing the lead-up. This moves **both** endpoints. It does not test later releases: the playback-only finish is excluded. The three windows overlap; they are not independent trials or a statistical confidence interval.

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

1. Keep the Calgary teaching cases separate. For the existing 30-play review sheet, watch film without predictions. Record identity, direction, manpower, goalie, puck, release and whether a cut obscures the play. Distinguish set play, rush, rebound, tip, goalie exit and unknown. Check ±2 frames around each landmark where possible; post-release checks need source footage even if a tracked finish is available. Stop on identity or orientation errors and re-audit before extending.
2. Save **Matches film**, **Needs correction**, **Not visible** or **Uncertain** with the frame and explanation. Report disagreements and visibility failures, not just matches. Proposed next gate: independent blind reviewers on 150 accepted and 50 rejected examples stratified by season, direction, shot type and link type, separated by game from development examples. Freeze criteria first; publish timing error distribution, agreement and exceptions before automated tags. This work is not complete.
3. Seek authorized matching non-goal shifts including exits without shots. Apply the same inclusion and measurement rules across outcomes. Keep all goal-derived variables, notes and final-window data out of pressure, xG and training features. Even representative rates would not establish causality.

### Possession film pilot · 30 highlights sampled, plus one teaching clip

Single AI review of selected real-time broadcast frames, not blind adjudication. Highlight titles and descriptions could cue identity. The Calgary example was already familiar. Record elapsed seconds from the start of the highlight (no ads), not the game clock. Within an uninterrupted real-time angle, choose an approximate release anchor from film, mark visible settled handlers by team and jersey, free puck and obscured moments **before** comparing with the replay. Do not slide the anchor to maximize agreement. If the critical touch cannot be isolated, give a bracket and exclude the entire play from primary counts. Do not use assists to complete a sequence.

Of 30 pilot games, 16 had unresolved timing (40 observations, unscored). Of 41 observations from the other 14, 17 were unclear and three outside tracking. Twelve games supplied gradable moments. **13 identifiable handler observations across nine games**: 12 central matches (eight stable across ±0.2 s, two sensitive, two partial), one stable no-call, no wrong names. **Eight free puck observations**: eight no-calls (seven stable, one sensitive). The separate teaching play had three stable handler matches. Not an accuracy estimate: moments were selected, correlated, attack-heavy and biased toward visible finishes. No independent adjudication or continuous annotation. This does not complete the separate zone, roster and clock audit.

The initial four-game snapshot remains in possession-pilot.json. In the full private possession-30.json an observed jersey failed roster validation. Preserve the failed input, mark the jersey unclear in a reviewed copy and log the conflict; never substitute the nearest player's number. See the sibling outputs/PK-possession-30.md for comparisons. Do not adjust thresholds on this evidence. Seek independent review of initial shot vs scoring touch and near-misses before any automated pass or one-timer labels.

**Motion rules:** reviewMotion.ts keeps every control call and tests unassigned frames. Transit requires two consecutive steps ≥1.5 ft with direction cosine ≥0.94 and no player within 5 ft at the centre. An isolated skater (same 5 ft / 1.5 ft separation gates as control) near a turn of at least 60° with ≥1.5 ft on each leg and a distance minimum ≥1 ft below both neighbours can trigger a possible-touch review cue. At the endpoint an approach without an outgoing leg can only suggest arrival. Cues do not establish contact, possession or pass direction. In the eight free-puck checks seven showed transit and one a conflicting possible touch. The latter needs a second angle. These exploratory rules were developed after seeing the pilot; there are no verified quick-contact labels. Across 146,970 samples: 80,628 control, 40,364 transit, 338 possible touches (306 clips), 747 arrivals and 24,893 unresolved. Counts describe algorithm behaviour, not hockey events.

In replay, timeline.ts preserves the control runs and shows transit in 1,824 of 1,832 clips. It folds possible touches and arrivals into **Unclear** (25,978 samples including unresolved), then appends the playback-only finish. No speculative contact labels reach the rink, and none of these estimates enter models. The 10 clips without sustained control still show the credited scorer. The eight without transit have no transit arrows.

Run from Frontend with Node 24:

```powershell
node --experimental-strip-types scripts/qa-possession.mjs --self-test
node --experimental-strip-types scripts/qa-possession.mjs ../../work/replay-v2 ../../outputs/possession-30-reviewed.json
node --experimental-strip-types scripts/qa-replay.mjs ../../work/replay-v2
# With the full local export running at 127.0.0.1:5174:
node scripts/qa-compare.mjs
```

Keep the JSON outside Git. Schema: `{schema:1,cases:[{key,videoId,cohort,anchor,note,checks:[{at,expected,note}]}]}`. One game per case; videoId is the string of digits at the end of the NHL link. Cohort is `teaching` or `pilot`. Optional case-level `bracket:[earliest,latest]` encloses the exploratory anchor. Expected is a team and number like `EDM:97`, `free` or `unclear`. Times are seconds to hundredths. Compare the nearest 10 Hz sample (ties toward later time), then two frames either way. A dash means no estimate, not a pass. Partial windows lack at least one frame. No clipping to endpoints or use of the playback finish.

Library diagnostic, not film: in 1,832 clips the algorithm named the scorer / another PP skater / a killer / nobody **508 / 12 / 24 / 1,288** times at −0.2 s and **488 / 0 / 9 / 1,335** at zero. In 47 plays the estimate changed at least once in those last three samples. Release selection and the end of tracking constrain these results: a new carry cannot start during the last two samples. Review the nine PK calls separately for rebounds, deflections, timing or mistaken proximity without exposing holdout identities.

Append `--json` to the film comparison command for per-observation output. Filter to group `pilot` before aggregating: bracketed cases contain exploratory midpoint results only.

### Quick-touch screening audit and independent review

Run from Frontend with Node 24:

```powershell
node --experimental-strip-types scripts/qa-contacts.mjs ../../work/replay-v2 ../../work/ph0/quality.csv
node --experimental-strip-types scripts/prepare-contacts.mjs ../../work/replay-v2 ../../outputs/review-200-blind ../../outputs/possession-30-reviewed.json ../../outputs/contact-36-fresh
```

Among 1,832 screened goals, 1,258 contain a final-two-second prompt: 747 arrivals, 166 with sharp turns and 681 with settling (overlapping goal counts). EDM 2025–26 PP: 19/27, respectively 9, 1 and 11. These counts differ from the whole lead-up diagnostics above. The control estimate may use earlier tracking. No finish frames, credit fields or notes enter cue selection. The join to Phase 0 shot type checks game, event and scorer ID, not contact. Arrivals occur on 214/265 slap shots, 146/285 tips, 32/66 deflections and 139/674 wrist shots. No shot type confirms a one-timer. The screened sample and release estimate are outcome-conditioned; never report these as rates for all attempts.

The private **contact-36-blind** packet is prepared, not scored. Regeneration requires a new destination. Copy READ-ME-FIRST.md from the original packet. Give each reader only those instructions and their own CSV, no app, model or private-key.json. The deterministic sample excludes Edmonton, prior pilot/review games and named development exclusions. It uses one goal per game and three cases per season per mutually exclusive stratum (turn first, then arrival, then settle, then no cue). URLs have not been verified live. A link title can bias a reviewer.

Freeze both sheets before unblinding. Compare visibility, release timing and finish type between readers first. Exclude unavailable, disputed and obscured endpoints from scored comparisons and report their counts. Tabulate agreed finish type against presence/absence of arrival, separately noting tips and rebounds. For earlier touches compare the nearest same-team, same-jersey cue within ±0.2 s relative to the final contact, one-to-one, keeping unmatched cues and misses. Show exact-frame results too. Do not tune on this packet or claim general accuracy from this small enriched sample.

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
$env:PK_REPLAY_DIR = (Resolve-Path '../../work/replay-v2').Path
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
python Analytics/spatial/export_watch.py ../work  # optional; writes only replay-v2/watch/
Set-Location Frontend
npm run qa:replay -- ../../work/replay-v2
npm run qa:lab
npm run build
```

Python 3.12 standard library suffices for the exporter. No Postgres connection. **qa:replay** alone runs synthetic geometry tests; with a folder it checks counts, unique identities, roster/shape constraints, measurements at each frame, independent two-second totals and a Calgary regression. Expected: 1,832 clips / 146,970 frames. Neither the tests nor timing screens validate against video.

3. Inspect **replay-v2/provenance.json** for SHA-256 of exporter, lookup inputs and manifests. Archive members read during export are checked against manifests; verify archive and manifest checksums against the source independently. Retain the audit alongside the export. The expected season totals and possession-link count are deliberate stop conditions. For new seasons make a new version and repeat the audit; don't relax a failed check to fill the library.

### Implementation map and quality rules

- **Analytics/spatial/export_replay.py** joins frozen rows by game/event and year/shot, verifies period, goal time, scorer, teams, strength, home direction and high-confidence shot frame. Release is the audit estimate; align to the event clock by subtracting the frame lag to the goal at 10 Hz. Require both goalies, matching shifts (JSON, HTML fallback), no changes over two seconds, puck within 10 ft of the recorded shot and a near-net sample within 1 s of release and 0.5 s of the goal estimate. This checks consistency, not ground truth.
- Walk backward from release. Stop at a missing or extra entity, invalid rink position, discontinuous timestamp, substitution or step exceeding 6 ft for a player or 18 ft for the puck per 0.1 s. Require at least 21 consecutive frames. Earlier lead-up also checks shift membership but has no separate possession guarantee. No interpolation. Analysis ends at estimated release. A one-second lookback at −2 s may use earlier context.
- **index.json** is the searchable metadata. Each **game-event.json** stores original first/release frame indices, period, clock, shift source and an ordered roster (11 players sorted by ID). Each spots row is 11 [x,y] pairs in that order followed by the puck; length counts intervals, not rows. Compare frame offsets only within a clip. No time-only joins.
- **Frontend/vite.config.ts** and **src/lab/Shell.tsx** gate local access. **Explorer.tsx** supplies the deep link. In **src/lab/replay/**: useClip validates the chosen clip and, on demand, the second clip in Compare; Board draws the rink with Stills markings; geometry computes measurements; Panel presents the hockey context; Notes handles local reviews. **scripts/qa-replay.mjs** guards core geometry and timeline overlap.
- Browser smoke check: Explorer → replay, switch roles and seasons, open a comparison row, pick #97 → #29, step/play/pause, save/edit/reload/export a note in a test profile. Check narrow and desktop layouts. Production should have #/practice but no private library, tracking requests or private JSON.

**Revision 1.2:** Added tactical timeline inside Replay using the existing geometry. No additional route, data export, model or service.

**Revision 1.1:** Timing.tsx and releaseCheck add three-window comparisons. Lanes now follows an individual killer against two attackers. Same-tab shot links reset the review selection; save notes before navigating. No export schema or training changes.

**Revision 1:** supersedes the three-still pilot for interactive analysis, not its validation status. The original stills, general lab, event history, models and training data remain independent.

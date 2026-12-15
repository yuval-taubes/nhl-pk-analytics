# PK Lab v3.2.0 | User and maintenance guide

**Replay → Compare routes** puts both fictional drills on one clock. Use **Lead-up**, play, then **Key frame** to see how close the nearest defender gets to the passing line. Close to return to the original playhead. In the private library, **Compare plays** instead pairs real goals. Positive scorer gap change means more room than one second ago; negative means less. The nearest player can change. [Replay handbook](../docs/tactical_replay.md).

## Start here

For the separate local goal-tracking library, see the [Tactical replay handbook](../docs/tactical_replay.md). It requires private inputs and a development server. It is not part of the portable HTML.

**[Practice replay](https://yuval-taubes.github.io/nhl-pk-analytics/#/practice)** works on Pages and offline. The skaters and puck are scripted, not NHL data. Start on **Lanes** with #18 and #24. **Watch ¼×** plays from −1.8 to −1.3 s. Switch **Hold low** to **Step into lane**: only #21 changes route. The closest defender finishes 3.2 ft from the direct line instead of 6.8 ft. The puck follows the same script, even through traffic. This is a spacing exercise, not a collision model.

The yellow ring indicates likely control; blue stripes show travel and grey means unclear. Use **PK read** to follow a defender. **Review** shows proximity, not film evidence. Only private clips support saved film notes. Times are relative to release, not the goal line.

Open the [hosted lab](https://yuval-taubes.github.io/nhl-pk-analytics/) or open a locally built `PK-Lab.html` in a desktop or mobile browser. All six lab views work offline. The NHL highlight and game log buttons open external pages and require internet access. The source project also runs through Vite. See [Development](#development).

Choose a season in the header. The app starts on 2025–26, the last complete season. The archive contains 81,172 qualifying shots across six regular seasons, from 2021–22 through December 11, 2026. The asterisk marks the partial 2026–27 season. This is a dated snapshot. The 7,072 official game records include one game without a MoneyPuck shot file, BUF–WSH on March 25, 2022. Trends omit it from shot averages. ARI and UTA remain separate. The two shots without a shooter ID are retained in team results and excluded from player comparisons.

The default season covers 14,932 unblocked offensive-zone attempts, 1,437 goals, 576 shooters and 32 teams in the 2025–26 NHL regular season. Every included shot was taken at 5 on 4 with both goalies in. **PP** is the team attacking on the power play. **PK** is the team defending shorthanded. **NHL** pools all teams. A shot includes a goal, save or miss. Blocks are excluded from the totals, although a block can appear as the event preceding a shot.

The maps describe where teams take or allow dangerous shots. They cannot measure chances per minute, time in possession or every entry, clear and pass. Forecasts use official power-play counts across all strengths. The historical pages under More use different samples.

## Track changes over time

Open **Trends**, choose WPG and **Power play**, and start with the final ten games of 2025–26. WPG took 45 qualifying shots in that window, averaging 0.57 xG per game compared with 0.51 over the full season. Its shot volume fell to 4.5 from 5.3 per game. A team can take fewer shots while generating better chances.

- Choose 5, 10 or 20 games. Each bar represents a window ending one game later, sorted by official game date. Click a bar, drag the slider or press play to step through the map. Heights represent xG per team game in the bar chart and share of the selected total on the rink.
- Compare with the entire selected season, which can include later games, or the immediately preceding window. Early windows can have fewer previous games. Counts appear in both columns. Games with zero qualifying attempts count in the average. A missing game is excluded. More power-play time can increase game averages without a change in efficiency.
- Choose **By date** to compare earlier games with games on or after the chosen date. Net-front share uses attempts. Goal counts are totals and can differ simply because the two windows have different lengths.
- Select **Explore all shots** to inspect the selected games. **Show full season** removes the date restriction. Changing the team or side also clears that restriction.

## Replay a matchup forecast

Under **Matchup → Forecast & results**, select 2025–26, WPG PP and VGK PK. The default estimate uses all data through the last day available for the selected season. Pick **Before 2026-04-13**. The reconstructed pregame estimate was 20.9% per opportunity. Winnipeg scored once on five power plays. These are historical replays calculated now.

Every date is scored before any of its games are added to the running totals. The model counts current-season opportunities at full weight and prior-season opportunities at half weight. It uses the same weighting for goals. It pulls each team's PP scoring and PK goals-allowed rate toward the league rate using 120 extra league-average opportunities. This is a fixed modeling choice. Team odds are combined as PP odds × PK goals-allowed odds / league odds. Odds equal probability divided by one minus probability. The estimate assumes similar conditions and leaves out lineup availability, injuries, home ice and the number of penalties drawn.

The descriptive 5-on-4 panels use earlier games from the selected season only, with at least 20 attempts on each side. The area with the largest smaller share of the two teams’ xG is shown alongside the attacking team's xG leader. These panels do not feed the probability model. The separate **Danger overlap** tab always uses the full season.

**Backtest** compares the model with the league rate available at prediction time. The first season supplies prior data. From 2022–23 through the partial 2026–27 season the opportunity-weighted Brier scores were 0.16735 for the model and 0.16796 for the league baseline across 33,701 opportunities. Lower is better. This is a small average improvement. In 2025–26 the advantage was inconclusive and the lowest forecast group scored more often than predicted. Do not rely on narrow probability differences.

For each game side with n opportunities and g goals, total squared error is g × (1 − p)² + (n − g) × p². Divide the total by all opportunities. The approximate 95% margin uses the variation in paired error differences clustered by game. It does not account for team dependence across dates. Calibration groups use inclusive lower bounds and exclusive upper bounds. The backtest table uses the full selected season even when viewing an earlier meeting.

## Three more examples for 2025–26

### Compare two roles on the same power play

1. Open **Players**. Choose Kyle Connor and Gabriel Vilardi. Click either name above the rink to switch maps.
2. Compare the right flank and net front. Connor took 35 of 61 shots from the right flank. Vilardi took two thirds of his shots from the net front. Those shares describe where each shooter finished plays.
3. Choose **Rebounds** or **Tips & deflections** to redraw the map for that subset. Choose an area to highlight it on the full player map. **Explore plays** opens the matching shots, including saves and misses. **Player profile** on a play opens its shooter.

The bars and white values give the share of that player's attempts. The colored peer percentile gives the percentage of other eligible players with a strictly smaller share, rounded to a whole percent. Ties do not count as lower. A player taking no shots from the point therefore scores zero there. A higher percentile describes frequency, regardless of scoring success. The reference group contains 267 players with at least 20 attempts. Smaller samples show a dash. Tips include deflections, rebounds use the source flag, and a shot can be both. All clubs are combined per NHL player ID. Two identical names have IDs in their labels.

### Review a rebound sequence and an actual goal

1. Open **Play explorer**, choose **Single team** if shown and clear filters. On phones, expand **Filters**. Choose WPG and Power play.
2. Set **Shot pattern** to **Linked shots** and search for Pionk. Select P2 at 12:34 remaining in game 20673 against VGK. Select each attempt in the sequence. Neal Pionk’s shot was saved, Nino Niederreiter’s tip was saved one second later, and his next attempt missed another second later. The original list stays filtered to Pionk. Use the return button to restore that shot.
3. On the rink, **1** isolates the preceding event and **2** adds the shot. Toggle **3D** and drag to rotate in-zone events. An event outside the zone triggers a full-rink overhead view. Missing coordinates appear as unavailable. The dotted line connects recorded positions. It gives no evidence of a pass, puck path or intervening skater movement.
4. Clear filters. With WPG on the power play, choose **Goals with video** under Outcome and search for Vilardi. Open P3 at 17:26 left in game 21290. Compare the [official highlight](https://www.nhl.com/video/wpg-vgk-vilardi-scores-ppg-against-carter-hart-6393067846112) with the [NHL play-by-play](https://www.nhl.com/scores/htmlreports/20252026/PL021290.HTM). The NHL log can show elapsed time, here 2:34. The shot model estimated 48.1% for that attempt.

Linked shots includes 2,723 attempts in 1,248 sequences. The list counts individual attempts. To link two, the later shot must carry the rebound flag and follow the earlier event by exactly one event ID, in the same game, period and PP/PK pairing. The earlier attempt cannot be a goal. Event type, adjusted previous coordinates and elapsed time must agree, with a gap of zero to three seconds. Longer chains join successive matching pairs. Time is recorded to the second. These rules intentionally miss ambiguous sequences. Related shots may be outside the active shooter, zone or result filters. Possession remains unknown.

### Estimate the effect of pushing attempts outside

1. Open **Matchup**, choose WPG PP and VGK PK, and select **Net front**. The two profiles cover every opponent. **Head-to-head** limits Play explorer to meetings between those teams.
2. Choose **What if VGK allowed fewer here?** The calculator uses the full VGK penalty kill season. Set net front to point and 20%, or press **Reset** in the calculator.
3. VGK allowed 82 net-front attempts and 89 point attempts. Their average chances were 14.9% and 5.3%. Moving 16.4 attempts changes estimated goals allowed from 34.06 to 32.48, a decrease of 1.59 xG before rounding. **Inspect source plays** opens all 82 original attempts. No individual shot is marked as prevented.

Expected goals (xG) sums MoneyPuck's scoring probabilities. The model uses a fraction of the original shot count so a small change in the slider gives a proportional result.

```text
affected attempts = source count × percentage / 100
change in xG = affected attempts × (destination xG per shot − source xG per shot)
scenario total = original xG + change in xG
change per 100 = 100 × change in xG / original attempt count
```

No replacement shot sets the destination rate to zero. With fewer than 20 team attempts at the destination, the league rate for that area is used and shown. A small source sample is flagged. All other shots stay fixed. This is a sensitivity calculation. It cannot show whether a tactic is feasible, how rebounds would change or how many goals a team would prevent.

## Reading the maps

**Danger map** shows one team or the league. Select shot volume or expected goals. The height of a column follows the square root of its share of the selected total. Color saturates at 5.5%. Click a column for its exact share. Drag to rotate, use 2D for an overhead view or reset. Each bin covers about 5 by 4 feet. Area totals use individual coordinates, so a bin at a boundary can include attempts from adjacent areas.

**Matchup** shows the smaller of the PP and PK shares in each bin. Peaks identify where both profiles concentrate attempts or xG. The white ticks in the comparison bars show the league share. Use each team's play link to check sample size and results. The shared height is descriptive and cannot be read as a goal probability.

## Development

Use Node 22.13 or newer and npm in the extracted `Frontend` folder. The lab works from bundled data without PostgreSQL, API keys or a running backend.

```powershell
npm ci
npm run dev
```

Open the local URL printed by Vite. Routes are `#/`, `#/trends`, `#/matchup`, `#/players`, `#/plays` and `#/scenario`. They identify screens only. Record any team, area, game, period, time and filters needed to reproduce a specific result.

In a second terminal in the same folder run the checks. They default to installed Microsoft Edge. To use installed Chrome instead, set `$env:QA_BROWSER_CHANNEL = 'chrome'`. Set `QA_BASE_URL` if the dev server uses a port other than 5173.

```powershell
npm run lint
npm run build
npm run qa:lab
npm run qa:replay
npm run qa:possession
npm run qa:tools
npm run qa:history
npm run build:portable
npm run qa:lab -- dist/PK-Lab.html
npm run qa:tools -- dist/PK-Lab.html
npm run qa:history -- dist/PK-Lab.html
```

Run the portable build last because a normal Vite build refreshes the dist folder. The file tests block network access. They verify the bundled targets and filters, without playing every external video.

## Refreshing the snapshot

Use Python 3.10+ and PowerShell 7. Keep raw files outside the frontend. This example uses a sibling folder called `raw`. Download the published individual [MoneyPuck season ZIP files](https://moneypuck.com/data.htm) for 2021 through 2026 and keep the names `shots_2021.zip` through `shots_2026.zip`. Credit MoneyPuck.com and review the terms on its download page before reuse.

From the Frontend folder, obtain official NHL team totals and rebuild the snapshots. Scripts fetching public metadata require the internet. The app itself reads local files.

```powershell
./scripts/get-schedules.ps1 -Folder ../raw
python -B scripts/build-history.py ../raw
./scripts/import-highlights.ps1 -Year 2025
./scripts/import-highlights.ps1 -Year 2026
```

- For a current-season update, replace only the current ZIP, run the schedule command with `-Years 2026` and rebuild history with the other archives still in place. Refresh the current year's highlights. Check dates and coverage before packaging.
- The [NHL team statistics feed](https://api.nhle.com/stats/rest/en/team/powerplay?isAggregate=false&isGame=true&limit=100&cayenneExp=seasonId%3D20252026%20and%20gameTypeId%3D2) supplies two records per game. The builder checks duplicates, teams, dates, home/road pairs and opportunity bounds. It records missing shot coverage in `public/data/games.json`. If sources disagree, wait for both to update and rerun. Review any new missing games.
- `scripts/export_plays.py` stores xG in millionths, adjusted coordinates and player identities. `src/lab/data.ts` decodes shots and links sequences. `history.ts` handles chronological predictions and evaluation. `Trends.tsx` handles date ranges and shot averages.
- [NHL daily scores](https://api-web.nhle.com/v1/score/2026-04-13) supply official video links. The importer requires an exact game, period, elapsed second, team and scorer match. It stores only NHL slugs, keyed separately by season. It matched 1,424 of 1,437 goals in 2025–26 and 612 of 613 in the partial 2026–27 season. Earlier seasons have game logs only. Hosting and playback availability can change.
- Daily link metadata is cached in `node_modules/.cache/pk-scores`. Move a stale date aside to refresh it. If the public source rate-limits requests or denies access, leave the last good snapshot in place until public access is available.
- Run the development and offline checks above. Review updated totals before changing expected test values. For another year update the ranges in the acquisition scripts, builder, season selector, partial-season labels, portable embed, highlight index and QA fixtures together.

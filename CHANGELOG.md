# Release notes

## [3.2.0 · Replay Lab](https://yuval-taubes.github.io/nhl-pk-analytics/#/practice) · 2026-12-14

- **Public and offline:** Replay now opens from the main navigation. Compare two fictional routes on one clock. Movement is interpolated for display; measurements still use the original samples.
- **Local only:** browse 4,202 available goal sequences, including 63 Edmonton PP goals in 2025–26. Search by game or scorer, save moments and compare two clips. Playback-only and partial sequences remain outside team analysis.
- **Reading the defence:** compare the current gap with one second earlier. [Two Calgary goals](docs/tactical_replay.md#calgary-space-already-there-vs-space-gained) illustrate why distance alone is incomplete. No new model inputs or NHL tracking assets in the public build.

## [3.1.0](https://yuval-taubes.github.io/nhl-pk-analytics/#/practice) · 2026-12-14

- **Pages and offline:** More → Practice replay. Compare two defensive routes, follow the puck in slow motion and see which defender is nearest the passing line. The drill is synthetic. The six-season snapshot, forecast and historical models are unchanged.
- **Lane comparison:** inspect half-second changes for any PP pair. Compare the moving passing line with the same line held at its original endpoints. A geometric gap does not prove the puck can get through.
- **Local tracking:** player control estimates, transit jumps, optional finishes, separate assist credits, quick-touch film notes and one-second PK comparisons. [Setup and limitations](docs/tactical_replay.md). Old clips stop at release; rebuild the private export separately for finishes. No raw clips or reviewer records are published.
- **Upgrading:** rebuild portable copies. No database change. Existing local notes remain readable at the same browser origin. The static wordmark is included.

## [3.0.0](https://yuval-taubes.github.io/nhl-pk-analytics/) · 2026-12-13

PK Lab now opens on a rink. A coach can compare where a power play shoots with where a penalty kill allows shots, then inspect the attempts from games between those teams.

### Public lab

- Rotate the danger map, select a zone and compare a team with the league. Switch sides to study the penalty kill.
- Compare profiles in Matchup. Check actual meetings in Play explorer, with links to NHL highlights where available. The line between recorded events does not reconstruct a pass.
- Follow Trends, compare Players and test shot redistribution in What if. A scenario is an assumption, not a prediction of what a coaching change will achieve.
- Browse six regular seasons, 2021–22 through December 11, 2026. The last season is incomplete. The default 2025–26 sample contains 14,932 attempts and 1,437 goals at 5-on-4. [Definitions and refresh instructions](Frontend/USER-GUIDE.md).

### Research and migration from 2.0

- Existing reports remain under **More**. Old scouting links and `/api/analytics/v2/dashboard` still refer to the historical models. No database migration is required to view the public lab.
- Reinstall frontend dependencies with `npm ci` on Node 22.13+ and rebuild any offline copy. Verify **More → PK Lab v3.0.0**. The public site uses a dated snapshot, not a live game feed.
- For backend work, review [database configuration](docs/database_security.md) and [possession reconstruction](docs/possession_reconstruction.md) before rebuilding. The release does not refresh existing databases or certify historical model results against new boundaries.
- [Tactical replay](docs/tactical_replay.md) is a development-only research tool. The strict sample contains 1,832 goal sequences; 809 have possession links. Neither the raw tracks nor local review records ship with the public app. No success rates or causal conclusions can be drawn from goals alone.

## 2.0 · Historical baseline

The [pre-v3 checkout](https://github.com/yuval-taubes/nhl-pk-analytics/tree/5ad9327) introduced the MoneyPuck reporting workflow used by the historical views. See the [architecture](docs/moneypuck_v2_architecture.md) and [code lineage](docs/code_lineage.md).

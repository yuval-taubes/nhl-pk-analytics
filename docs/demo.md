# PK Lab v3.2.0 · five-minute demo

Open the [live lab](https://yuval-taubes.github.io/nhl-pk-analytics/). No database or login is needed. **More** shows the release number.

1. In **Danger map**, choose 2025–26, EDM on the power play. Pick a zone and check attempts alongside average expected goals per shot. A dangerous area can still be used infrequently.
2. In **Matchup**, compare EDM PP with CGY PK. Look for an area both teams feature. Compare the full-season profiles with the much smaller set of actual meetings.
3. In **Play explorer**, filter for goals with video. Watch a finish before explaining it. A change of shot angle may reflect a quick pass, a defender following McDavid or a goalie moving across. Two recorded event locations cannot distinguish these explanations.
4. Try **Players**, **Trends** and **What if**. Treat the scenario as arithmetic under fixed assumptions. Record the season and filters: a URL selects a screen, not the full selection.
5. Under **More**, open **Scouting reports** for the older model output. Different filters and seasons mean its counts need not match the map.
6. In [Replay](https://yuval-taubes.github.io/nhl-pk-analytics/#/practice), click **Compare routes**. Watch blue #21 on both rinks. At **Key frame**, the nearest defender is 6.8 vs 3.2 ft from the line. Only his route changes. These scripted positions teach the comparison, not the likelihood of a goal.

[Worked examples and maintenance](../Frontend/USER-GUIDE.md) · [Validation](validation_status.md) · [Model cards](model_cards.md) · [Private replay setup](tactical_replay.md)

## Reproduce the public build

From the repository root, with Node 22.13+:

```powershell
cd Frontend
npm ci
npm run lint
npm run snapshot:check
$env:GITHUB_PAGES = "true"
npm run build
npm run preview
```

Open the printed URL under `/nhl-pk-analytics/`. Check the default map, season switching, highlight links and historical reports. GitHub Pages uses the **Deploy Frontend** workflow on changes under `Frontend/` on main. Verify the hosted version after deployment. Do not copy the private replay library into `public/`.

## Optional backend checks

From the repository root with the [.NET and Python prerequisites](../README.md#prerequisites) and analytics dependencies installed:

```powershell
dotnet test Data_ingestion.sln -c Release
python Analytics/run_tests.py
```

Run the golden-game regression against the local database:

```powershell
cd .\Analytics
$env:NHL_DB_PASSWORD = "your_password"
.\venv\Scripts\python.exe diagnostics\golden_game_regression.py
```

Run the API against the latest generated local model file:

```powershell
.\start-api.ps1
```

Run the frontend:

```powershell
.\start-frontend.ps1
```

The published historical reports use `Frontend/public/data/dashboard.json`, a compact
snapshot generated from the real API output. That keeps the demo interactive
even when the local database and API are off.

Refresh only the historical dashboard snapshot:

```powershell
.\export-frontend-snapshot.ps1
```

The exporter calls the trimmed MoneyPuck v2 dashboard endpoint and refuses to
write snapshots larger than 800 KiB.

## MoneyPuck V2 Path

The v2 rebuild adds a MoneyPuck-backed analytics path beside the original NHL
API pipeline. See:

- `Analytics/moneypuck/README.md` for local CSV import and validation.
- `Analytics/models_v2/README.md` for the new PK Decision Lab model suite.

Optional local v2 rebuild: use a disposable database. The reset flag replaces imported data.

```powershell
cd .\Analytics
$env:NHL_DB_PASSWORD = "your_password"
.\venv\Scripts\python.exe -m moneypuck.import_moneypuck --reset
.\venv\Scripts\python.exe -m moneypuck.validate_moneypuck
.\venv\Scripts\python.exe run_models_v2.py
```

The API exposes compact v2 dashboard output at `/api/analytics/v2/dashboard`
when a `models_v2_run_*.json` artifact exists. The scouting page now presents a
three-step workflow:

1. Build the selected PP-vs-PK matchup read with the tactical board.
2. Copy or download the generated Scouting Brief.
3. Check player passports, then use broader player/goalie discovery as
   supporting context.

Full v2 model output remains available through
`/api/analytics/v2/models/{modelKey}` for deeper local inspection.

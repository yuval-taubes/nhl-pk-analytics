# PK Lab v3.1.0 · Frontend

React + TypeScript site for the NHL penalty kill analytics project.

See the [PK Lab user and maintenance guide](USER-GUIDE.md) for worked examples, definitions, source refresh instructions, test commands and offline packaging.

PK Lab opens on a rotatable offensive-zone map. The new views run from the local shot snapshot. Historical reports are under More and can also use the API.

Published site:

```text
https://yuval-taubes.github.io/nhl-pk-analytics/
```

## Stack

- Vite
- React
- TypeScript
- Lucide React
- Playwright for the local scouting smoke check

## Local Development

For the map, matchup and explorer, use Node 22.13 or newer and run `npm ci` then `npm run dev` from Frontend. For live historical reports, use two PowerShell terminals from the repository root.

```powershell
.\start-api.ps1
```

```powershell
.\start-frontend.ps1
```

Or manually from the repository root:

```powershell
dotnet run --project .\NhlPkApi\NhlPkApi.csproj --urls http://localhost:5080
```

```powershell
cd Frontend
npm install
npm run dev
```

With the Vite dev server running, check the new views and the historical scouting reports.

```powershell
npm run qa:lab
npm run qa:scouting
```

It defaults to `http://127.0.0.1:5173/#/scouting` and the Edge browser channel.
Override with `QA_BASE_URL` or `QA_BROWSER_CHANNEL` when needed.

Git Bash should use forward slashes for the API project path:

```bash
dotnet run --project ./NhlPkApi/NhlPkApi.csproj --urls http://localhost:5080
```

During Vite development the default API base URL for historical reports is:

```text
http://localhost:5080/api
```

Static builds use only the published snapshot unless you explicitly configure an API at build time. This avoids contacting a visitor's localhost. Development can also use this snapshot when the API is offline:

```text
public/data/dashboard.json
```

Refresh that snapshot after a new model run from the repository root:

```powershell
.\export-frontend-snapshot.ps1
```

Override the API before starting Vite or running a build with:

```powershell
$env:VITE_API_BASE_URL = "http://localhost:5080/api"
npm run dev
```

## PK Lab data and offline builds

Run `npm run build:portable` from Frontend to create `dist/PK-Lab.html`. Open that file in a browser without a server. It includes the six-season lab and the historical dashboard and skips API requests. Test it with `node scripts/qa-lab.mjs dist/PK-Lab.html`. The normal `npm run build` generates the hosted site and replaces the dist directory.

Regenerate `public/data/plays-2025.json` with `python scripts/export_plays.py path/to/shots_2025.csv` using the local [MoneyPuck shot file](https://moneypuck.com/data.htm). It covers the 2025–26 regular season, 5-on-4, both goalies in, unblocked shots in the attacking zone, excluding coordinates outside the rounded rink. The historical reports use a separate sample.

Each location is about 5 by 4 feet. Shares divide each location's total by the selected profile's total. Matchup shows the smaller of the two shares per location. This is descriptive overlap. The explorer can limit the sample to actual meetings. A previous event and a shot are recorded points with no intermediate tracking. Non-faceoff events at (0, 0) are treated as unknown locations.

## Current Screens

- Danger map at `#/`, Matchup and its forecast at `#/matchup`, Trends at `#/trends`, Players at `#/players`, Play explorer at `#/plays`, What if at `#/scenario`
- The header switches six seasons from 2021–22 through partial 2026–27. Trends and forecast replay use dates and official NHL power-play counts in `public/data/games.json`. Follow the [refresh and validation steps](USER-GUIDE.md#refreshing-the-snapshot) before replacing a snapshot.
- White ticks show league shares in the team and matchup charts. In Play explorer, use the left and right arrow keys to step through the filtered results, including across pages. Select event 1 to isolate the preceding location. Select 2 to see the shot. On phones, expand Filters to search or change the sample.
- Selecting an area compares average scoring chance per shot in that area with the full selected sample. The player link opens all the featured scorer’s attempts there. Rebounds and tips can overlap. Matchup separates each team’s full season from their actual meetings. The game counts include only games with a matching shot.
- The scouting report shares team selections with the 2025–26 matchup. Its historical model uses different shot categories. Earlier seasons stay in the report.
- The map compares mean MoneyPuck xG per attempt with the mean for the selected team and side, or the whole league. The featured shooter has the most goals in that zone, with ties broken by attempts and name. The summary calls out rebounds if they produced at least a quarter of at least five goals. At net front, a majority of tips or rebounds in at least three head-to-head shots prompts a review question. These are editorial choices. Samples under 20 shots are flagged and the map does not estimate a future matchup probability.
- Historical overview at `#/overview`
- Model index at `#/models`
- Individual legacy model pages at `#/models/{modelNumber}`
- Special Teams Scouting Lab at `#/scouting`, with season/team selectors,
  a current-read strip, actionable matchup examples, matchup board, generated
  Scouting Brief, player passports, and secondary player/goalie discovery
- About/project pipeline page at `#/about`
- Data honesty page at `#/data-honesty`
- Live MoneyPuck v2 takeaways, tactical rows, and player leaders from `GET /api/analytics/v2/dashboard`
- Published real-data snapshot from `public/data/dashboard.json` when the API is offline

## Design Direction

The UI should feel like a hockey operations research piece:

- Dark, high-contrast workstation theme
- Mint and blue comparison bars
- Red for goals/danger
- Green for clears/success
- Amber for penalties/warnings
- Editorial landing-page rhythm
- Animated rink-line motifs inspired by SVG path drawing
- Clear model explanations over dense dashboard tables
- Latest NHL shiftchart coverage and eligibility on the Data Honesty page when the live v2 API supplies `shiftCoverage`
- Adjusted shift-age next-shot research on Data Honesty when the API supplies `shiftPressureResearch`, with the non-causal caveat shown beside it
- No generic SaaS hero pages

## Release checks

The version shown under More comes from `package.json`. Keep the lockfile in sync. Run the [browser and offline checks](USER-GUIDE.md#development). The Pages workflow builds from `main` with `GITHUB_PAGES=true`. Check the repository subpath, version, season files and **More → Practice replay**. The practice route uses scripted coordinates from `src/lab/replay/practice.ts`. Only [private Tactical replay](../docs/tactical_replay.md) requires external files and a development server.

#Requires -Version 7
param([ValidateSet(2025,2026)][int]$Year=2025)
# Match public NHL goal links only. Cache metadata so interrupted runs can resume.
$ErrorActionPreference = 'Stop'
$data = Get-Content -Raw "$PSScriptRoot/../public/data/plays-$Year.json" | ConvertFrom-Json -AsHashtable
if ($data.season -ne $Year -or !$data.playerIds) { throw 'Run build-history.py first.' }
$calendar=Get-Content -Raw "$PSScriptRoot/../public/data/games.json" | ConvertFrom-Json
$dates=@{}
foreach ($game in $calendar) { if ($game[0] -eq $Year) { $dates[$game[1]]=$game[2] } }
$needed=@{}
$cache = "$PSScriptRoot/../node_modules/.cache/pk-scores"
New-Item -ItemType Directory -Force -Path $cache | Out-Null
$shots = @{}
foreach ($r in $data.rows) {
    if ($r[6] -ne 'GOAL') { continue }
    $needed[$dates[$r[9]]]=$true
    $key = ($Year * 1000000 + $r[9]), $r[10], (1200 - $r[11]), $r[1], $data.playerIds[$r[7]] -join '/'
    $shots.Add($key, [string]$r[0])
}
$links = [ordered]@{}
foreach ($date in ($needed.Keys | Sort-Object)) {
    $path = "$cache/$date.json"
    if (!(Test-Path -LiteralPath $path)) {
        Start-Sleep -Milliseconds 300
        for ($attempt = 1; ; $attempt++) {
            try {
                $scores = Invoke-RestMethod -Uri "https://api-web.nhle.com/v1/score/$date" -TimeoutSec 25
                if ($scores.currentDate -ne $date -or $null -eq $scores.games) { throw "Unexpected response $date" }
                break
            } catch {
                if ($attempt -ge 3 -or $_.Exception.Response.StatusCode -in 401,403,429) { throw }
                Start-Sleep -Seconds 3
            }
        }
        $records = @{}
        foreach ($game in $scores.games) {
            if ($game.gameDate -ne $date -or $game.gameType -ne 2) { continue }
            foreach ($goal in $game.goals) {
                if ($goal.highlightClipSharingUrl -cnotmatch '^https://(?:www\.)?nhl\.com/video/([A-Za-z0-9-]+)$') { continue }
                $slug = $Matches[1]
                $minutes, $seconds = $goal.timeInPeriod.Split(':')
                $key = $game.id, $goal.period, (60 * [int]$minutes + [int]$seconds), $goal.teamAbbrev, $goal.playerId -join '/'
                $records[$key] = $slug
            }
        }
        $records | ConvertTo-Json -Compress | Set-Content -LiteralPath $path
    }
    $daily = Get-Content -Raw -LiteralPath $path | ConvertFrom-Json -AsHashtable
    foreach ($key in $daily.Keys) {
        if ($shots.ContainsKey($key)) { $links[$shots[$key]] = $daily[$key] }
    }
    if ($date.EndsWith('-15')) { Write-Output "$date matched $($links.Count)" }
}
if (!$links.Count) { throw 'No matching goal links. Check feed format.' }
$filename=if ($Year -eq 2025) { 'highlights.json' } else { "highlights-$Year.json" }
$links | ConvertTo-Json | Set-Content "$PSScriptRoot/../src/lab/$filename"
Write-Output "$($links.Count) of $($shots.Count) goals linked."

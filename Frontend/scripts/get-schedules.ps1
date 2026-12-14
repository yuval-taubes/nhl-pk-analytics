#Requires -Version 7
param([Parameter(Mandatory)][string]$Folder,[int[]]$Years=(2021..2026))
$ErrorActionPreference='Stop'
$sort = [uri]::EscapeDataString('[{"property":"gameId"},{"property":"teamId"}]')
foreach ($year in $Years) {
    $season = "$year$($year+1)"
    $url = "https://api.nhle.com/stats/rest/en/team/powerplay?isAggregate=false&isGame=true&limit=100&sort=$sort&cayenneExp=seasonId%3D$season%20and%20gameTypeId%3D2"
    $records = @()
    do {
        Start-Sleep -Milliseconds 220
        for ($i=1; ; $i++) {
            try {
                $page = Invoke-RestMethod -Uri "$url&start=$($records.Count)" -TimeoutSec 30
                if (!$page.data.Count) { throw 'Missing results' }
                break
            } catch {
                if ($i -ge 3 -or $_.Exception.Response.StatusCode -in 401,403,429) { throw }
                Start-Sleep -Seconds 3
            }
        }
        $records += $page.data
    } while ($records.Count -lt $page.total)
    $games = $records | Group-Object gameId
    if ($records.Count -ne $page.total -or ($games | Where-Object { $_.Count -ne 2 -or $_.Group[0].teamId -eq $_.Group[1].teamId })) {
        throw "Incomplete or duplicate game records for $year. Retry after active games finish."
    }
    $records | Select-Object gameId,gameDate,homeRoad,opponentTeamAbbrev,ppOpportunities,powerPlayGoalsFor,teamId |
        Export-Csv -Path (Join-Path $Folder "schedule_$year.csv") -NoTypeInformation
    Write-Output "$year $($games.Count) games"
}

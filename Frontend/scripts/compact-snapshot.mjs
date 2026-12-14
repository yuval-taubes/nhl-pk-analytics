import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const snapshotPath = fileURLToPath(new URL('../public/data/dashboard.json', import.meta.url))
const checkOnly = process.argv.includes('--check')
const maximumBytes = 800 * 1024

function seasonOf(row) {
  return Number(row?.season ?? 0)
}

function groupBy(rows, keyFor) {
  const groups = new Map()
  for (const row of rows) {
    const key = keyFor(row)
    groups.set(key, [...(groups.get(key) ?? []), row])
  }
  return groups
}

function takeBySeason(rows, latestCount, historyCount) {
  if (!Array.isArray(rows)) return rows
  const seasons = [...new Set(rows.map(seasonOf).filter(Boolean))].sort((a, b) => b - a)
  const latestSeason = seasons[0]
  return seasons.flatMap((season) => rows
    .filter((row) => seasonOf(row) === season)
    .slice(0, season === latestSeason ? latestCount : historyCount))
}

function takeTeamProfiles(rows, latestTeams, historyTeams, latestRows, historyRows, scoreKey) {
  if (!Array.isArray(rows)) return rows
  const seasons = [...new Set(rows.map(seasonOf).filter(Boolean))].sort((a, b) => b - a)
  const latestSeason = seasons[0]
  return seasons.flatMap((season) => {
    const teamGroups = groupBy(rows.filter((row) => seasonOf(row) === season), (row) => row.team)
    const selectedTeams = [...teamGroups]
      .map(([team, teamRows]) => ({ team, score: Math.max(...teamRows.map((row) => Number(row?.[scoreKey] ?? 0))) }))
      .sort((left, right) => right.score - left.score)
      .slice(0, season === latestSeason ? latestTeams : historyTeams)

    const rowsPerTeam = season === latestSeason ? latestRows : historyRows
    return selectedTeams.flatMap(({ team }) => [...teamGroups.get(team)]
      .sort((left, right) => Number(right?.[scoreKey] ?? 0) - Number(left?.[scoreKey] ?? 0))
      .slice(0, rowsPerTeam))
  })
}

function takeShotMaps(rows) {
  if (!Array.isArray(rows)) return rows
  const seasons = [...new Set(rows.map(seasonOf).filter(Boolean))].sort((a, b) => b - a)
  const latestSeason = seasons[0]
  return seasons.flatMap((season) => {
    const seasonRows = rows.filter((row) => seasonOf(row) === season)
    const teamGroups = groupBy(seasonRows, (row) => row.team)
    const teamLimit = season === latestSeason ? 32 : 2
    const rowLimit = season === latestSeason ? 7 : 2
    const selectedTeams = [...teamGroups]
      .map(([team, teamRows]) => ({ team, score: Math.max(...teamRows.map((row) => Number(row.map_score ?? row.xg ?? 0))) }))
      .sort((left, right) => right.score - left.score)
      .slice(0, teamLimit)

    return selectedTeams.flatMap(({ team }) => {
      const profileGroups = groupBy(teamGroups.get(team), (row) => row.profile_type)
      return [...profileGroups.values()].flatMap((profileRows) => [...profileRows]
        .sort((left, right) => Number(right.map_score ?? right.xg ?? 0) - Number(left.map_score ?? left.xg ?? 0))
        .slice(0, rowLimit))
    })
  })
}

function compact(snapshot) {
  snapshot.goalieControl = takeBySeason(snapshot.goalieControl, 4, 1)
  snapshot.reboundLeakWatch = takeBySeason(snapshot.reboundLeakWatch, 4, 1)
  snapshot.twoWayLeaders = takeBySeason(snapshot.twoWayLeaders, 6, 2)
  snapshot.offenseWithoutLeakage = takeBySeason(snapshot.offenseWithoutLeakage, 6, 2)
  snapshot.trustedPkImpact = takeBySeason(snapshot.trustedPkImpact, 6, 2)
  snapshot.highUpsideNoisy = takeBySeason(snapshot.highUpsideNoisy, 6, 2)
  snapshot.playerSimilarityGroups = takeBySeason(snapshot.playerSimilarityGroups, 3, 1)
  snapshot.playerTagProfiles = takeBySeason(snapshot.playerTagProfiles, 32, 2)
  snapshot.ppAttackProfiles = takeTeamProfiles(snapshot.ppAttackProfiles, 6, 2, 3, 1, 'style_score')
  snapshot.teamShotMaps = takeShotMaps(snapshot.teamShotMaps)
  return snapshot
}

const original = (await readFile(snapshotPath, 'utf8')).replace(/^\uFEFF/, '')
const canonical = `${JSON.stringify(compact(JSON.parse(original)))}\n`
const bytes = Buffer.byteLength(canonical)

if (bytes > maximumBytes) {
  throw new Error(`Compacted snapshot is ${(bytes / 1024).toFixed(1)} KiB; limit is ${maximumBytes / 1024} KiB.`)
}

if (checkOnly) {
  if (original !== canonical) {
    throw new Error('Snapshot is not canonical. Run npm run snapshot:compact.')
  }
  console.log(`Snapshot is canonical (${(bytes / 1024).toFixed(1)} KiB).`)
} else {
  await writeFile(snapshotPath, canonical, 'utf8')
  console.log(`Compacted snapshot to ${(bytes / 1024).toFixed(1)} KiB.`)
}

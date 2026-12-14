"""Create the local PK Lab 5-on-4 snapshot from MoneyPuck's season CSV or zip."""
import argparse
import csv
import json
import math
from contextlib import contextmanager
from io import TextIOWrapper
from zipfile import ZipFile
from pathlib import Path


@contextmanager
def read_source(source, year):
    if source.suffix == ".zip":
        with ZipFile(source) as archive, archive.open(f"shots_{year}.csv") as csv_file:
            with TextIOWrapper(csv_file, encoding="utf-8-sig", newline="") as stream:
                yield stream
    else:
        with source.open(encoding="utf-8-sig", newline="") as stream:
            yield stream


def export(source, output, year=2025):
    games = {}
    players = {}
    names = {}
    rows = []
    with read_source(source, year) as stream:
        for row in csv.DictReader(stream):
            if row["season"] != str(year) or row["isPlayoffGame"] != "0":
                continue
            games[int(row["game_id"])] = (row["homeTeamCode"], row["awayTeamCode"])
            if any(row[key] != "0" for key in ("homeEmptyNet", "awayEmptyNet", "shotOnEmptyNet")):
                continue
            home = float(row["isHomeTeam"]) == 1
            offense, defense = ("home", "away") if home else ("away", "home")
            if row[offense+"SkatersOnIce"] != "5" or row[defense+"SkatersOnIce"] != "4":
                continue
            x, y = int(row["xCordAdjusted"]), int(row["yCordAdjusted"])
            if x < 25 or math.hypot(max(x-72, 0), max(abs(y)-14.5, 0)) > 28:
                continue
            pp, pk = row[offense+"TeamCode"], row[defense+"TeamCode"]
            period = int(row["period"])
            clock = 1200 * period - int(row["time"])
            xg = float(row["xGoal"])
            if pp != row["teamCode"] or pp == pk or not 0 <= xg <= 1 or not 0 <= clock <= 1200:
                raise ValueError("Unexpected shot " + row["shotID"])
            player_id = int(float(row["shooterPlayerId"] or 0))
            shooter = players.setdefault(player_id, len(players))
            name = row["shooterName"] or "Unknown"
            if len(name)>len(names.get(player_id,"")):
                names[player_id] = name
            rows.append([
                int(row["game_id"])*10000 + int(row["id"]), pp, pk, x, y, round(xg*1_000_000), row["event"],
                shooter, row["shotType"], int(row["game_id"]), period, clock,
                row["lastEventCategory"], int(row["lastEventxCord_adjusted"]),
                int(row["lastEventyCord_adjusted"]), int(row["timeSinceLastEvent"]),
                int(row["shotRebound"]), int(home)
            ])
    if len({r[0] for r in rows}) != len(rows) or any(len({r[i] for r in rows}) != 32 for i in (1, 2)):
        raise ValueError("Expected unique shots and 32 teams on both sides")
    labels = [names[i] for i in players]
    labels = [name if labels.count(name)==1 else f"{name} ({i})" for name,i in zip(labels, players)]
    payload = dict(season=year, source="MoneyPuck.com", players=labels, playerIds=list(players), rows=rows)
    output.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":"))+"\n", encoding="utf-8")
    print(f"{year} {len(games)} games, {len(rows):,} attempts, {sum(r[6]=='GOAL' for r in rows):,} goals, {sum(r[5] for r in rows)/1e6:.2f} xG")
    return games


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("--year", type=int, default=2025)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    export(args.source, args.output or Path(__file__).resolve().parents[1]/f"public/data/plays-{args.year}.json", args.year)

"""Validate game identities and align season shot archives with official NHL PP totals."""
import argparse
import csv
import json
from collections import Counter, defaultdict
from pathlib import Path
from tempfile import TemporaryDirectory

from export_plays import export

OUTPUT = Path(__file__).resolve().parents[1] / "public/data"


def season(folder, year, destination):
    pairs = defaultdict(dict)
    with (folder / f"schedule_{year}.csv").open(encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            game = int(row["gameId"]) - year * 1000000
            side = row["homeRoad"]
            if not 20000 < game < 22000 or side not in ("H", "R") or side in pairs[game]:
                raise ValueError(f"Invalid game {game}")
            pairs[game][side] = row
    if year < 2026 and len(pairs) != 1312:
        raise ValueError("Incomplete historical season")
    shots = export(folder / f"shots_{year}.zip", destination / f"plays-{year}.json", year)
    schedule = []
    for game, pair in pairs.items():
        home, road = pair["H"], pair["R"]
        codes = (road["opponentTeamAbbrev"], home["opponentTeamAbbrev"])
        if home["gameDate"] != road["gameDate"] or codes[0] == codes[1]:
            raise ValueError(f"Conflicting game {game}")
        if game in shots and codes != shots[game]:
            raise ValueError(f"Team mismatch in {game} {codes} vs {shots[game]}")
        record = [year, game, home["gameDate"], *codes]
        for team in (home, road):
            attempts = int(team["ppOpportunities"])
            goals = int(team["powerPlayGoalsFor"])
            if not 0 <= goals <= attempts:
                raise ValueError(f"Invalid opportunity counts in {game}")
            record.extend((attempts, goals))
        schedule.append([*record, int(game in shots)])
    if shots.keys() - pairs.keys():
        raise ValueError("Extra games in shot archive. Refresh NHL data.")
    counts = Counter(t for r in schedule for t in r[3:5])
    if len(counts) != 32 or (year < 2026 and set(counts.values()) != {82}):
        raise ValueError("Incomplete team schedules")
    print("Last date", max(r[2] for r in schedule), "missing shot coverage", sorted(pairs.keys()-shots.keys()))
    return schedule


def build(folder, output):
    with TemporaryDirectory() as temp:
        stage = Path(temp)
        games = []
        for year in range(2021, 2027):
            games.extend(season(folder, year, stage))
        games.sort(key=lambda r: (r[2], r[1]))
        (stage / "games.json").write_text(json.dumps(games, separators=(",", ":"))+"\n", encoding="utf-8")
        output.mkdir(parents=True, exist_ok=True)
        for file in stage.glob("*.json"):
            (output / file.name).write_bytes(file.read_bytes())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()
    build(args.folder, args.output)

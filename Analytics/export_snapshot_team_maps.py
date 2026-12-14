"""Rebuild the current-season frontend team maps from a MoneyPuck shot CSV."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd

from models_v2.special_teams_matchups import SpecialTeamsMatchupModel
from moneypuck.features import add_movement_bucket


SHOT_COLUMNS = [
    "awaySkatersOnIce",
    "awayTeamCode",
    "goal",
    "homeSkatersOnIce",
    "homeTeamCode",
    "isHomeTeam",
    "lastEventxCord_adjusted",
    "lastEventyCord_adjusted",
    "season",
    "shotAngleReboundRoyalRoad",
    "shotGeneratedRebound",
    "shotOnEmptyNet",
    "shotRebound",
    "teamCode",
    "timeSinceLastEvent",
    "xCordAdjusted",
    "xGoal",
    "yCordAdjusted",
]


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument("--shots", required=True, type=Path)
    parser.add_argument("--snapshot", required=True, type=Path)
    parser.add_argument("--rows-per-team-profile", type=int, default=7)
    return parser.parse_args()


def normalized_pk_shots(path: Path) -> pd.DataFrame:
    shots = pd.read_csv(path, usecols=SHOT_COLUMNS, low_memory=False)
    is_home = pd.to_numeric(shots["isHomeTeam"], errors="coerce").fillna(0).eq(1)
    home_skaters = pd.to_numeric(shots["homeSkatersOnIce"], errors="coerce")
    away_skaters = pd.to_numeric(shots["awaySkatersOnIce"], errors="coerce")
    shooting_skaters = np.where(is_home, home_skaters, away_skaters)
    defending_skaters = np.where(is_home, away_skaters, home_skaters)
    empty_net = pd.to_numeric(shots["shotOnEmptyNet"], errors="coerce").fillna(0).eq(1)

    frame = pd.DataFrame(
        {
            "season": pd.to_numeric(shots["season"], errors="coerce"),
            "shooting_team_code": shots["teamCode"],
            "defending_team_code": np.where(is_home, shots["awayTeamCode"], shots["homeTeamCode"]),
            "shooting_skaters": shooting_skaters,
            "defending_skaters": defending_skaters,
            "x_goal": pd.to_numeric(shots["xGoal"], errors="coerce"),
            "goal": pd.to_numeric(shots["goal"], errors="coerce").fillna(0),
            "x_cord_adjusted": pd.to_numeric(shots["xCordAdjusted"], errors="coerce"),
            "y_cord_adjusted": pd.to_numeric(shots["yCordAdjusted"], errors="coerce"),
            "last_event_x_cord_adjusted": pd.to_numeric(shots["lastEventxCord_adjusted"], errors="coerce"),
            "last_event_y_cord_adjusted": pd.to_numeric(shots["lastEventyCord_adjusted"], errors="coerce"),
            "time_since_last_event": pd.to_numeric(shots["timeSinceLastEvent"], errors="coerce"),
            "shot_rebound": shots["shotRebound"],
            "shot_generated_rebound": shots["shotGeneratedRebound"],
            "shot_angle_rebound_royal_road": shots["shotAngleReboundRoyalRoad"],
        }
    )
    mask = (
        pd.Series(shooting_skaters).gt(pd.Series(defending_skaters))
        & pd.Series(defending_skaters).isin([3, 4])
        & pd.Series(shooting_skaters).isin([4, 5, 6])
        & ~empty_net
        & frame["x_goal"].notna()
        & frame["shooting_team_code"].notna()
        & frame["defending_team_code"].notna()
    )
    frame = add_movement_bucket(frame.loc[mask].copy())
    frame["attack_type"] = frame["movement_bucket"].map(SpecialTeamsMatchupModel.ATTACK_LABELS).fillna("unknown")
    return frame


def compact_current_maps(frame: pd.DataFrame, rows_per_profile: int) -> list[dict]:
    model = SpecialTeamsMatchupModel(db_connection=None)
    model.data = frame
    maps = model._team_shot_maps()
    if maps.empty:
        return []
    compact = (
        maps.sort_values("map_score", ascending=False)
        .groupby(["team", "profile_type"], sort=True, group_keys=False)
        .head(rows_per_profile)
        .sort_values(["team", "profile_type", "map_score"], ascending=[True, True, False])
    )
    return json.loads(compact.to_json(orient="records"))


def main() -> None:
    args = parse_args()
    frame = normalized_pk_shots(args.shots)
    rows = compact_current_maps(frame, args.rows_per_team_profile)
    if not rows:
        raise RuntimeError("No current-season team maps were generated.")

    snapshot = json.loads(args.snapshot.read_text(encoding="utf-8-sig"))
    season = int(frame["season"].max())
    history = [row for row in snapshot.get("teamShotMaps", []) if int(row.get("season", 0)) != season]
    snapshot["teamShotMaps"] = rows + history
    payload = json.dumps(snapshot, separators=(",", ":"), ensure_ascii=False) + "\n"
    args.snapshot.write_text(payload, encoding="utf-8")

    pp_teams = sorted({row["team"] for row in rows if row["profile_type"] == "pp_attack"})
    pk_teams = sorted({row["team"] for row in rows if row["profile_type"] == "pk_leak"})
    print(
        json.dumps(
            {
                "season": season,
                "pk_shots": len(frame),
                "rows": len(rows),
                "pp_teams": len(pp_teams),
                "pk_teams": len(pk_teams),
                "bytes": len(payload.encode("utf-8")),
            }
        )
    )


if __name__ == "__main__":
    main()

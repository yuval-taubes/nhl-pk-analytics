using Microsoft.Extensions.Logging;
using NhlPkIngest.Models;
using static NhlPkIngest.Services.ZoneEntryDetector;

namespace NhlPkIngest.Services;

/// <summary>Observed offensive-zone windows, not continuous puck control.</summary>
public class PossessionTracker(ILogger<PossessionTracker> logger)
{
    public List<Possession> ExtractPossessions(
        List<ProcessedEvent> events, int gameId, int homeTeamId, string strengthFilter)
    {
        var result = new List<Possession>();
        Possession? active = null;
        ProcessedEvent? previous = null;
        int startSeconds = 0;

        void Close(ProcessedEvent end, string reason)
        {
            if (active == null) return;
            active.EndType = reason;
            active.EndEventId = end.EventId;
            active.EndEventOriginalIdx = end.OriginalEventIdx;
            // Serial IDs are still zero before insert. Compute elapsed time from
            // the actual endpoints, including for the shotless retention rule.
            active.DurationSeconds = end.PeriodTimeSeconds - startSeconds;
            if (active.ShotCount > 0 || active.DurationSeconds > 5)
                result.Add(active);
            active = null;
        }

        foreach (var evt in events)
        {
            var prev = previous;
            previous = evt;
            if (prev != null && (prev.Period != evt.Period ||
                                 prev.PeriodTimeSeconds > evt.PeriodTimeSeconds))
            {
                Close(prev, "STOPPAGE");
                prev = null;
            }
            if (evt.Strength != strengthFilter)
            {
                if (prev != null) Close(prev, "STRENGTH_CHANGE");
                previous = null;
                continue;
            }

            var type = evt.EventType;
            if (IsStoppage(type))
            {
                Close(evt, type == "penalty" ? "PENALTY" : "STOPPAGE");
                continue;
            }

            bool shot = type is "shot-on-goal" or "missed-shot" or "blocked-shot" or "shot" or "goal";
            if (active != null)
            {
                // New starts must never share an event with the preceding window.
                if (type == "faceoff")
                    Close(prev!, "STOPPAGE");
                else if (evt.EventTeamId != null && evt.EventTeamId != active.TeamId &&
                         (shot || type is "takeaway" or "giveaway" or "puck-recovery" or "carry" or "pass"))
                    Close(prev!, "TURNOVER");
                else if (type == "giveaway" && evt.EventTeamId == active.TeamId)
                    Close(evt, "TURNOVER");
                else if (type is "clear" or "cleared" or "dump-out" ||
                         (type != "hit" && ZoneFor(evt, active.TeamId, homeTeamId) is "NZ" or "DZ"))
                    Close(prev!, "CLEAR");
                else if (type == "goal" && evt.EventTeamId == null)
                    Close(prev!, "STOPPAGE");
            }

            if (active == null && evt.EventTeamId is int team && ZoneFor(evt, team, homeTeamId) == "OZ")
            {
                var entry = type switch
                {
                    "faceoff" => "FACEOFF_START",
                    "takeaway" or "puck-recovery" => "TURNOVER",
                    _ => prev == null ? null : DetectZoneEntry(prev, evt, homeTeamId)
                };
                if (entry == null) continue;

                startSeconds = evt.PeriodTimeSeconds;
                active = new Possession
                {
                    GameId = gameId,
                    TeamId = team,
                    Strength = strengthFilter,
                    StartEventId = evt.EventId,
                    StartEventOriginalIdx = evt.OriginalEventIdx,
                    EntryType = entry,
                    EntryX = evt.XNorm,
                    EntryY = evt.YNorm,
                    StartZone = "OZ"
                };
            }

            // An attempt may itself be the first observed OZ event.
            if (active != null && shot && evt.EventTeamId == active.TeamId)
            {
                active.ShotCount++;
                if (type == "goal")
                {
                    active.GoalCount++;
                    Close(evt, "GOAL");
                }
            }
        }

        if (previous != null) Close(previous, "STOPPAGE");
        logger.LogInformation("Extracted {Count} possessions for game {GameId}, strength {Strength}",
            result.Count, gameId, strengthFilter);
        return result;
    }
}

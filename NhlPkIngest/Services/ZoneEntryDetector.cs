using NhlPkIngest.Models;

namespace NhlPkIngest.Services;

public static class ZoneEntryDetector
{
    public static string? ZoneFor(ProcessedEvent evt, int teamId, int homeTeamId)
    {
        if (evt.XNorm != null)
            return CoordinateNormalizer.DetermineZone(evt.XNorm, teamId, homeTeamId);
        if (evt.EventTeamId == null) return null;
        if (teamId == evt.EventTeamId) return evt.Zone;
        return evt.Zone switch { "OZ" => "DZ", "DZ" => "OZ", "NZ" => "NZ", _ => null };
    }

    // An event pair brackets a possible crossing, not the actual time or method.
    // Never infer a dump, carry or pass from the outcome of the shot.
    public static string? DetectZoneEntry(ProcessedEvent prev, ProcessedEvent current, int homeTeamId)
    {
        if (current.EventTeamId is not int team || prev.EventTeamId != team ||
            prev.Period != current.Period || prev.Strength != current.Strength ||
            prev.PeriodTimeSeconds > current.PeriodTimeSeconds ||
            IsStoppage(prev.EventType) || prev.EventType is "goal" or "giveaway" or "hit" ||
            ZoneFor(prev, team, homeTeamId) != "NZ" || ZoneFor(current, team, homeTeamId) != "OZ")
            return null;

        return current.EventType switch
        {
            "dumpin" or "dump" => "DUMP_IN",
            "carry" or "pass" => "CONTROLLED",
            "shot-on-goal" or "missed-shot" or "blocked-shot" or "shot" or "goal"
                or "zoneentry" or "rush" => "UNKNOWN_ENTRY",
            _ => null
        };
    }

    public static bool IsStoppage(string? type) => type is
        "stoppage" or "period-end" or "period-start" or "game-end" or
        "tv-timeout" or "timeout" or "official-timeout" or "whistle" or
        "penalty" or "delayed-penalty";
}

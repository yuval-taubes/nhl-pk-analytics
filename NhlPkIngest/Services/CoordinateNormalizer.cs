namespace NhlPkIngest.Services;

/// <summary>Home attacks toward increasing x. Event ownership never moves the rink.</summary>
public static class CoordinateNormalizer
{
    public const int RinkLength = 200;
    public const int RinkWidth = 85;
    public const int HomeBlueLine = 75;
    public const int AwayBlueLine = 125;

    public static void Normalize(int? x, int? y, string? homeDefendingSide,
        out int? xNorm, out int? yNorm)
    {
        // NHL play-by-play is centered at (0,0). A period number cannot tell
        // which end home defended first. Preserve raw values on the event.
        xNorm = x is >= -100 and <= 100 ? homeDefendingSide?.ToLowerInvariant() switch
        {
            "left" => 100 + x,
            "right" => 100 - x,
            _ => null
        } : null;

        // Retain the historical feed-side y scale, not an attack-relative wing.
        yNorm = y is >= -42 and <= 42 ? (int)Math.Round((y.Value / 42.0 + 1) * (RinkWidth / 2.0)) : null;
    }

    public static string? DetermineZone(int? xNorm, int? teamId, int homeTeamId)
    {
        if (xNorm == null || teamId == null) return null;
        if (xNorm <= HomeBlueLine) return teamId == homeTeamId ? "DZ" : "OZ";
        if (xNorm >= AwayBlueLine) return teamId == homeTeamId ? "OZ" : "DZ";
        return "NZ";
    }

    public static string? FeedZone(string? code, int? owner, int? eventTeam)
    {
        if (owner == null || eventTeam == null) return null;
        // Blocked shots can be recorded for the blocker but attributed to the shooter.
        return code?.ToUpperInvariant() switch
        {
            "O" or "OZ" => owner == eventTeam ? "OZ" : "DZ",
            "D" or "DZ" => owner == eventTeam ? "DZ" : "OZ",
            "N" or "NZ" => "NZ",
            _ => null
        };
    }
}

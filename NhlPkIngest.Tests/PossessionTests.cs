using System.Text.Json;
using Microsoft.Extensions.Logging.Abstractions;
using NhlPkIngest.Models;
using NhlPkIngest.Services;

namespace NhlPkIngest.Tests;

[TestClass]
public sealed class PossessionTests
{
    private static readonly PossessionTracker Tracker = new(NullLogger<PossessionTracker>.Instance);
    private static readonly GameIngester Ingest = new(null!, null!, Tracker, NullLogger<GameIngester>.Instance);

    [TestMethod]
    [DataRow(1, "left", 180)]
    [DataRow(1, "right", 20)]
    [DataRow(2, "left", 180)]
    [DataRow(3, "right", 20)]
    [DataRow(4, "left", 180)]
    [DataRow(5, "right", 20)]
    public void FeedDirectionAppliesToBothTeams(int period, string side, int expected)
    {
        var plays = JsonSerializer.Deserialize<List<NhlPlay>>($$$"""
        [
          {"typeDescKey":"goal","periodDescriptor":{"number":{{{period}}}},"homeTeamDefendingSide":"{{{side}}}",
           "details":{"eventOwnerTeamId":1,"xCoord":80,"yCoord":-20,"zoneCode":"O"}},
          {"typeDescKey":"hit","periodDescriptor":{"number":{{{period}}}},"homeTeamDefendingSide":"{{{side}}}",
           "details":{"eventOwnerTeamId":2,"xCoord":80,"yCoord":-20}}
        ]
        """)!;
        var (events, shots, _) = Ingest.ProcessEvents(plays, 10, 1, 2, new());
        Assert.AreEqual(expected, shots.Single().XNorm);
        Assert.AreEqual(expected, events[1].XNorm);
        Assert.AreEqual(events[0].YNorm, events[1].YNorm);
        Assert.AreEqual(expected == 180 ? "OZ" : "DZ", events[0].Zone);
        Assert.AreNotEqual(events[0].Zone, events[1].Zone);
    }

    [TestMethod]
    public void MissingSideUsesShooterRelativeFeedZoneAndKeepsUnknowns()
    {
        var blocked = new NhlPlay { TypeDescKey = "blocked-shot",
            Details = new() { EventOwnerTeamId = 2, ShootingPlayerId = 99, XCoord = -70, YCoord = 5, ZoneCode = "D" } };
        var (events, shots, _) = Ingest.ProcessEvents([blocked, new NhlPlay()], 10, 1, 2, new() { [99] = 1 });
        Assert.AreEqual(1, shots.Single().ShooterTeamId);
        Assert.AreEqual("OZ", events[0].Zone);
        Assert.IsNull(events[0].XNorm);
        Assert.AreEqual(-70, events[0].X);
        Assert.IsNull(events[1].Zone);
        CoordinateNormalizer.Normalize(101, 43, "left", out var x, out var y);
        Assert.IsNull(x);
        Assert.IsNull(y);
    }

    private static ProcessedEvent E(string type, int seconds, int? team = 1, int? x = 170,
        int period = 1, string strength = "4v5") => new()
    {
        EventTeamId = team, XNorm = x, Zone = CoordinateNormalizer.DetermineZone(x, team, 1),
        EventType = type, Period = period, Strength = strength, PeriodTimeSeconds = seconds
    };

    private static List<Possession> Track(params ProcessedEvent[] events)
    {
        for (int i = 0; i < events.Length; i++) events[i].OriginalEventIdx = i;
        return Tracker.ExtractPossessions([.. events], 10, 1, "4v5");
    }

    [TestMethod]
    public void PreInsertClockRetainsLongShotlessWindows()
    {
        var p = Track(E("faceoff", 15), E("stoppage", 24, null, null)).Single();
        Assert.AreEqual(9m, p.DurationSeconds);
        Assert.AreEqual(0, p.ShotCount);
        Assert.IsEmpty(Track(E("faceoff", 15), E("stoppage", 20, null, null)));
    }

    [TestMethod]
    public void HitDoesNotTransferControlAndBlockIsCountedForShooter()
    {
        var p = Track(E("faceoff", 12), E("hit", 14, 2), E("blocked-shot", 16), E("goal", 16)).Single();
        Assert.AreEqual("FACEOFF_START", p.EntryType);
        Assert.AreEqual(2, p.ShotCount);
        Assert.AreEqual(1, p.GoalCount);
        Assert.AreEqual(3, p.EndEventOriginalIdx);
        Assert.AreEqual("GOAL", p.EndType);
    }

    [TestMethod]
    public void AwayEntryCountsFirstShotWithoutInferringMethod()
    {
        var p = Track(E("faceoff", 0, 2, 100), E("shot-on-goal", 6, 2, 25), E("goal", 9, 2, 14)).Single();
        Assert.AreEqual("UNKNOWN_ENTRY", p.EntryType);
        Assert.AreEqual(2, p.ShotCount);
        Assert.AreEqual(3m, p.DurationSeconds);
        var goal = Track(E("faceoff", 0, 2, 100), E("goal", 6, 2, 25)).Single();
        Assert.AreEqual("GOAL", goal.EndType);
        Assert.AreEqual(0m, goal.DurationSeconds);
    }

    [TestMethod]
    public void BoundariesDisallowCrossingEvenOnClockTies()
    {
        foreach (var boundary in new[] { E("stoppage", 8), E("penalty", 8), E("giveaway", 8),
            E("takeaway", 8, 2), E("goal", 8, 2, 20), E("hit", 8, strength: "5v5"),
            E("faceoff", 8, 2), E("hit", 8, strength: "PK") })
        {
            var p = Track(E("faceoff", 0), E("missed-shot", 7), boundary, E("goal", 8)).Single();
            Assert.AreNotEqual("GOAL", p.EndType);
            Assert.AreEqual(0, p.GoalCount);
        }
        Assert.IsEmpty(Track(E("faceoff", 8, x: 100), E("goal", 9, period: 2)));
        Assert.IsEmpty(Track(E("faceoff", 8, x: 100), E("goal", 7)));
        Assert.IsEmpty(Track(E("stoppage", 7, x: 100), E("goal", 9)));
        Assert.IsEmpty(Track(E("faceoff", 8, x: null), E("goal", 9)));
    }

    [TestMethod]
    public void ASecondStartDoesNotOverlapTheFirst()
    {
        var list = Track(E("faceoff", 1), E("shot", 4), E("faceoff", 4, 2, 21), E("goal", 8, 2, 20));
        Assert.HasCount(2, list);
        Assert.AreEqual(1, list[0].EndEventOriginalIdx);
        Assert.AreEqual(2, list[1].StartEventOriginalIdx);
        Assert.AreEqual(2, list[1].TeamId);
    }

    [TestMethod]
    public void KnownExitEndsWindowAndReentryIsSeparate()
    {
        var list = Track(E("faceoff", 1), E("shot", 4), E("pass", 7, x: 100),
            E("carry", 8), E("goal", 10));
        Assert.HasCount(2, list);
        Assert.AreEqual("CLEAR", list[0].EndType);
        Assert.AreEqual("CONTROLLED", list[1].EntryType);
        Assert.AreEqual(3, list[1].StartEventOriginalIdx);
    }
}

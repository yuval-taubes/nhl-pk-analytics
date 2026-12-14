using Npgsql;
using NpgsqlTypes;
using Microsoft.Extensions.Logging;
using NhlPkIngest.Models;

namespace NhlPkIngest.Services;

public class DatabaseManager
{
    private const int MaintenanceCommandTimeoutSeconds = 180;

    private readonly string _connectionString;
    private readonly ILogger<DatabaseManager> _logger;

    public DatabaseManager(string connectionString, ILogger<DatabaseManager> logger)
    {
        _connectionString = connectionString;
        _logger = logger;
    }

    public NpgsqlConnection CreateConnection()
    {
        var conn = new NpgsqlConnection(_connectionString);
        conn.Open();
        return conn;
    }

    public async Task InitializeSchemaAsync()
    {
        _logger.LogInformation("Initializing database schema...");
        var ddl = await File.ReadAllTextAsync("schema.sql");
        await using var conn = CreateConnection();
        await using var cmd = new NpgsqlCommand(ddl, conn);
        cmd.CommandTimeout = MaintenanceCommandTimeoutSeconds;
        await cmd.ExecuteNonQueryAsync();
        _logger.LogInformation("Schema initialization complete.");
    }

    public async Task<HashSet<int>> GetExistingGameIdsAsync()
    {
        var gameIds = new HashSet<int>();
        await using var conn = CreateConnection();
        await using var cmd = new NpgsqlCommand("SELECT game_id FROM games", conn);
        await using var reader = await cmd.ExecuteReaderAsync();
        while (await reader.ReadAsync())
        {
            gameIds.Add(reader.GetInt32(0));
        }
        _logger.LogInformation("Found {Count} existing games in database.", gameIds.Count);
        return gameIds;
    }

    public async Task<List<int>> GetShiftSourceAvailableGamesWithoutRowsAsync()
    {
        var gameIds = new List<int>();
        await using var conn = CreateConnection();
        await using var cmd = new NpgsqlCommand(
            @"SELECT gsss.game_id
              FROM game_shift_source_status gsss
              WHERE gsss.source_status = 'available'
                AND NOT EXISTS (SELECT 1 FROM game_shifts gs WHERE gs.game_id = gsss.game_id)
              ORDER BY gsss.game_id",
            conn);
        await using var reader = await cmd.ExecuteReaderAsync();
        while (await reader.ReadAsync()) gameIds.Add(reader.GetInt32(0));
        _logger.LogInformation("Found {Count} verified shift-source games without ingested rows.", gameIds.Count);
        return gameIds;
    }

    public async Task<bool> HasGameShiftsAsync(int gameId)
    {
        await using var conn = CreateConnection();
        await using var cmd = new NpgsqlCommand(
            "SELECT EXISTS (SELECT 1 FROM game_shifts WHERE game_id = @gameId)",
            conn);
        cmd.Parameters.Add("gameId", NpgsqlDbType.Integer).Value = gameId;
        return (bool)(await cmd.ExecuteScalarAsync() ?? false);
    }

    public async Task DeleteGameDataAsync(NpgsqlConnection conn, NpgsqlTransaction transaction, int gameId)
    {
        var statements = new[]
        {
            @"DELETE FROM shots s
              USING events e
              WHERE s.event_id = e.event_id
                AND e.game_id = @gameId",
            @"DELETE FROM event_on_ice_players eoip
              USING events e
              WHERE eoip.event_id = e.event_id
                AND e.game_id = @gameId",
            @"DELETE FROM event_manpower em
              USING events e
              WHERE em.event_id = e.event_id
                AND e.game_id = @gameId",
            @"DELETE FROM event_players ep
              USING events e
              WHERE ep.event_id = e.event_id
                AND e.game_id = @gameId",
            "DELETE FROM game_shifts WHERE game_id = @gameId",
            "DELETE FROM possessions WHERE game_id = @gameId",
            "DELETE FROM events WHERE game_id = @gameId",
            "DELETE FROM game_players WHERE game_id = @gameId"
        };

        foreach (var sql in statements)
        {
            await using var cmd = new NpgsqlCommand(sql, conn, transaction);
            cmd.CommandTimeout = MaintenanceCommandTimeoutSeconds;
            cmd.Parameters.Add("gameId", NpgsqlDbType.Integer).Value = gameId;
            var deleted = await cmd.ExecuteNonQueryAsync();
            _logger.LogDebug("Deleted {Count} existing rows for game {GameId}", deleted, gameId);
        }
    }

    public async Task UpsertGamesAsync(NpgsqlConnection conn, NpgsqlTransaction transaction, List<Game> games)
    {
        if (games.Count == 0) return;

        await using var cmd = new NpgsqlCommand(
            @"INSERT INTO games (game_id, season, game_date, home_team_id, away_team_id, home_score, away_score)
              VALUES (@game_id, @season, @game_date, @home_team_id, @away_team_id, @home_score, @away_score)
              ON CONFLICT (game_id) DO UPDATE SET
                season = EXCLUDED.season,
                game_date = EXCLUDED.game_date,
                home_team_id = EXCLUDED.home_team_id,
                away_team_id = EXCLUDED.away_team_id,
                home_score = EXCLUDED.home_score,
                away_score = EXCLUDED.away_score",
            conn, transaction);

        cmd.Parameters.Add("@game_id", NpgsqlDbType.Integer);
        cmd.Parameters.Add("@season", NpgsqlDbType.Varchar);
        cmd.Parameters.Add("@game_date", NpgsqlDbType.Date);
        cmd.Parameters.Add("@home_team_id", NpgsqlDbType.Integer);
        cmd.Parameters.Add("@away_team_id", NpgsqlDbType.Integer);
        cmd.Parameters.Add("@home_score", NpgsqlDbType.Integer);
        cmd.Parameters.Add("@away_score", NpgsqlDbType.Integer);
        await cmd.PrepareAsync();

        foreach (var game in games)
        {
            cmd.Parameters["@game_id"].Value = game.GameId;
            cmd.Parameters["@season"].Value = (object?)game.Season ?? DBNull.Value;
            cmd.Parameters["@game_date"].Value = game.GameDate;
            cmd.Parameters["@home_team_id"].Value = game.HomeTeamId;
            cmd.Parameters["@away_team_id"].Value = game.AwayTeamId;
            cmd.Parameters["@home_score"].Value = game.HomeScore;
            cmd.Parameters["@away_score"].Value = game.AwayScore;
            await cmd.ExecuteNonQueryAsync();
        }

        _logger.LogDebug("Upserted {Count} games.", games.Count);
    }

    public async Task UpsertTeamsAsync(NpgsqlConnection conn, NpgsqlTransaction transaction, List<Team> teams)
    {
        if (teams.Count == 0) return;

        await using var cmd = new NpgsqlCommand(
            @"INSERT INTO teams (team_id, name, abbreviation)
              VALUES (@id, @name, @abbrev)
              ON CONFLICT (team_id) DO UPDATE SET
                name = EXCLUDED.name,
                abbreviation = EXCLUDED.abbreviation",
            conn, transaction);

        cmd.Parameters.Add("@id", NpgsqlDbType.Integer);
        cmd.Parameters.Add("@name", NpgsqlDbType.Varchar);
        cmd.Parameters.Add("@abbrev", NpgsqlDbType.Varchar);
        await cmd.PrepareAsync();

        foreach (var team in teams.DistinctBy(t => t.TeamId))
        {
            cmd.Parameters["@id"].Value = team.TeamId;
            cmd.Parameters["@name"].Value = team.Name;
            cmd.Parameters["@abbrev"].Value = team.Abbreviation;
            await cmd.ExecuteNonQueryAsync();
        }
    }

    public async Task UpsertPlayersAsync(NpgsqlConnection conn, NpgsqlTransaction transaction, List<Player> players)
    {
        if (players.Count == 0) return;

        await using var cmd = new NpgsqlCommand(
            @"INSERT INTO players (player_id, full_name, position)
              VALUES (@id, @name, @pos)
              ON CONFLICT (player_id) DO UPDATE SET
                full_name = EXCLUDED.full_name,
                position = EXCLUDED.position",
            conn, transaction);

        cmd.Parameters.Add("@id", NpgsqlDbType.Integer);
        cmd.Parameters.Add("@name", NpgsqlDbType.Varchar);
        cmd.Parameters.Add("@pos", NpgsqlDbType.Varchar);
        await cmd.PrepareAsync();

        foreach (var player in players.DistinctBy(p => p.PlayerId))
        {
            cmd.Parameters["@id"].Value = player.PlayerId;
            cmd.Parameters["@name"].Value = player.FullName;
            cmd.Parameters["@pos"].Value = player.Position;
            await cmd.ExecuteNonQueryAsync();
        }
    }

    public async Task UpsertGamePlayersAsync(NpgsqlConnection conn, NpgsqlTransaction transaction, List<GamePlayer> gamePlayers)
    {
        if (gamePlayers.Count == 0) return;

        await using var cmd = new NpgsqlCommand(
            @"INSERT INTO game_players (game_id, player_id, team_id)
              VALUES (@game_id, @player_id, @team_id)
              ON CONFLICT (game_id, player_id) DO UPDATE SET
                team_id = EXCLUDED.team_id",
            conn, transaction);

        cmd.Parameters.Add("@game_id", NpgsqlDbType.Integer);
        cmd.Parameters.Add("@player_id", NpgsqlDbType.Integer);
        cmd.Parameters.Add("@team_id", NpgsqlDbType.Integer);
        await cmd.PrepareAsync();

        foreach (var gp in gamePlayers.DistinctBy(gp => (gp.GameId, gp.PlayerId)))
        {
            cmd.Parameters["@game_id"].Value = gp.GameId;
            cmd.Parameters["@player_id"].Value = gp.PlayerId;
            cmd.Parameters["@team_id"].Value = gp.TeamId;
            await cmd.ExecuteNonQueryAsync();
        }
    }

    public async Task InsertEventsAsync(NpgsqlConnection conn, List<Event> events)
    {
        if (events.Count == 0) return;

        await using var writer = await conn.BeginBinaryImportAsync(
            @"COPY events (game_id, event_idx, period, period_time_seconds, event_type,
               event_team_id, x, y, x_norm, y_norm, zone, strength, description,
               home_skaters, away_skaters)
               FROM STDIN (FORMAT BINARY)");

        foreach (var evt in events)
        {
            await writer.StartRowAsync();
            await writer.WriteAsync(evt.GameId, NpgsqlDbType.Integer);
            await writer.WriteAsync(evt.EventIdx, NpgsqlDbType.Integer);
            await writer.WriteAsync(evt.Period, NpgsqlDbType.Integer);
            await writer.WriteAsync(evt.PeriodTimeSeconds, NpgsqlDbType.Integer);
            await writer.WriteAsync(evt.EventType, NpgsqlDbType.Varchar);
            await writer.WriteAsync(evt.EventTeamId == null ? DBNull.Value : (object)evt.EventTeamId.Value, NpgsqlDbType.Integer);
            await writer.WriteAsync(evt.X == null ? DBNull.Value : (object)evt.X.Value, NpgsqlDbType.Integer);
            await writer.WriteAsync(evt.Y == null ? DBNull.Value : (object)evt.Y.Value, NpgsqlDbType.Integer);
            await writer.WriteAsync(evt.XNorm == null ? DBNull.Value : (object)evt.XNorm.Value, NpgsqlDbType.Integer);
            await writer.WriteAsync(evt.YNorm == null ? DBNull.Value : (object)evt.YNorm.Value, NpgsqlDbType.Integer);
            await writer.WriteAsync(evt.Zone == null ? DBNull.Value : (object)evt.Zone, NpgsqlDbType.Varchar);
            await writer.WriteAsync(evt.Strength == null ? DBNull.Value : (object)evt.Strength, NpgsqlDbType.Varchar);
            await writer.WriteAsync(evt.Description == null ? DBNull.Value : (object)evt.Description, NpgsqlDbType.Text);
            await writer.WriteAsync(evt.HomeSkaters, NpgsqlDbType.Integer);
            await writer.WriteAsync(evt.AwaySkaters, NpgsqlDbType.Integer);
        }

        await writer.CompleteAsync();
        _logger.LogDebug("Inserted {Count} events.", events.Count);
    }

    public async Task<int[]> GetEventIdsBatchAsync(NpgsqlConnection conn, NpgsqlTransaction transaction, int gameId, int count)
    {
        await using var cmd = new NpgsqlCommand(
            @"SELECT event_id
              FROM events
              WHERE game_id = @gameId
              ORDER BY event_idx",
            conn, transaction);
        cmd.Parameters.AddWithValue("gameId", gameId);

        var ids = new List<int>();
        await using var reader = await cmd.ExecuteReaderAsync();
        while (await reader.ReadAsync())
        {
            ids.Add(reader.GetInt32(0));
        }

        if (ids.Count != count)
        {
            throw new InvalidOperationException($"Expected {count} event IDs for game {gameId}, found {ids.Count}.");
        }

        return ids.ToArray();
    }

    public async Task InsertPossessionsAsync(NpgsqlConnection conn, NpgsqlTransaction transaction, List<Possession> possessions)
    {
        if (possessions.Count == 0) return;

        const string insertSql = @"INSERT INTO possessions (game_id, team_id, start_event_id, end_event_id, strength,
                entry_type, entry_x, entry_y, start_zone, end_type, duration_seconds,
                shot_count, goal_count, xg_sum)
              VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
              RETURNING possession_id";

        await using var batch = new NpgsqlBatch(conn, transaction);
        foreach (var poss in possessions)
        {
            var command = new NpgsqlBatchCommand(insertSql);
            command.Parameters.Add(new NpgsqlParameter { NpgsqlDbType = NpgsqlDbType.Integer, Value = poss.GameId });
            command.Parameters.Add(new NpgsqlParameter { NpgsqlDbType = NpgsqlDbType.Integer, Value = poss.TeamId });
            command.Parameters.Add(new NpgsqlParameter { NpgsqlDbType = NpgsqlDbType.Integer, Value = poss.StartEventId });
            command.Parameters.Add(new NpgsqlParameter { NpgsqlDbType = NpgsqlDbType.Integer, Value = poss.EndEventId });
            command.Parameters.Add(new NpgsqlParameter { NpgsqlDbType = NpgsqlDbType.Varchar, Value = (object?)poss.Strength ?? DBNull.Value });
            command.Parameters.Add(new NpgsqlParameter { NpgsqlDbType = NpgsqlDbType.Varchar, Value = (object?)poss.EntryType ?? DBNull.Value });
            command.Parameters.Add(new NpgsqlParameter { NpgsqlDbType = NpgsqlDbType.Integer, Value = (object?)poss.EntryX ?? DBNull.Value });
            command.Parameters.Add(new NpgsqlParameter { NpgsqlDbType = NpgsqlDbType.Integer, Value = (object?)poss.EntryY ?? DBNull.Value });
            command.Parameters.Add(new NpgsqlParameter { NpgsqlDbType = NpgsqlDbType.Varchar, Value = (object?)poss.StartZone ?? DBNull.Value });
            command.Parameters.Add(new NpgsqlParameter { NpgsqlDbType = NpgsqlDbType.Varchar, Value = (object?)poss.EndType ?? DBNull.Value });
            command.Parameters.Add(new NpgsqlParameter { NpgsqlDbType = NpgsqlDbType.Numeric, Value = poss.DurationSeconds });
            command.Parameters.Add(new NpgsqlParameter { NpgsqlDbType = NpgsqlDbType.Integer, Value = poss.ShotCount });
            command.Parameters.Add(new NpgsqlParameter { NpgsqlDbType = NpgsqlDbType.Integer, Value = poss.GoalCount });
            command.Parameters.Add(new NpgsqlParameter { NpgsqlDbType = NpgsqlDbType.Numeric, Value = poss.XgSum });
            batch.BatchCommands.Add(command);
        }

        await using var reader = await batch.ExecuteReaderAsync();
        for (var index = 0; index < possessions.Count; index++)
        {
            if (!await reader.ReadAsync())
            {
                throw new InvalidOperationException($"Possession insert {index + 1} did not return an ID.");
            }

            possessions[index].PossessionId = reader.GetInt32(0);
            if (index < possessions.Count - 1 && !await reader.NextResultAsync())
            {
                throw new InvalidOperationException($"Possession batch ended after {index + 1} of {possessions.Count} rows.");
            }
        }

        _logger.LogDebug("Inserted {Count} possessions.", possessions.Count);
    }

    public async Task InsertShotsAsync(NpgsqlConnection conn, List<Shot> shots)
    {
        if (shots.Count == 0) return;

        await using var writer = await conn.BeginBinaryImportAsync(
            @"COPY shots (event_id, possession_id, shooter_id, x, y, x_norm, y_norm, shot_type, is_goal, xg)
              FROM STDIN (FORMAT BINARY)");

        foreach (var shot in shots)
        {
            await writer.StartRowAsync();
            await writer.WriteAsync(shot.EventId, NpgsqlDbType.Integer);
            await writer.WriteAsync(shot.PossessionId == 0 ? DBNull.Value : (object)shot.PossessionId, NpgsqlDbType.Integer);
            await writer.WriteAsync(shot.ShooterId == 0 ? DBNull.Value : (object)shot.ShooterId, NpgsqlDbType.Integer);
            await writer.WriteAsync(shot.X == null ? DBNull.Value : (object)shot.X.Value, NpgsqlDbType.Integer);
            await writer.WriteAsync(shot.Y == null ? DBNull.Value : (object)shot.Y.Value, NpgsqlDbType.Integer);
            await writer.WriteAsync(shot.XNorm == null ? DBNull.Value : (object)shot.XNorm.Value, NpgsqlDbType.Integer);
            await writer.WriteAsync(shot.YNorm == null ? DBNull.Value : (object)shot.YNorm.Value, NpgsqlDbType.Integer);
            await writer.WriteAsync(shot.ShotType == null ? DBNull.Value : (object)shot.ShotType, NpgsqlDbType.Varchar);
            await writer.WriteAsync(shot.IsGoal, NpgsqlDbType.Boolean);
            await writer.WriteAsync(shot.Xg, NpgsqlDbType.Numeric);
        }

        await writer.CompleteAsync();
        _logger.LogDebug("Inserted {Count} shots.", shots.Count);
    }

    public async Task InsertEventPlayersAsync(NpgsqlConnection conn, List<EventPlayer> eventPlayers)
    {
        if (eventPlayers.Count == 0) return;

        var distinct = eventPlayers
            .GroupBy(ep => (ep.EventId, ep.PlayerId))
            .Select(g => g.First())
            .ToList();

        await using var writer = await conn.BeginBinaryImportAsync(
            "COPY event_players (event_id, player_id, team_id, is_home, original_event_idx) FROM STDIN (FORMAT BINARY)");

        foreach (var ep in distinct)
        {
            await writer.StartRowAsync();
            await writer.WriteAsync(ep.EventId, NpgsqlDbType.Integer);
            await writer.WriteAsync(ep.PlayerId, NpgsqlDbType.Integer);
            await writer.WriteAsync(ep.TeamId, NpgsqlDbType.Integer);
            await writer.WriteAsync(ep.IsHome, NpgsqlDbType.Boolean);
            await writer.WriteAsync(ep.OriginalEventIdx, NpgsqlDbType.Integer);
        }

        await writer.CompleteAsync();
        _logger.LogDebug("Inserted {Count} event_players (deduped from {Original})", distinct.Count, eventPlayers.Count);
    }
    public async Task InsertGameShiftsAsync(NpgsqlConnection conn, List<GameShift> shifts)
    {
        if (shifts.Count == 0) return;

        var distinct = shifts
            .GroupBy(s => (s.GameId, s.SourceShiftId))
            .Select(g => g.First())
            .ToList();

        await using var writer = await conn.BeginBinaryImportAsync(
            @"COPY game_shifts (source_shift_id, game_id, player_id, team_id, is_home,
                period, shift_number, start_time, end_time, duration, start_seconds,
                end_seconds, start_game_seconds, end_game_seconds, duration_seconds)
              FROM STDIN (FORMAT BINARY)");

        foreach (var shift in distinct)
        {
            await writer.StartRowAsync();
            await writer.WriteAsync(shift.SourceShiftId, NpgsqlDbType.Integer);
            await writer.WriteAsync(shift.GameId, NpgsqlDbType.Integer);
            await writer.WriteAsync(shift.PlayerId, NpgsqlDbType.Integer);
            await writer.WriteAsync(shift.TeamId, NpgsqlDbType.Integer);
            await writer.WriteAsync(shift.IsHome, NpgsqlDbType.Boolean);
            await writer.WriteAsync(shift.Period, NpgsqlDbType.Integer);
            await writer.WriteAsync(shift.ShiftNumber, NpgsqlDbType.Integer);
            await writer.WriteAsync((object?)shift.StartTime ?? DBNull.Value, NpgsqlDbType.Varchar);
            await writer.WriteAsync((object?)shift.EndTime ?? DBNull.Value, NpgsqlDbType.Varchar);
            await writer.WriteAsync((object?)shift.Duration ?? DBNull.Value, NpgsqlDbType.Varchar);
            await writer.WriteAsync(shift.StartSeconds, NpgsqlDbType.Integer);
            await writer.WriteAsync(shift.EndSeconds, NpgsqlDbType.Integer);
            await writer.WriteAsync(shift.StartGameSeconds, NpgsqlDbType.Integer);
            await writer.WriteAsync(shift.EndGameSeconds, NpgsqlDbType.Integer);
            await writer.WriteAsync(shift.DurationSeconds, NpgsqlDbType.Numeric);
        }

        await writer.CompleteAsync();
        _logger.LogDebug("Inserted {Count} game_shifts (deduped from {Original})", distinct.Count, shifts.Count);
    }

    public async Task UpsertShiftSourceStatusAsync(
        NpgsqlConnection conn,
        NpgsqlTransaction transaction,
        int gameId,
        ShiftSourceResult source)
    {
        await using var cmd = new NpgsqlCommand(
            @"INSERT INTO game_shift_source_status
                (game_id, source_status, checked_at, row_count, endpoint_url, http_status_code, error_message)
              VALUES (@gameId, @status, NOW(), @rowCount, @endpointUrl, @httpStatusCode, @errorMessage)
              ON CONFLICT (game_id) DO UPDATE SET
                source_status = EXCLUDED.source_status,
                checked_at = EXCLUDED.checked_at,
                row_count = EXCLUDED.row_count,
                endpoint_url = EXCLUDED.endpoint_url,
                http_status_code = EXCLUDED.http_status_code,
                error_message = EXCLUDED.error_message",
            conn, transaction);
        cmd.Parameters.Add("gameId", NpgsqlDbType.Integer).Value = gameId;
        cmd.Parameters.Add("status", NpgsqlDbType.Varchar).Value = source.Status;
        cmd.Parameters.Add("rowCount", NpgsqlDbType.Integer).Value = source.Rows.Count;
        cmd.Parameters.Add("endpointUrl", NpgsqlDbType.Varchar).Value = source.EndpointUrl;
        cmd.Parameters.Add("httpStatusCode", NpgsqlDbType.Integer).Value = source.HttpStatusCode is null ? DBNull.Value : source.HttpStatusCode.Value;
        cmd.Parameters.Add("errorMessage", NpgsqlDbType.Text).Value = source.ErrorMessage is null ? DBNull.Value : source.ErrorMessage;
        await cmd.ExecuteNonQueryAsync();
    }

    public async Task InsertEventOnIcePlayersAsync(NpgsqlConnection conn, List<EventOnIcePlayer> players)
    {
        if (players.Count == 0) return;

        var distinct = players
            .GroupBy(p => (p.EventId, p.PlayerId))
            .Select(g => g.First())
            .ToList();

        await using var writer = await conn.BeginBinaryImportAsync(
            "COPY event_on_ice_players (event_id, player_id, team_id, is_home, is_goalie, is_skater, original_event_idx) FROM STDIN (FORMAT BINARY)");

        foreach (var player in distinct)
        {
            await writer.StartRowAsync();
            await writer.WriteAsync(player.EventId, NpgsqlDbType.Integer);
            await writer.WriteAsync(player.PlayerId, NpgsqlDbType.Integer);
            await writer.WriteAsync(player.TeamId, NpgsqlDbType.Integer);
            await writer.WriteAsync(player.IsHome, NpgsqlDbType.Boolean);
            await writer.WriteAsync(player.IsGoalie, NpgsqlDbType.Boolean);
            await writer.WriteAsync(player.IsSkater, NpgsqlDbType.Boolean);
            await writer.WriteAsync(player.OriginalEventIdx, NpgsqlDbType.Integer);
        }

        await writer.CompleteAsync();
        _logger.LogDebug("Inserted {Count} event_on_ice_players (deduped from {Original})", distinct.Count, players.Count);
    }

    public async Task InsertEventManpowerAsync(NpgsqlConnection conn, List<EventManpower> manpower)
    {
        if (manpower.Count == 0) return;

        await using var writer = await conn.BeginBinaryImportAsync(
            @"COPY event_manpower (event_id, original_event_idx, home_skaters_shift,
                away_skaters_shift, home_goalie_id, away_goalie_id, home_goalie_pulled,
                away_goalie_pulled, strength_state_shift, strength_code_shift, matches_situation_code)
              FROM STDIN (FORMAT BINARY)");

        foreach (var row in manpower)
        {
            await writer.StartRowAsync();
            await writer.WriteAsync(row.EventId, NpgsqlDbType.Integer);
            await writer.WriteAsync(row.OriginalEventIdx, NpgsqlDbType.Integer);
            await writer.WriteAsync(row.HomeSkatersShift, NpgsqlDbType.Integer);
            await writer.WriteAsync(row.AwaySkatersShift, NpgsqlDbType.Integer);
            await writer.WriteAsync(row.HomeGoalieId == null ? DBNull.Value : (object)row.HomeGoalieId.Value, NpgsqlDbType.Integer);
            await writer.WriteAsync(row.AwayGoalieId == null ? DBNull.Value : (object)row.AwayGoalieId.Value, NpgsqlDbType.Integer);
            await writer.WriteAsync(row.HomeGoaliePulled, NpgsqlDbType.Boolean);
            await writer.WriteAsync(row.AwayGoaliePulled, NpgsqlDbType.Boolean);
            await writer.WriteAsync((object?)row.StrengthStateShift ?? DBNull.Value, NpgsqlDbType.Varchar);
            await writer.WriteAsync((object?)row.StrengthCodeShift ?? DBNull.Value, NpgsqlDbType.Varchar);
            await writer.WriteAsync(row.MatchesSituationCode, NpgsqlDbType.Boolean);
        }

        await writer.CompleteAsync();
        _logger.LogDebug("Inserted {Count} event_manpower rows", manpower.Count);
    }
    public async Task<Dictionary<string, int>> GetShiftValidationCountsAsync(int gameId)
    {
        var counts = new Dictionary<string, int>();
        await using var conn = CreateConnection();
        await using var cmd = new NpgsqlCommand(
            @"SELECT 'game_shifts' AS name, COUNT(*)::int AS count FROM game_shifts WHERE game_id = @gameId
              UNION ALL
              SELECT 'event_on_ice_players', COUNT(*)::int
              FROM event_on_ice_players eoip
              JOIN events e ON e.event_id = eoip.event_id
              WHERE e.game_id = @gameId
              UNION ALL
              SELECT 'event_manpower', COUNT(*)::int
              FROM event_manpower em
              JOIN events e ON e.event_id = em.event_id
              WHERE e.game_id = @gameId
              UNION ALL
              SELECT 'event_manpower_matches', COUNT(*)::int
              FROM event_manpower em
              JOIN events e ON e.event_id = em.event_id
              WHERE e.game_id = @gameId AND em.matches_situation_code",
            conn);
        cmd.Parameters.Add("gameId", NpgsqlDbType.Integer).Value = gameId;

        await using var reader = await cmd.ExecuteReaderAsync();
        while (await reader.ReadAsync())
        {
            counts[reader.GetString(0)] = reader.GetInt32(1);
        }

        return counts;
    }
}

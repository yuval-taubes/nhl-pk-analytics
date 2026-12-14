using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using NhlPkIngest.Models;

namespace NhlPkIngest.Services;

public class NhlApiClient
{
    private readonly HttpClient _httpClient;
    private readonly ILogger<NhlApiClient> _logger;
    private readonly int _maxRetries;
    private readonly int _delayMs;
    private readonly int _scheduleDelayMs;

    public NhlApiClient(HttpClient httpClient, IConfiguration config, ILogger<NhlApiClient> logger)
    {
        _httpClient = httpClient;
        _logger = logger;
        _maxRetries = Math.Max(1, config.GetValue<int>("NhlApi:MaxRetries", 5));
        _delayMs = Math.Max(100, config.GetValue<int>("NhlApi:DelayMs", 500));
        _scheduleDelayMs = Math.Max(0, config.GetValue<int>("NhlApi:ScheduleDelayMs", 100));
    }

    public async Task<NhlPlayByPlayResponse?> GetPlayByPlayAsync(int gameId, CancellationToken cancellationToken = default)
    {
        var url = $"https://api-web.nhle.com/v1/gamecenter/{gameId}/play-by-play";
        using var response = await GetWithRetriesAsync(url, $"play-by-play for game {gameId}", cancellationToken);
        if (response is null)
        {
            return null;
        }

        if (response.StatusCode is HttpStatusCode.NotFound or HttpStatusCode.Forbidden)
        {
            _logger.LogDebug("Game {GameId} unavailable ({Status}).", gameId, response.StatusCode);
            return null;
        }

        if (!response.IsSuccessStatusCode)
        {
            _logger.LogWarning("Game {GameId} returned status {Status}", gameId, response.StatusCode);
            return null;
        }

        try
        {
            var pbp = await response.Content.ReadFromJsonAsync<NhlPlayByPlayResponse>(cancellationToken: cancellationToken);
            if (pbp?.Plays is not { Count: > 0 })
            {
                _logger.LogDebug("Game {GameId} returned no plays.", gameId);
                return null;
            }

            return pbp;
        }
        catch (JsonException ex)
        {
            _logger.LogWarning(ex, "JSON parse error for game {GameId}", gameId);
            return null;
        }
    }

    public async Task<ShiftSourceResult> GetShiftChartsAsync(int gameId, CancellationToken cancellationToken = default)
    {
        var url = $"https://api.nhle.com/stats/rest/en/shiftcharts?cayenneExp=gameId={gameId}";
        using var response = await GetWithRetriesAsync(url, $"shiftcharts for game {gameId}", cancellationToken);
        if (response is null)
        {
            return new ShiftSourceResult { Status = "request_error", EndpointUrl = url, ErrorMessage = "Request failed after retries" };
        }

        if (!response.IsSuccessStatusCode)
        {
            var statusCode = (int)response.StatusCode;
            _logger.LogWarning("Shiftcharts for game {GameId} returned status {Status}", gameId, response.StatusCode);
            return new ShiftSourceResult
            {
                Status = "request_error",
                EndpointUrl = url,
                HttpStatusCode = statusCode,
                ErrorMessage = $"HTTP {statusCode}",
            };
        }

        try
        {
            var shifts = await response.Content.ReadFromJsonAsync<NhlShiftChartResponse>(cancellationToken: cancellationToken);
            var rows = shifts?.Data?.Where(shift => !string.IsNullOrWhiteSpace(shift.Duration)).ToList() ?? [];
            return new ShiftSourceResult
            {
                Status = rows.Count > 0 ? "available" : "missing_empty_response",
                EndpointUrl = url,
                HttpStatusCode = (int)response.StatusCode,
                Rows = rows,
            };
        }
        catch (JsonException ex)
        {
            _logger.LogWarning(ex, "JSON parse error for game {GameId} shiftcharts", gameId);
            return new ShiftSourceResult { Status = "request_error", EndpointUrl = url, ErrorMessage = "Invalid JSON response" };
        }
    }

    public async Task<List<int>> GetGameIdsForSeasonAsync(string season, CancellationToken cancellationToken = default)
    {
        if (season.Length != 8
            || !int.TryParse(season[..4], out var seasonStartYear)
            || !int.TryParse(season[4..], out var seasonEndYear)
            || seasonEndYear != seasonStartYear + 1)
        {
            throw new ArgumentException("Season must use the eight-digit start/end format, for example 20242025.", nameof(season));
        }

        var gameIds = new HashSet<int>();
        var startDate = new DateOnly(seasonStartYear, 10, 1);
        var endDate = new DateOnly(seasonEndYear, 4, 30);
        var scheduleWindows = 0;
        var scheduleDaysWithGames = 0;

        _logger.LogInformation("Fetching weekly schedules from {Start} to {End} for season {Season}", startDate, endDate, season);

        // The NHL schedule response contains a full gameWeek. Advancing seven days avoids
        // downloading and parsing the same games once for every day of the season.
        for (var date = startDate; date <= endDate; date = date.AddDays(7))
        {
            cancellationToken.ThrowIfCancellationRequested();
            scheduleWindows++;
            var url = $"https://api-web.nhle.com/v1/schedule/{date:yyyy-MM-dd}";
            using var response = await GetWithRetriesAsync(url, $"schedule for {date:yyyy-MM-dd}", cancellationToken);
            if (response is null || response.StatusCode == HttpStatusCode.NotFound)
            {
                continue;
            }

            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning("Schedule for {Date} returned status {Status}", date, response.StatusCode);
                continue;
            }

            try
            {
                await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
                using var document = await JsonDocument.ParseAsync(stream, cancellationToken: cancellationToken);
                if (!document.RootElement.TryGetProperty("gameWeek", out var gameWeek))
                {
                    continue;
                }

                foreach (var day in gameWeek.EnumerateArray())
                {
                    if (!day.TryGetProperty("games", out var games))
                    {
                        continue;
                    }

                    if (games.GetArrayLength() > 0)
                    {
                        scheduleDaysWithGames++;
                    }

                    foreach (var game in games.EnumerateArray())
                    {
                        if (!game.TryGetProperty("id", out var idElement)
                            || game.TryGetProperty("gameType", out var gameType) && gameType.GetInt32() != 2
                            || !game.TryGetProperty("season", out var seasonElement)
                            || seasonElement.GetInt32().ToString() != season)
                        {
                            continue;
                        }

                        gameIds.Add(idElement.GetInt32());
                    }
                }
            }
            catch (JsonException ex)
            {
                _logger.LogWarning(ex, "Invalid schedule JSON for {Date}", date);
            }

            if (_scheduleDelayMs > 0)
            {
                await Task.Delay(_scheduleDelayMs, cancellationToken);
            }
        }

        _logger.LogInformation(
            "Found {Count} unique game IDs across {DaysWithGames} game days in {Windows} schedule requests for season {Season}",
            gameIds.Count,
            scheduleDaysWithGames,
            scheduleWindows,
            season);
        return gameIds.Order().ToList();
    }

    private async Task<HttpResponseMessage?> GetWithRetriesAsync(
        string url,
        string resource,
        CancellationToken cancellationToken)
    {
        for (var attempt = 1; attempt <= _maxRetries; attempt++)
        {
            try
            {
                _logger.LogDebug("Fetching {Resource}, attempt {Attempt}", resource, attempt);
                var response = await _httpClient.GetAsync(
                    url,
                    HttpCompletionOption.ResponseHeadersRead,
                    cancellationToken);
                var statusCode = (int)response.StatusCode;
                var transient = statusCode == 429 || statusCode >= 500;
                if (!transient || attempt == _maxRetries)
                {
                    return response;
                }

                var delay = RetryDelay(response, attempt);
                _logger.LogWarning(
                    "Transient status {Status} fetching {Resource}; retrying in {DelayMs} ms",
                    response.StatusCode,
                    resource,
                    delay.TotalMilliseconds);
                response.Dispose();
                await Task.Delay(delay, cancellationToken);
            }
            catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
            {
                if (attempt == _maxRetries)
                {
                    _logger.LogWarning("Timed out fetching {Resource} after {Attempts} attempts", resource, attempt);
                    return null;
                }

                await Task.Delay(Backoff(attempt), cancellationToken);
            }
            catch (HttpRequestException ex)
            {
                _logger.LogWarning(ex, "Attempt {Attempt} failed fetching {Resource}", attempt, resource);
                if (attempt == _maxRetries)
                {
                    return null;
                }

                await Task.Delay(Backoff(attempt), cancellationToken);
            }
        }

        return null;
    }

    private TimeSpan RetryDelay(HttpResponseMessage response, int attempt)
    {
        var retryAfter = response.Headers.RetryAfter?.Delta;
        return retryAfter is { } serverDelay && serverDelay <= TimeSpan.FromSeconds(60)
            ? serverDelay
            : Backoff(attempt);
    }

    private TimeSpan Backoff(int attempt)
    {
        var exponentialDelay = _delayMs * (1 << Math.Min(attempt - 1, 6));
        return TimeSpan.FromMilliseconds(Math.Min(exponentialDelay, 30_000) + Random.Shared.Next(0, 250));
    }
}

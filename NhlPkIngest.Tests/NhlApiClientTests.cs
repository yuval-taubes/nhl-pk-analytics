using System.Net;
using System.Net.Http.Headers;
using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using NhlPkIngest.Services;

namespace NhlPkIngest.Tests;

[TestClass]
public sealed class NhlApiClientTests
{
    [TestMethod]
    public async Task SeasonSchedule_UsesWeeklyWindowsInsteadOfDailyRequests()
    {
        var handler = new StubHandler((_, _) => JsonResponse("{\"gameWeek\":[]}"));
        using var httpClient = new HttpClient(handler);
        var client = CreateClient(httpClient, scheduleDelayMs: 0);

        var gameIds = await client.GetGameIdsForSeasonAsync("20242025");

        Assert.IsEmpty(gameIds);
        Assert.AreEqual(31, handler.RequestCount);
    }

    [TestMethod]
    public async Task ShiftCharts_RetriesTransientStatusAndPreservesEmptySourceState()
    {
        var handler = new StubHandler((_, requestNumber) =>
        {
            if (requestNumber == 1)
            {
                var unavailable = new HttpResponseMessage(HttpStatusCode.ServiceUnavailable);
                unavailable.Headers.RetryAfter = new RetryConditionHeaderValue(TimeSpan.Zero);
                return unavailable;
            }

            return JsonResponse("{\"data\":[]}");
        });
        using var httpClient = new HttpClient(handler);
        var client = CreateClient(httpClient, maxRetries: 2, scheduleDelayMs: 0);

        var result = await client.GetShiftChartsAsync(2024020001);

        Assert.AreEqual("missing_empty_response", result.Status);
        Assert.AreEqual(2, handler.RequestCount);
    }

    [TestMethod]
    public async Task SeasonSchedule_RejectsMalformedSeasonBeforeNetworkUse()
    {
        var handler = new StubHandler((_, _) => JsonResponse("{\"gameWeek\":[]}"));
        using var httpClient = new HttpClient(handler);
        var client = CreateClient(httpClient, scheduleDelayMs: 0);

        await Assert.ThrowsAsync<ArgumentException>(() => client.GetGameIdsForSeasonAsync("2024"));
        Assert.AreEqual(0, handler.RequestCount);
    }

    private static NhlApiClient CreateClient(
        HttpClient httpClient,
        int maxRetries = 3,
        int scheduleDelayMs = 0)
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["NhlApi:MaxRetries"] = maxRetries.ToString(),
                ["NhlApi:DelayMs"] = "100",
                ["NhlApi:ScheduleDelayMs"] = scheduleDelayMs.ToString(),
            })
            .Build();
        return new NhlApiClient(httpClient, configuration, NullLogger<NhlApiClient>.Instance);
    }

    private static HttpResponseMessage JsonResponse(string json) => new(HttpStatusCode.OK)
    {
        Content = new StringContent(json, Encoding.UTF8, "application/json"),
    };

    private sealed class StubHandler(
        Func<HttpRequestMessage, int, HttpResponseMessage> responder) : HttpMessageHandler
    {
        public int RequestCount { get; private set; }

        protected override Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken)
        {
            RequestCount++;
            return Task.FromResult(responder(request, RequestCount));
        }
    }
}

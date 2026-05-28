using System.Net;
using System.Net.Http.Json;

namespace SyncStock.Backend.Tests.Infrastructure;

public static class ApiTestCsrf
{
    public static async Task AddHeaderAsync(HttpClient client)
    {
        var response = await client.GetAsync("/api/auth/csrf");
        var payload = await response.Content.ReadFromJsonAsync<CsrfResponse>();

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.NotNull(payload);

        client.DefaultRequestHeaders.Remove("X-CSRF-TOKEN");
        client.DefaultRequestHeaders.Add("X-CSRF-TOKEN", payload!.Token);
    }

    private sealed record CsrfResponse(string Token);
}

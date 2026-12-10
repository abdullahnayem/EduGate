using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Xunit;

namespace EduGate.Tests;

[Collection("api")]
public class AuthTests(ApiFactory f)
{
    private static HttpRequestMessage Req(HttpMethod m, string url, string? cookie = null, bool csrf = true, string? origin = "http://localhost:3001")
    {
        var r = new HttpRequestMessage(m, url);
        if (csrf) r.Headers.Add("X-EduGate-CSRF", "1");
        if (origin != null) r.Headers.Add("Origin", origin);
        if (cookie != null) r.Headers.Add("Cookie", cookie);
        return r;
    }

    private static string RefreshCookie(HttpResponseMessage res)
    {
        var sc = res.Headers.GetValues("Set-Cookie").First(h => h.StartsWith("eg_refresh="));
        Assert.Contains("httponly", sc, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("samesite=strict", sc, StringComparison.OrdinalIgnoreCase);
        return sc.Split(';')[0];
    }

    [Fact]
    public async Task Admin_endpoints_require_authentication()
    {
        var res = await f.Client().GetAsync("/api/v1/admin/dashboard");
        Assert.Equal(401, (int)res.StatusCode);
        Assert.Equal("unauthorized", await res.ErrorCode());
    }

    [Fact]
    public async Task Garbage_token_is_rejected()
    {
        var c = f.Client(); c.DefaultRequestHeaders.Authorization = new("Bearer", "not.a.token");
        Assert.Equal(401, (int)(await c.GetAsync("/api/v1/admin/dashboard")).StatusCode);
    }

    [Fact]
    public async Task Login_with_wrong_password_gives_generic_error()
    {
        var res = await f.Client().PostJson("/api/v1/auth/login", new { email = ApiFactory.AdminEmail, password = "wrong-password" });
        Assert.Equal(401, (int)res.StatusCode);
        var unknown = await f.Client().PostJson("/api/v1/auth/login", new { email = "nobody@tests.edugate.test", password = "wrong-password" });
        Assert.Equal(await res.Content.ReadAsStringAsync().ContinueWith(t => JsonDocument.Parse(t.Result).RootElement.GetProperty("error").GetProperty("message").GetString()),
                     JsonDocument.Parse(await unknown.Content.ReadAsStringAsync()).RootElement.GetProperty("error").GetProperty("message").GetString());
    }

    [Fact]
    public async Task Successful_login_returns_token_and_httponly_cookie_but_no_refresh_token_in_body()
    {
        var res = await f.Client().PostJson("/api/v1/auth/login", new { email = ApiFactory.AdminEmail, password = ApiFactory.AdminPassword });
        res.EnsureSuccessStatusCode();
        RefreshCookie(res);
        var body = await res.Content.ReadAsStringAsync();
        Assert.Contains("accessToken", body);
        Assert.DoesNotContain("refreshToken", body, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Account_locks_out_after_repeated_failures()
    {
        const string email = "lockme@tests.edugate.test";
        await f.CreateUserAsync(email, "L0ck!Passw0rd-Test", "Counselor");
        for (var i = 0; i < 5; i++) await f.Client().PostJson("/api/v1/auth/login", new { email, password = "bad-password-" + i });
        var res = await f.Client().PostJson("/api/v1/auth/login", new { email, password = "L0ck!Passw0rd-Test" });
        Assert.Equal(423, (int)res.StatusCode); // locked: even the right password is refused
    }

    [Fact]
    public async Task Refresh_requires_csrf_header_and_allowed_origin()
    {
        var login = await f.Client().PostJson("/api/v1/auth/login", new { email = ApiFactory.AdminEmail, password = ApiFactory.AdminPassword });
        var cookie = RefreshCookie(login);
        Assert.Equal(403, (int)(await f.Client().SendAsync(Req(HttpMethod.Post, "/api/v1/auth/refresh", cookie, csrf: false))).StatusCode);
        Assert.Equal(403, (int)(await f.Client().SendAsync(Req(HttpMethod.Post, "/api/v1/auth/refresh", cookie, origin: "https://evil.example"))).StatusCode);
        Assert.Equal(200, (int)(await f.Client().SendAsync(Req(HttpMethod.Post, "/api/v1/auth/refresh", cookie))).StatusCode);
    }

    [Fact]
    public async Task Refresh_token_rotates_and_reuse_after_grace_revokes_the_family()
    {
        var login = await f.Client().PostJson("/api/v1/auth/login", new { email = ApiFactory.AdminEmail, password = ApiFactory.AdminPassword });
        var first = RefreshCookie(login);
        var r1 = await f.Client().SendAsync(Req(HttpMethod.Post, "/api/v1/auth/refresh", first));
        Assert.Equal(200, (int)r1.StatusCode);
        var second = RefreshCookie(r1);
        Assert.NotEqual(first, second);

        await Task.Delay(TimeSpan.FromSeconds(11)); // past the 10s concurrency grace window
        var replay = await f.Client().SendAsync(Req(HttpMethod.Post, "/api/v1/auth/refresh", first));
        Assert.Equal(401, (int)replay.StatusCode);
        // family revoked: the legitimately-rotated token no longer works either
        var after = await f.Client().SendAsync(Req(HttpMethod.Post, "/api/v1/auth/refresh", second));
        Assert.Equal(401, (int)after.StatusCode);
    }

    [Fact]
    public async Task Logout_revokes_the_refresh_token()
    {
        var login = await f.Client().PostJson("/api/v1/auth/login", new { email = ApiFactory.AdminEmail, password = ApiFactory.AdminPassword });
        var cookie = RefreshCookie(login);
        var res = await f.Client().SendAsync(Req(HttpMethod.Post, "/api/v1/auth/logout", cookie));
        Assert.True((int)res.StatusCode is 200 or 204);
        Assert.Equal(401, (int)(await f.Client().SendAsync(Req(HttpMethod.Post, "/api/v1/auth/refresh", cookie))).StatusCode);
    }

    [Fact]
    public async Task Deactivated_user_loses_access_immediately()
    {
        const string email = "deactivate@tests.edugate.test", pw = "D3act!Passw0rd-Test";
        await f.CreateUserAsync(email, pw, "ContentEditor");
        var user = await f.AsAsync(email, pw);
        Assert.Equal(200, (int)(await user.GetAsync("/api/v1/auth/me")).StatusCode);

        var admin = await f.AsAdminAsync();
        var list = await (await admin.GetAsync("/api/v1/admin/users?search=deactivate")).Content.ReadFromJsonAsync<JsonDocument>();
        var id = list!.RootElement.GetProperty("data").EnumerateArray().First().GetProperty("id").GetString();
        var upd = await admin.PutJson($"/api/v1/admin/users/{id}", new { fullName = "Deactivated", role = "ContentEditor", isActive = false });
        upd.EnsureSuccessStatusCode();

        Assert.Equal(401, (int)(await user.GetAsync("/api/v1/auth/me")).StatusCode);
    }

    [Fact]
    public async Task Forgot_password_never_reveals_whether_an_account_exists()
    {
        var a = await f.Client().PostJson("/api/v1/auth/forgot-password", new { email = ApiFactory.AdminEmail });
        var b = await f.Client().PostJson("/api/v1/auth/forgot-password", new { email = "ghost@tests.edugate.test" });
        Assert.Equal(a.StatusCode, b.StatusCode);
    }
}

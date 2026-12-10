using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using EduGate.Domain.Common;
using EduGate.Domain.Entities;
using EduGate.Infrastructure.Persistence;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Testcontainers.MsSql;
using Xunit;

namespace EduGate.Tests;

/// <summary>
/// Boots the real API against a real SQL Server. Uses EDUGATE_TEST_SQL (a server connection string without Database=)
/// when set, otherwise starts a throw-away SQL Server container with Testcontainers. Each factory gets its own database.
/// </summary>
public class ApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    public const string AdminEmail = "admin@tests.edugate.test";
    public const string AdminPassword = "Adm1n!Passw0rd-Test";
    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    private static MsSqlContainer? _container;
    private static readonly SemaphoreSlim Gate = new(1, 1);
    private string _db = "EduGateTest_" + Guid.NewGuid().ToString("N")[..12];
    private string _server = "";
    private string _storage = Path.Combine(Path.GetTempPath(), "edugate-test-" + Guid.NewGuid().ToString("N")[..8]);

    protected virtual Dictionary<string, string?> Overrides => new()
    {
        ["RateLimiting:LoginPermitPerMinute"] = "1000", ["RateLimiting:FormsPermitPer10Minutes"] = "1000", ["RateLimiting:GlobalPermitPerMinute"] = "100000",
    };

    private static async Task<string> ServerConnectionAsync()
    {
        var env = Environment.GetEnvironmentVariable("EDUGATE_TEST_SQL");
        if (!string.IsNullOrWhiteSpace(env)) return env;
        await Gate.WaitAsync();
        try
        {
            if (_container is null)
            {
                _container = new MsSqlBuilder().WithImage("mcr.microsoft.com/mssql/server:2025-latest").Build();
                await _container.StartAsync();
            }
            return _container.GetConnectionString();
        }
        finally { Gate.Release(); }
    }

    public async Task InitializeAsync()
    {
        _server = await ServerConnectionAsync();
        Directory.CreateDirectory(_storage);
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await db.Database.MigrateAsync();
        await scope.ServiceProvider.GetRequiredService<EduGate.Infrastructure.Seeding.DatabaseSeeder>().SeedAsync();
        await CreateUserAsync(AdminEmail, AdminPassword, Roles.SuperAdmin);
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        // Resolved lazily: the factory builds the host on first access to Services, after InitializeAsync assigned _server.
        _server = _server.Length > 0 ? _server : ServerConnectionAsync().GetAwaiter().GetResult();
        var cs = new SqlConnectionStringBuilder(_server) { InitialCatalog = _db, TrustServerCertificate = true }.ConnectionString;
        builder.UseEnvironment("Development");
        builder.UseSetting("ConnectionStrings:DefaultConnection", cs);
        builder.UseSetting("Jwt:Secret", "test-only-secret-" + new string('k', 40));
        builder.UseSetting("Storage:RootPath", _storage);
        builder.UseSetting("DataProtection:KeysPath", Path.Combine(_storage, ".keys"));
        builder.UseSetting("Spam:MinFillSeconds", "2");
        builder.UseSetting("Cors:AllowedOrigins:0", "http://localhost:3000");
        builder.UseSetting("Cors:AllowedOrigins:1", "http://localhost:3001");
        builder.UseSetting("Seed:Path", FindSeedDir());
        foreach (var (k, v) in Overrides) builder.UseSetting(k, v);
    }

    private static string FindSeedDir()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir != null && !Directory.Exists(Path.Combine(dir.FullName, "database", "seed"))) dir = dir.Parent;
        return dir is null ? Path.Combine(AppContext.BaseDirectory, "Seed") : Path.Combine(dir.FullName, "database", "seed");
    }

    public async Task CreateUserAsync(string email, string password, string role)
    {
        using var scope = Services.CreateScope();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        if (await users.FindByEmailAsync(email) is not null) return;
        var u = new ApplicationUser { UserName = email, Email = email, FullName = "Test " + role, EmailConfirmed = true, IsActive = true, CreatedAt = DateTime.UtcNow };
        var r = await users.CreateAsync(u, password);
        Assert.True(r.Succeeded, string.Join(";", r.Errors.Select(e => e.Description)));
        await users.AddToRoleAsync(u, role);
    }

    public new async Task DisposeAsync()
    {
        try { using var scope = Services.CreateScope(); await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.EnsureDeletedAsync(); } catch { /* best effort */ }
        try { Directory.Delete(_storage, true); } catch { }
        await base.DisposeAsync();
    }

    Task IAsyncLifetime.DisposeAsync() => DisposeAsync();

    // ---------- helpers ----------
    public HttpClient Client() => CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = false, AllowAutoRedirect = false });

    public async Task<string> LoginAsync(string email, string password)
    {
        var c = Client();
        var res = await c.PostAsJsonAsync("/api/v1/auth/login", new { email, password });
        res.EnsureSuccessStatusCode();
        var doc = await res.Content.ReadFromJsonAsync<JsonDocument>();
        return doc!.RootElement.GetProperty("data").GetProperty("accessToken").GetString()!;
    }

    public async Task<HttpClient> AsAsync(string email, string password)
    {
        var c = Client();
        c.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", await LoginAsync(email, password));
        return c;
    }

    public Task<HttpClient> AsAdminAsync() => AsAsync(AdminEmail, AdminPassword);

    public async Task<HttpClient> AsRoleAsync(string role)
    {
        var email = $"role-{role.ToLowerInvariant()}@tests.edugate.test"; const string pw = "R0le!Passw0rd-Test";
        await CreateUserAsync(email, pw, role);
        return await AsAsync(email, pw);
    }
}

public static class Http
{
    public static async Task<JsonElement> Data(this HttpResponseMessage r)
    {
        var doc = await r.Content.ReadFromJsonAsync<JsonDocument>();
        return doc!.RootElement.GetProperty("data").Clone();
    }
    public static async Task<string> ErrorCode(this HttpResponseMessage r)
    {
        var doc = await r.Content.ReadFromJsonAsync<JsonDocument>();
        return doc!.RootElement.GetProperty("error").GetProperty("code").GetString()!;
    }
    public static Task<HttpResponseMessage> PostJson(this HttpClient c, string url, object body) => c.PostAsJsonAsync(url, body, ApiFactory.Json);
    public static Task<HttpResponseMessage> PutJson(this HttpClient c, string url, object body) => c.PutAsJsonAsync(url, body, ApiFactory.Json);
}

[CollectionDefinition("api")]
public sealed class ApiCollection : ICollectionFixture<ApiFactory> { }

using System.Net;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using EduGate.API.Cli;
using EduGate.API.Http;
using EduGate.Application.Abstractions;
using EduGate.Application.Common;
using EduGate.Domain.Common;
using EduGate.Domain.Entities;
using EduGate.Infrastructure;
using EduGate.Infrastructure.Persistence;
using EduGate.Infrastructure.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.FileProviders;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using Serilog;
using Serilog.Formatting.Compact;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

// ---------- logging (structured) ----------
builder.Host.UseSerilog((ctx, lc) =>
{
    lc.ReadFrom.Configuration(ctx.Configuration).Enrich.FromLogContext().Enrich.WithProperty("App", "EduGate.API")
      .MinimumLevel.Override("Microsoft.AspNetCore", Serilog.Events.LogEventLevel.Warning)
      .MinimumLevel.Override("Microsoft.EntityFrameworkCore", Serilog.Events.LogEventLevel.Warning);
    if (ctx.HostingEnvironment.IsDevelopment()) lc.WriteTo.Console(outputTemplate: "[{Timestamp:HH:mm:ss} {Level:u3}] {Message:lj} {Properties:j}{NewLine}{Exception}");
    else lc.WriteTo.Console(new RenderedCompactJsonFormatter());
    var logDir = ctx.Configuration["Logging:FilePath"];
    if (!string.IsNullOrWhiteSpace(logDir)) lc.WriteTo.File(new RenderedCompactJsonFormatter(), Path.Combine(logDir, "edugate-.log"), rollingInterval: RollingInterval.Day, retainedFileCountLimit: 14);
});

var cfg = builder.Configuration;
builder.Services.AddEduGate(cfg);
builder.Services.AddHttpContextAccessor();
builder.Services.Replace(ServiceDescriptor.Scoped<ICurrentUser, HttpCurrentUser>());

// Data-protection keys must survive restarts or password-reset links break.
var keysPath = cfg["DataProtection:KeysPath"];
var dp = builder.Services.AddDataProtection().SetApplicationName("EduGate");
if (!string.IsNullOrWhiteSpace(keysPath)) { Directory.CreateDirectory(keysPath); dp.PersistKeysToFileSystem(new DirectoryInfo(keysPath)); }

builder.WebHost.ConfigureKestrel(k => { k.AddServerHeader = false; k.Limits.MaxRequestBodySize = 12 * 1024 * 1024; });

// ---------- MVC ----------
builder.Services.AddControllers(o => { o.Filters.Add<ValidationFilter>(); o.Filters.Add<ApiEnvelopeFilter>(); })
    .AddJsonOptions(o =>
    {
        o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(allowIntegerValues: false));
        o.JsonSerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.Never;
    })
    .ConfigureApiBehaviorOptions(o => o.InvalidModelStateResponseFactory = ctx =>
    {
        var details = ctx.ModelState.Where(e => e.Value?.Errors.Count > 0)
            .ToDictionary(e => string.IsNullOrEmpty(e.Key) ? "request" : e.Key.TrimStart('$', '.'), e => e.Value!.Errors.Select(x => string.IsNullOrWhiteSpace(x.ErrorMessage) || x.ErrorMessage.Contains("JSON") ? "Invalid value." : x.ErrorMessage).Distinct().ToArray());
        return new ObjectResult(new ApiResponse<object> { Success = false, TraceId = ctx.HttpContext.TraceIdentifier, Error = new ApiError { Code = "validation_failed", Message = "One or more fields are invalid.", Details = details } }) { StatusCode = 400 };
    });
builder.Services.AddResponseCaching();

// ---------- auth ----------
var jwt = cfg.GetSection("Jwt").Get<JwtOptions>() ?? new JwtOptions();
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(o =>
{
    o.MapInboundClaims = false;
    o.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true, ValidIssuer = jwt.Issuer, ValidateAudience = true, ValidAudience = jwt.Audience, ValidateLifetime = true, ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(string.IsNullOrEmpty(jwt.Secret) ? new string('x', 32) : jwt.Secret)),
        ClockSkew = TimeSpan.FromSeconds(30), RoleClaimType = System.Security.Claims.ClaimTypes.Role, NameClaimType = "name", ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
    };
    o.Events = new JwtBearerEvents
    {
        // Deactivated users / changed roles take effect immediately instead of waiting for token expiry.
        OnTokenValidated = async ctx =>
        {
            var db = ctx.HttpContext.RequestServices.GetRequiredService<AppDbContext>();
            var id = Guid.TryParse(ctx.Principal?.FindFirst("sub")?.Value, out var g) ? g : Guid.Empty;
            var stamp = ctx.Principal?.FindFirst("sec")?.Value;
            var u = await db.Users.AsNoTracking().Where(x => x.Id == id).Select(x => new { x.IsActive, x.SecurityStamp }).FirstOrDefaultAsync();
            if (u is null || !u.IsActive || u.SecurityStamp != stamp) ctx.Fail("Session is no longer valid.");
        },
        OnChallenge = ctx => { ctx.HandleResponse(); return Envelope.WriteErrorAsync(ctx.HttpContext, 401, "unauthorized", "Authentication is required."); },
        OnForbidden = ctx => Envelope.WriteErrorAsync(ctx.HttpContext, 403, "forbidden", "You do not have permission to perform this action."),
    };
});
builder.Services.AddAuthorization(o =>
{
    o.AddPolicy(Policies.ManageContent, p => p.RequireRole(Roles.SuperAdmin, Roles.Admin, Roles.ContentEditor));
    o.AddPolicy(Policies.ManageLeads, p => p.RequireRole(Roles.SuperAdmin, Roles.Admin, Roles.Counselor));
    o.AddPolicy(Policies.ManageSettings, p => p.RequireRole(Roles.SuperAdmin, Roles.Admin));
    o.AddPolicy(Policies.ManageUsers, p => p.RequireRole(Roles.SuperAdmin));
    o.AddPolicy(Policies.AnyStaff, p => p.RequireRole(Roles.All));
});

// ---------- CORS (allow-list only) ----------
var origins = cfg.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(o => o.AddDefaultPolicy(p =>
{
    if (origins.Length > 0) p.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod().AllowCredentials().WithExposedHeaders("Content-Disposition", "Retry-After").SetPreflightMaxAge(TimeSpan.FromMinutes(10));
}));

// ---------- rate limiting ----------
var rl = cfg.GetSection("RateLimiting");
string Ip(HttpContext c) => c.Connection.RemoteIpAddress?.ToString() ?? "unknown";
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = 429;
    o.OnRejected = async (ctx, ct) =>
    {
        if (ctx.Lease.TryGetMetadata(MetadataName.RetryAfter, out var ra)) ctx.HttpContext.Response.Headers.RetryAfter = ((int)ra.TotalSeconds).ToString();
        await Envelope.WriteErrorAsync(ctx.HttpContext, 429, "rate_limited", "Too many requests. Please wait a moment and try again.");
    };
    o.AddPolicy("login", c => RateLimitPartition.GetFixedWindowLimiter("login:" + Ip(c), _ => new FixedWindowRateLimiterOptions { PermitLimit = rl.GetValue("LoginPermitPerMinute", 5), Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
    // Session restore on page load must not be starved by the strict credential limiter.
    o.AddPolicy("refresh", c => RateLimitPartition.GetFixedWindowLimiter("refresh:" + Ip(c), _ => new FixedWindowRateLimiterOptions { PermitLimit = rl.GetValue("RefreshPermitPerMinute", 30), Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
    o.AddPolicy("forms", c => RateLimitPartition.GetFixedWindowLimiter("forms:" + Ip(c), _ => new FixedWindowRateLimiterOptions { PermitLimit = rl.GetValue("FormsPermitPer10Minutes", 8), Window = TimeSpan.FromMinutes(10), QueueLimit = 0 }));
    o.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(c =>
        RateLimitPartition.GetSlidingWindowLimiter("global:" + Ip(c), _ => new SlidingWindowRateLimiterOptions { PermitLimit = rl.GetValue("GlobalPermitPerMinute", 600), Window = TimeSpan.FromMinutes(1), SegmentsPerWindow = 6, QueueLimit = 0 }));
});

// ---------- forwarded headers (behind nginx) ----------
builder.Services.Configure<ForwardedHeadersOptions>(o =>
{
    o.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto | ForwardedHeaders.XForwardedHost;
    o.ForwardLimit = 1;
    var nets = cfg.GetSection("ForwardedHeaders:KnownNetworks").Get<string[]>() ?? [];
    if (nets.Length > 0)
    {
        o.KnownIPNetworks.Clear(); o.KnownProxies.Clear();
        foreach (var n in nets) o.KnownIPNetworks.Add(System.Net.IPNetwork.Parse(n));
    }
});

// ---------- health / swagger ----------
builder.Services.AddHealthChecks().AddDbContextCheck<AppDbContext>("sqlserver", tags: ["ready"]);
var swaggerOn = builder.Environment.IsDevelopment() || cfg.GetValue("Swagger:Enabled", false);
if (swaggerOn)
{
    builder.Services.AddEndpointsApiExplorer();
    builder.Services.AddSwaggerGen(c =>
    {
        c.SwaggerDoc("v1", new OpenApiInfo { Title = "EduGate International API", Version = "v1", Description = "Public content, lead capture and admin APIs." });
        c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme { Type = SecuritySchemeType.Http, Scheme = "bearer", BearerFormat = "JWT", Description = "Paste the access token from POST /api/v1/auth/login." });
        c.AddSecurityRequirement(doc => new OpenApiSecurityRequirement { [new OpenApiSecuritySchemeReference("Bearer", doc)] = [] });
        c.CustomSchemaIds(t => t.FullName!.Replace("EduGate.Application.Features.", "").Replace('+', '.'));
    });
}

var app = builder.Build();

// ---------- CLI commands (migrate | seed | provision-admin) run instead of the web server ----------
if (args.Length > 0 && Commands.Names.Contains(args[0])) return await Commands.RunAsync(app, args);

if (cfg.GetValue("Database:AutoMigrate", false))
{
    using var scope = app.Services.CreateScope();
    await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.MigrateAsync();
    if (cfg.GetValue("Database:AutoSeed", false)) await scope.ServiceProvider.GetRequiredService<EduGate.Infrastructure.Seeding.DatabaseSeeder>().SeedAsync();
}

app.UseForwardedHeaders();
app.UseMiddleware<ExceptionMiddleware>();
app.UseMiddleware<SecurityHeadersMiddleware>();
if (cfg.GetValue("Https:Redirect", false)) app.UseHttpsRedirection();
app.UseSerilogRequestLogging(o => o.GetLevel = (c, _, ex) => ex != null || c.Response.StatusCode >= 500 ? Serilog.Events.LogEventLevel.Error : c.Request.Path.StartsWithSegments("/health") ? Serilog.Events.LogEventLevel.Verbose : Serilog.Events.LogEventLevel.Information);
app.UseCors();

// Uploaded media: only the storage folder is exposed, never directory listings, long immutable caching (file names are random GUIDs).
var storageRoot = Path.GetFullPath(cfg["Storage:RootPath"] ?? "storage"); Directory.CreateDirectory(storageRoot);
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(storageRoot), RequestPath = "/media", ServeUnknownFileTypes = false,
    OnPrepareResponse = c => { c.Context.Response.Headers.CacheControl = "public,max-age=31536000,immutable"; c.Context.Response.Headers["X-Content-Type-Options"] = "nosniff"; },
});

app.UseResponseCaching();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
if (swaggerOn) { app.UseSwagger(); app.UseSwaggerUI(c => c.SwaggerEndpoint("/swagger/v1/swagger.json", "EduGate API v1")); }

app.MapControllers();
app.MapHealthChecks("/health/live", new() { Predicate = _ => false }).DisableRateLimiting();
app.MapHealthChecks("/health/ready", new() { Predicate = r => r.Tags.Contains("ready") }).DisableRateLimiting();
app.MapGet("/", () => Results.Json(new { name = "EduGate International API", version = "v1", docs = swaggerOn ? "/swagger" : null })).DisableRateLimiting();

await app.RunAsync();
return 0;

public partial class Program;

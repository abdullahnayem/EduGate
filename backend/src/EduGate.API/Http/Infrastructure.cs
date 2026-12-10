using System.Security.Claims;
using System.Text.Json;
using EduGate.Application.Abstractions;
using EduGate.Application.Common;
using FluentValidation;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace EduGate.API.Http;

public sealed class HttpCurrentUser(IHttpContextAccessor accessor) : ICurrentUser
{
    private ClaimsPrincipal? P => accessor.HttpContext?.User;
    public Guid? UserId => Guid.TryParse(P?.FindFirstValue("sub") ?? P?.FindFirstValue(ClaimTypes.NameIdentifier), out var g) ? g : null;
    public string? Email => P?.FindFirstValue("email") ?? P?.FindFirstValue(ClaimTypes.Email);
    public string? DisplayName => P?.FindFirstValue("name");
    public string? IpAddress => accessor.HttpContext?.Connection.RemoteIpAddress?.ToString();
    public string? UserAgent => accessor.HttpContext?.Request.Headers.UserAgent.ToString();
    public bool IsInRole(string role) => P?.IsInRole(role) ?? false;
}

public static class Envelope
{
    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web) { Converters = { new System.Text.Json.Serialization.JsonStringEnumConverter() } };

    public static Task WriteErrorAsync(HttpContext ctx, int status, string code, string message, Dictionary<string, string[]>? details = null)
    {
        ctx.Response.StatusCode = status; ctx.Response.ContentType = "application/json";
        var body = new ApiResponse<object> { Success = false, Error = new ApiError { Code = code, Message = message, Details = details }, TraceId = ctx.TraceIdentifier };
        return ctx.Response.WriteAsync(JsonSerializer.Serialize(body, Json));
    }
}

/// <summary>Converts exceptions into the standard error envelope. Stack traces are never returned to clients.</summary>
public sealed class ExceptionMiddleware(RequestDelegate next, ILogger<ExceptionMiddleware> log)
{
    public async Task InvokeAsync(HttpContext ctx)
    {
        try { await next(ctx); }
        catch (OperationCanceledException) when (ctx.RequestAborted.IsCancellationRequested) { ctx.Response.StatusCode = 499; }
        catch (AppException ex) when (!ctx.Response.HasStarted)
        {
            if (ex.Status >= 500) log.LogError(ex, "Application error"); else log.LogInformation("Request rejected: {Code} {Message}", ex.Code, ex.Message);
            await Envelope.WriteErrorAsync(ctx, ex.Status, ex.Code, ex.Message, ex.Details);
        }
        catch (BadHttpRequestException ex) when (!ctx.Response.HasStarted)
        {
            await Envelope.WriteErrorAsync(ctx, ex.StatusCode, ex.StatusCode == 413 ? "payload_too_large" : "bad_request", ex.StatusCode == 413 ? "The request body is too large." : "The request could not be read.");
        }
        catch (Exception ex) when (!ctx.Response.HasStarted)
        {
            log.LogError(ex, "Unhandled exception for {Method} {Path}", ctx.Request.Method, ctx.Request.Path);
            await Envelope.WriteErrorAsync(ctx, 500, "server_error", "Something went wrong. Please try again later.");
        }
    }
}

public sealed class SecurityHeadersMiddleware(RequestDelegate next, IHostEnvironment env)
{
    public Task InvokeAsync(HttpContext ctx)
    {
        ctx.Response.OnStarting(() =>
        {
            var h = ctx.Response.Headers;
            h["X-Content-Type-Options"] = "nosniff";
            h["X-Frame-Options"] = "DENY";
            h["Referrer-Policy"] = "strict-origin-when-cross-origin";
            h["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(), payment=()";
            h["Cross-Origin-Opener-Policy"] = "same-origin";
            h["Cross-Origin-Resource-Policy"] = ctx.Request.Path.StartsWithSegments("/media") ? "cross-origin" : "same-site";
            if (!ctx.Request.Path.StartsWithSegments("/swagger"))
                h["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'";
            if (ctx.Request.IsHttps && !env.IsDevelopment()) h["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains";
            if (ctx.Request.Path.StartsWithSegments("/api") && !h.ContainsKey("Cache-Control")) h["Cache-Control"] = "no-store";
            return Task.CompletedTask;
        });
        return next(ctx);
    }
}

/// <summary>Server-side validation for every action argument that has a registered FluentValidation validator.</summary>
public sealed class ValidationFilter(IServiceProvider sp) : IAsyncActionFilter
{
    public async Task OnActionExecutionAsync(ActionExecutingContext ctx, ActionExecutionDelegate next)
    {
        var errors = new Dictionary<string, List<string>>();
        foreach (var arg in ctx.ActionArguments.Values)
        {
            if (arg is null) continue;
            if (sp.GetService(typeof(IValidator<>).MakeGenericType(arg.GetType())) is not IValidator validator) continue;
            var result = await validator.ValidateAsync(new ValidationContext<object>(arg), ctx.HttpContext.RequestAborted);
            foreach (var f in result.Errors)
            {
                var key = string.IsNullOrEmpty(f.PropertyName) ? "request" : string.Join('.', f.PropertyName.Split('.').Select(Camel));
                if (!errors.TryGetValue(key, out var l)) errors[key] = l = [];
                l.Add(f.ErrorMessage);
            }
        }
        if (errors.Count > 0)
        {
            ctx.Result = new ObjectResult(new ApiResponse<object>
            {
                Success = false, TraceId = ctx.HttpContext.TraceIdentifier,
                Error = new ApiError { Code = "validation_failed", Message = "One or more fields are invalid.", Details = errors.ToDictionary(k => k.Key, k => k.Value.Distinct().ToArray()) },
            }) { StatusCode = 400 };
            return;
        }
        await next();
    }

    private static string Camel(string s)
    {
        var i = s.IndexOf('[');
        var name = i >= 0 ? s[..i] : s; var rest = i >= 0 ? s[i..] : "";
        return (name.Length == 0 ? name : char.ToLowerInvariant(name[0]) + name[1..]) + rest;
    }
}

/// <summary>Wraps every successful object result in { success, data, meta, traceId }.</summary>
public sealed class ApiEnvelopeFilter : IAlwaysRunResultFilter
{
    public void OnResultExecuting(ResultExecutingContext ctx)
    {
        if (ctx.Result is ObjectResult obj && obj.StatusCode is null or >= 200 and < 300)
        {
            var t = obj.Value?.GetType();
            if (t is { IsGenericType: true } && t.GetGenericTypeDefinition() == typeof(ApiResponse<>)) return;
            if (obj.Value is IPagedResult paged)
            {
                ctx.Result = new ObjectResult(new ApiResponse<object> { Success = true, Data = paged.ItemsObject, Meta = paged.ToMeta(), TraceId = ctx.HttpContext.TraceIdentifier }) { StatusCode = obj.StatusCode };
                return;
            }
            ctx.Result = new ObjectResult(new ApiResponse<object> { Success = true, Data = obj.Value, TraceId = ctx.HttpContext.TraceIdentifier }) { StatusCode = obj.StatusCode };
        }
        else if (ctx.Result is OkResult)
        {
            ctx.Result = new ObjectResult(new ApiResponse<object> { Success = true, TraceId = ctx.HttpContext.TraceIdentifier });
        }
    }
    public void OnResultExecuted(ResultExecutedContext ctx) { }
}

[ApiController]
public abstract class ApiControllerBase : ControllerBase
{
    protected CancellationToken Ct => HttpContext.RequestAborted;
}

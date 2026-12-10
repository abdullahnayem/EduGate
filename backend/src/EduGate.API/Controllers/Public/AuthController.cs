using EduGate.API.Http;
using EduGate.Application.Common;
using EduGate.Application.Features.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace EduGate.API.Controllers.Public;

/// <summary>
/// Access token (15 min) is returned in the JSON body and kept in memory by the SPA. The rotating refresh token lives ONLY in an
/// HttpOnly, Secure, SameSite=Strict cookie scoped to /api/v1/auth. CSRF: refresh/logout require the custom X-EduGate-CSRF header
/// (forces a CORS preflight that only allow-listed origins pass) and a matching Origin when one is sent.
/// </summary>
[Route("api/v1/auth")]
public sealed class AuthController(AuthService auth, IConfiguration cfg, IHostEnvironment env) : ApiControllerBase
{
    public const string Cookie = "eg_refresh";
    private bool SecureCookie => cfg.GetValue("Auth:CookieSecure", !env.IsDevelopment());

    private void SetCookie(string token, DateTime expires)
        => Response.Cookies.Append(Cookie, token, new CookieOptions { HttpOnly = true, Secure = SecureCookie, SameSite = SameSiteMode.Strict, Path = "/api/v1/auth", Expires = expires, IsEssential = true });

    private void ClearCookie() => Response.Cookies.Delete(Cookie, new CookieOptions { HttpOnly = true, Secure = SecureCookie, SameSite = SameSiteMode.Strict, Path = "/api/v1/auth" });

    private void RequireCsrfHeader()
    {
        if (Request.Headers["X-EduGate-CSRF"] != "1") throw new ForbiddenException("Missing CSRF header.");
        var origin = Request.Headers.Origin.ToString();
        if (!string.IsNullOrEmpty(origin))
        {
            var allowed = cfg.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
            if (!allowed.Contains(origin, StringComparer.OrdinalIgnoreCase)) throw new ForbiddenException("Origin not allowed.");
        }
    }

    [HttpPost("login"), EnableRateLimiting("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest r)
    {
        var res = await auth.LoginAsync(r, HttpContext.Connection.RemoteIpAddress?.ToString(), Request.Headers.UserAgent.ToString(), Ct);
        SetCookie(res.RefreshToken, res.RefreshTokenExpiresAt);
        return Ok(res.Response);
    }

    [HttpPost("refresh"), EnableRateLimiting("refresh")]
    public async Task<IActionResult> Refresh()
    {
        RequireCsrfHeader();
        try
        {
            var res = await auth.RefreshAsync(Request.Cookies[Cookie], HttpContext.Connection.RemoteIpAddress?.ToString(), Request.Headers.UserAgent.ToString(), Ct);
            SetCookie(res.RefreshToken, res.RefreshTokenExpiresAt);
            return Ok(res.Response);
        }
        catch (UnauthorizedAppException) { ClearCookie(); throw; }
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        RequireCsrfHeader();
        await auth.LogoutAsync(Request.Cookies[Cookie], HttpContext.Connection.RemoteIpAddress?.ToString(), Ct);
        ClearCookie();
        return Ok(new { loggedOut = true });
    }

    [HttpPost("forgot-password"), EnableRateLimiting("login")]
    public async Task<IActionResult> Forgot([FromBody] ForgotPasswordRequest r)
    {
        await auth.ForgotPasswordAsync(r.Email, HttpContext.Connection.RemoteIpAddress?.ToString(), Ct);
        return Ok(new { message = "If an account exists for that email, a reset link has been sent." });
    }

    [HttpPost("reset-password"), EnableRateLimiting("login")]
    public async Task<IActionResult> Reset([FromBody] ResetPasswordRequest r)
    {
        await auth.ResetPasswordAsync(r, HttpContext.Connection.RemoteIpAddress?.ToString(), Ct);
        return Ok(new { message = "Your password has been changed. Please sign in." });
    }

    [HttpGet("me"), Authorize]
    public async Task<IActionResult> Me([FromServices] EduGate.Application.Abstractions.ICurrentUser me)
        => Ok(await auth.MeAsync(me.UserId ?? throw new UnauthorizedAppException()));
}

using EduGate.Application.Abstractions;
using EduGate.Application.Common;
using EduGate.Application.Features.Leads;
using EduGate.Domain.Common;
using EduGate.Domain.Entities;
using FluentValidation;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace EduGate.Application.Features.Auth;

public sealed record LoginRequest(string Email, string Password);
public sealed record ForgotPasswordRequest(string Email);
public sealed record ResetPasswordRequest(string Email, string Token, string NewPassword);
public sealed record CurrentUserDto(Guid Id, string Email, string FullName, List<string> Roles);
public sealed record LoginResponse(string AccessToken, DateTime AccessTokenExpiresAt, CurrentUserDto User);
/// <summary>Internal: the raw refresh token is delivered ONLY via an HttpOnly cookie, never in the JSON body.</summary>
public sealed record AuthResult(LoginResponse Response, string RefreshToken, DateTime RefreshTokenExpiresAt);

public sealed class AuthOptions { public int RefreshTokenDays { get; set; } = 14; }

public sealed class LoginValidator : AbstractValidator<LoginRequest> { public LoginValidator() { RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(200); RuleFor(x => x.Password).NotEmpty().MaximumLength(200); } }
public sealed class ForgotValidator : AbstractValidator<ForgotPasswordRequest> { public ForgotValidator() { RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(200); } }
public sealed class ResetValidator : AbstractValidator<ResetPasswordRequest>
{
    public ResetValidator() { RuleFor(x => x.Email).NotEmpty().EmailAddress(); RuleFor(x => x.Token).NotEmpty().MaximumLength(2000); RuleFor(x => x.NewPassword).NotEmpty().MaximumLength(200); }
}

public sealed class AuthService(UserManager<ApplicationUser> users, IAppDbContext db, ITokenService tokens, IClock clock, IOptions<AuthOptions> opts, EmailQueue mail, IOptions<AppOptions> app)
{
    private const string Invalid = "Invalid email or password.";

    private void Audit(string action, Guid? userId, string? email, string? ip, string? changes = null)
        => db.AuditLogs.Add(new AuditLog { Action = action, EntityType = "Auth", UserId = userId, UserEmail = email, IpAddress = ip, Changes = changes, CreatedAt = clock.UtcNow });

    public async Task<AuthResult> LoginAsync(LoginRequest r, string? ip, string? userAgent, CancellationToken ct = default)
    {
        var user = await users.FindByEmailAsync(r.Email.Trim());
        if (user is null || !user.IsActive)
        {
            Audit("LoginFailed", null, r.Email.Trim().ToLowerInvariant(), ip, user is null ? "unknown user" : "inactive");
            await db.SaveChangesAsync(ct);
            throw new UnauthorizedAppException(Invalid);
        }
        if (await users.IsLockedOutAsync(user)) { Audit("LoginBlockedLockout", user.Id, user.Email, ip); await db.SaveChangesAsync(ct); throw new AppException("account_locked", "Too many failed attempts. Try again later.", 423); }
        if (!await users.CheckPasswordAsync(user, r.Password))
        {
            await users.AccessFailedAsync(user);
            Audit("LoginFailed", user.Id, user.Email, ip, "bad password"); await db.SaveChangesAsync(ct);
            if (await users.IsLockedOutAsync(user)) throw new AppException("account_locked", "Too many failed attempts. Try again later.", 423);
            throw new UnauthorizedAppException(Invalid);
        }
        await users.ResetAccessFailedCountAsync(user);
        user.LastLoginAt = clock.UtcNow; await users.UpdateAsync(user);
        Audit("Login", user.Id, user.Email, ip);
        var result = await IssueAsync(user, Guid.NewGuid(), ip, userAgent, ct);
        return result;
    }

    private async Task<AuthResult> IssueAsync(ApplicationUser user, Guid family, string? ip, string? ua, CancellationToken ct, RefreshToken? replacing = null)
    {
        var roles = (await users.GetRolesAsync(user)).ToList();
        var (access, accessExp) = tokens.CreateAccessToken(user, roles);
        var raw = tokens.GenerateRefreshToken();
        var now = clock.UtcNow;
        var rt = new RefreshToken { UserId = user.Id, TokenHash = tokens.Hash(raw), FamilyId = family, CreatedAt = now, ExpiresAt = now.AddDays(opts.Value.RefreshTokenDays), CreatedByIp = ip, UserAgent = EnquiryService.Truncate(ua, 300) };
        db.RefreshTokens.Add(rt);
        if (replacing is not null) { replacing.RevokedAt = now; replacing.RevokedReason = "rotated"; replacing.ReplacedByTokenHash = rt.TokenHash; }
        await db.SaveChangesAsync(ct);
        return new AuthResult(new LoginResponse(access, accessExp, new CurrentUserDto(user.Id, user.Email!, user.FullName, roles)), raw, rt.ExpiresAt);
    }

    /// <summary>Rotation with reuse detection: presenting an already-rotated token revokes the entire token family.</summary>
    public async Task<AuthResult> RefreshAsync(string? rawToken, string? ip, string? ua, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(rawToken)) throw new UnauthorizedAppException("Session expired.");
        var hash = tokens.Hash(rawToken); var now = clock.UtcNow;
        var rt = await db.RefreshTokens.Include(t => t.User).FirstOrDefaultAsync(t => t.TokenHash == hash, ct) ?? throw new UnauthorizedAppException("Session expired.");
        if (rt.RevokedAt is not null)
        {
            var graceOk = rt.RevokedReason == "rotated" && now - rt.RevokedAt.Value < TimeSpan.FromSeconds(10);   // tolerate parallel refresh calls
            if (!graceOk)
            {
                var family = await db.RefreshTokens.Where(t => t.FamilyId == rt.FamilyId && t.RevokedAt == null).ToListAsync(ct);
                foreach (var t in family) { t.RevokedAt = now; t.RevokedReason = "reuse-detected"; }
                Audit("RefreshReuseDetected", rt.UserId, rt.User?.Email, ip); await db.SaveChangesAsync(ct);
            }
            throw new UnauthorizedAppException("Session expired.");
        }
        if (rt.ExpiresAt <= now || rt.User is null || !rt.User.IsActive) throw new UnauthorizedAppException("Session expired.");
        return await IssueAsync(rt.User, rt.FamilyId, ip, ua, ct, rt);
    }

    public async Task LogoutAsync(string? rawToken, string? ip, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(rawToken)) return;
        var hash = tokens.Hash(rawToken);
        var rt = await db.RefreshTokens.Include(t => t.User).FirstOrDefaultAsync(t => t.TokenHash == hash, ct);
        if (rt is null) return;
        var family = await db.RefreshTokens.Where(t => t.FamilyId == rt.FamilyId && t.RevokedAt == null).ToListAsync(ct);
        foreach (var t in family) { t.RevokedAt = clock.UtcNow; t.RevokedReason = "logout"; }
        Audit("Logout", rt.UserId, rt.User?.Email, ip); await db.SaveChangesAsync(ct);
    }

    public async Task RevokeAllAsync(Guid userId, string reason, CancellationToken ct = default)
    {
        var active = await db.RefreshTokens.Where(t => t.UserId == userId && t.RevokedAt == null).ToListAsync(ct);
        foreach (var t in active) { t.RevokedAt = clock.UtcNow; t.RevokedReason = reason; }
        await db.SaveChangesAsync(ct);
    }

    public async Task<CurrentUserDto> MeAsync(Guid userId)
    {
        var u = await users.FindByIdAsync(userId.ToString());
        if (u is null || !u.IsActive) throw new UnauthorizedAppException();
        return new CurrentUserDto(u.Id, u.Email!, u.FullName, (await users.GetRolesAsync(u)).ToList());
    }

    /// <summary>Always completes silently so attackers cannot discover which emails have accounts.</summary>
    public async Task ForgotPasswordAsync(string email, string? ip, CancellationToken ct = default)
    {
        var user = await users.FindByEmailAsync(email.Trim());
        if (user is null || !user.IsActive) return;
        await SendResetEmailAsync(user, "Reset your EduGate admin password", "We received a request to reset your password. This link expires shortly and can be used once.", ct);
        Audit("PasswordResetRequested", user.Id, user.Email, ip); await db.SaveChangesAsync(ct);
    }

    public async Task SendResetEmailAsync(ApplicationUser user, string subject, string intro, CancellationToken ct)
    {
        var token = await users.GeneratePasswordResetTokenAsync(user);
        var url = $"{app.Value.AdminSiteUrl.TrimEnd('/')}/reset-password?email={Uri.EscapeDataString(user.Email!)}&token={Uri.EscapeDataString(token)}";
        mail.Enqueue("password-reset", user.Email!, user.FullName, subject,
            EmailQueue.Layout(subject, $"<p>Hello {EmailQueue.E(user.FullName)},</p><p>{EmailQueue.E(intro)}</p><p><a href=\"{EmailQueue.E(url)}\" style=\"background:#10285f;color:#fff;padding:10px 16px;text-decoration:none;border-radius:6px\">Set a new password</a></p><p style=\"font-size:12px;color:#6b7690\">If you did not expect this email you can ignore it.</p>"));
        await db.SaveChangesAsync(ct);
    }

    public async Task ResetPasswordAsync(ResetPasswordRequest r, string? ip, CancellationToken ct = default)
    {
        var user = await users.FindByEmailAsync(r.Email.Trim());
        if (user is null || !user.IsActive) throw new AppException("invalid_token", "This reset link is invalid or has expired.");
        var result = await users.ResetPasswordAsync(user, r.Token, r.NewPassword);
        if (!result.Succeeded)
        {
            var codes = result.Errors.Select(e => e.Code).ToList();
            if (codes.Contains("InvalidToken")) throw new AppException("invalid_token", "This reset link is invalid or has expired.");
            throw new AppException("validation_failed", "Password does not meet requirements.") { Details = new() { ["newPassword"] = result.Errors.Select(e => e.Description).ToArray() } };
        }
        await users.ResetAccessFailedCountAsync(user); await users.SetLockoutEndDateAsync(user, null);
        await RevokeAllAsync(user.Id, "password-reset", ct);
        Audit("PasswordReset", user.Id, user.Email, ip); await db.SaveChangesAsync(ct);
    }
}

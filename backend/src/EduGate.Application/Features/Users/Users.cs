using EduGate.Application.Abstractions;
using EduGate.Application.Common;
using EduGate.Application.Features.Auth;
using EduGate.Domain.Common;
using EduGate.Domain.Entities;
using FluentValidation;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace EduGate.Application.Features.Users;

public sealed record AdminUserDto(Guid Id, string Email, string FullName, string? Role, bool IsActive, DateTime CreatedAt, DateTime? LastLoginAt, bool IsLockedOut);
public sealed record CreateUserRequest(string Email, string FullName, string Role, string? Password);
public sealed record UpdateUserRequest(string FullName, string Role, bool IsActive);

public sealed class CreateUserValidator : AbstractValidator<CreateUserRequest>
{
    public CreateUserValidator()
    {
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(200);
        RuleFor(x => x.FullName).NotEmpty().MaximumLength(120);
        RuleFor(x => x.Role).Must(r => Roles.All.Contains(r)).WithMessage("Unknown role.");
        RuleFor(x => x.Password).MaximumLength(200);
    }
}
public sealed class UpdateUserValidator : AbstractValidator<UpdateUserRequest>
{
    public UpdateUserValidator() { RuleFor(x => x.FullName).NotEmpty().MaximumLength(120); RuleFor(x => x.Role).Must(r => Roles.All.Contains(r)).WithMessage("Unknown role."); }
}

public sealed class UserAdminService(UserManager<ApplicationUser> users, AuthService auth, ICurrentUser me, IClock clock, IAppDbContext db)
{
    private async Task<AdminUserDto> Map(ApplicationUser u)
        => new(u.Id, u.Email!, u.FullName, (await users.GetRolesAsync(u)).FirstOrDefault(), u.IsActive, u.CreatedAt, u.LastLoginAt, await users.IsLockedOutAsync(u));

    public async Task<PagedResult<AdminUserDto>> ListAsync(PagedQuery pq, CancellationToken ct = default)
    {
        var q = users.Users.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(pq.Search)) q = q.Where(u => u.Email!.Contains(pq.Search) || u.FullName.Contains(pq.Search));
        var page = await q.OrderBy(u => u.FullName).ToPagedAsync(pq.Page, pq.PageSize, ct);
        var items = new List<AdminUserDto>(); foreach (var u in page.Items) items.Add(await Map(u));
        return new PagedResult<AdminUserDto> { Items = items, Page = page.Page, PageSize = page.PageSize, TotalCount = page.TotalCount };
    }

    public async Task<AdminUserDto> GetAsync(Guid id) => await Map(await users.FindByIdAsync(id.ToString()) ?? throw new NotFoundException("User"));

    public async Task<AdminUserDto> CreateAsync(CreateUserRequest r, CancellationToken ct = default)
    {
        if (await users.FindByEmailAsync(r.Email.Trim()) is not null) throw new ConflictException("A user with this email already exists.");
        var u = new ApplicationUser { UserName = r.Email.Trim(), Email = r.Email.Trim(), FullName = r.FullName.Trim(), IsActive = true, EmailConfirmed = true, CreatedAt = clock.UtcNow, CreatedBy = me.Email };
        var invite = string.IsNullOrEmpty(r.Password);
        var password = invite ? Convert.ToBase64String(System.Security.Cryptography.RandomNumberGenerator.GetBytes(24)) + "aA1!" : r.Password!;
        var res = await users.CreateAsync(u, password);
        if (!res.Succeeded) throw new AppException("validation_failed", "Could not create user.") { Details = new() { ["password"] = res.Errors.Select(e => e.Description).ToArray() } };
        await users.AddToRoleAsync(u, r.Role);
        if (invite) await auth.SendResetEmailAsync(u, "Your EduGate admin account", "An administrator created an EduGate dashboard account for you. Use the button below to choose your password.", ct);
        return await Map(u);
    }

    private async Task GuardLastSuperAdmin(ApplicationUser target, bool willRemainSuperAdmin, bool willRemainActive)
    {
        if (!await users.IsInRoleAsync(target, Roles.SuperAdmin) || (willRemainSuperAdmin && willRemainActive)) return;
        var others = (await users.GetUsersInRoleAsync(Roles.SuperAdmin)).Count(x => x.Id != target.Id && x.IsActive);
        if (others == 0) throw new ConflictException("At least one active SuperAdmin must remain.");
    }

    public async Task<AdminUserDto> UpdateAsync(Guid id, UpdateUserRequest r, CancellationToken ct = default)
    {
        var u = await users.FindByIdAsync(id.ToString()) ?? throw new NotFoundException("User");
        if (me.UserId == id && (!r.IsActive || r.Role != Roles.SuperAdmin && await users.IsInRoleAsync(u, Roles.SuperAdmin))) throw new ConflictException("You cannot deactivate or demote your own account.");
        await GuardLastSuperAdmin(u, r.Role == Roles.SuperAdmin, r.IsActive);
        u.FullName = r.FullName.Trim(); u.IsActive = r.IsActive;
        await users.UpdateAsync(u);
        var current = await users.GetRolesAsync(u);
        if (!current.Contains(r.Role) || current.Count != 1) { await users.RemoveFromRolesAsync(u, current); await users.AddToRoleAsync(u, r.Role); await users.UpdateSecurityStampAsync(u); }
        if (!r.IsActive) await auth.RevokeAllAsync(u.Id, "deactivated", ct);
        return await Map(u);
    }

    /// <summary>Sends a reset link and revokes every active session. The admin never sees or sets the user's password.</summary>
    public async Task ResetAccessAsync(Guid id, CancellationToken ct = default)
    {
        var u = await users.FindByIdAsync(id.ToString()) ?? throw new NotFoundException("User");
        await auth.RevokeAllAsync(id, "admin-reset", ct);
        await users.UpdateSecurityStampAsync(u);
        await auth.SendResetEmailAsync(u, "Reset your EduGate admin password", "An administrator requested a password reset for your account.", ct);
    }

    public async Task UnlockAsync(Guid id) { var u = await users.FindByIdAsync(id.ToString()) ?? throw new NotFoundException("User"); await users.SetLockoutEndDateAsync(u, null); await users.ResetAccessFailedCountAsync(u); }
}

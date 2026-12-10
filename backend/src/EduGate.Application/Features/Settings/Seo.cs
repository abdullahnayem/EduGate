using EduGate.Application.Abstractions;
using EduGate.Application.Common;
using EduGate.Domain.Entities;
using EduGate.Domain.Enums;
using FluentValidation;
using Microsoft.EntityFrameworkCore;

namespace EduGate.Application.Features.Settings;

public sealed record SitemapEntryDto(string Path, DateTime LastModified, string ChangeFrequency, double Priority);
public sealed record RedirectDto(int Id, string FromPath, string ToPath, int StatusCode, bool IsActive);
public sealed record RedirectRequest(string FromPath, string ToPath, int StatusCode, bool IsActive);
public sealed record ResolvedRedirectDto(string To, int StatusCode);

public sealed class RedirectRequestValidator : AbstractValidator<RedirectRequest>
{
    public RedirectRequestValidator()
    {
        RuleFor(x => x.FromPath).NotEmpty().MaximumLength(400).Must(p => p.StartsWith('/')).WithMessage("Must start with '/'.");
        RuleFor(x => x.ToPath).NotEmpty().MaximumLength(500).Must(p => p.StartsWith('/') || p.StartsWith("https://")).WithMessage("Must be a site path or an https URL.");
        RuleFor(x => x.StatusCode).Must(c => c is 301 or 302 or 307 or 308);
        RuleFor(x => x).Must(x => !string.Equals(x.FromPath, x.ToPath, StringComparison.OrdinalIgnoreCase)).WithMessage("From and To must differ.");
    }
}

public sealed class SeoSiteService(IAppDbContext db, IClock clock)
{
    public async Task<List<SitemapEntryDto>> SitemapAsync(CancellationToken ct = default)
    {
        var now = clock.UtcNow; var list = new List<SitemapEntryDto>();
        list.AddRange((await db.Destinations.AsNoTracking().Where(d => d.Status == PublishStatus.Published).Select(d => new { d.Slug, d.UpdatedAt }).ToListAsync(ct)).Select(d => new SitemapEntryDto("/" + d.Slug, d.UpdatedAt, "weekly", 0.9)));
        list.AddRange((await db.Universities.AsNoTracking().Where(u => u.Status == PublishStatus.Published).Select(u => new { u.Slug, u.UpdatedAt }).ToListAsync(ct)).Select(u => new SitemapEntryDto("/universities/" + u.Slug, u.UpdatedAt, "monthly", 0.6)));
        list.AddRange((await db.BlogPosts.AsNoTracking().Where(b => b.Status == PublishStatus.Published && b.PublishedAt <= now).Select(b => new { b.Slug, b.UpdatedAt }).ToListAsync(ct)).Select(b => new SitemapEntryDto("/blogs/" + b.Slug, b.UpdatedAt, "monthly", 0.7)));
        list.AddRange((await db.Services.AsNoTracking().Where(s => s.Status == PublishStatus.Published).Select(s => new { s.Slug, s.UpdatedAt }).ToListAsync(ct)).Select(s => new SitemapEntryDto("/services/" + s.Slug, s.UpdatedAt, "monthly", 0.6)));
        list.AddRange((await db.Pages.AsNoTracking().Where(p => p.Status == PublishStatus.Published && p.Slug != "home" && p.Slug != "about").Select(p => new { p.Slug, p.UpdatedAt }).ToListAsync(ct)).Select(p => new SitemapEntryDto("/" + p.Slug, p.UpdatedAt, "yearly", 0.3)));
        return list;
    }

    public async Task<ResolvedRedirectDto?> ResolveAsync(string path, CancellationToken ct = default)
    {
        var p = path.Length > 1 ? path.TrimEnd('/') : path;
        var r = await db.Redirects.AsNoTracking().Where(x => x.IsActive && (x.FromPath == p || x.FromPath == p + "/")).FirstOrDefaultAsync(ct);
        return r is null ? null : new ResolvedRedirectDto(r.ToPath, r.StatusCode);
    }

    public async Task<List<RedirectDto>> ListRedirectsAsync(CancellationToken ct = default)
        => await db.Redirects.AsNoTracking().OrderBy(r => r.FromPath).Select(r => new RedirectDto(r.Id, r.FromPath, r.ToPath, r.StatusCode, r.IsActive)).ToListAsync(ct);

    public async Task<RedirectDto> SaveRedirectAsync(int? id, RedirectRequest r, CancellationToken ct = default)
    {
        var from = r.FromPath.Length > 1 ? r.FromPath.TrimEnd('/') : r.FromPath;
        if (await db.Redirects.AnyAsync(x => x.FromPath == from && x.Id != id, ct)) throw new ConflictException("A redirect from this path already exists.");
        Redirect e;
        if (id is int rid) e = await db.Redirects.FirstOrDefaultAsync(x => x.Id == rid, ct) ?? throw new NotFoundException("Redirect"); else { e = new Redirect(); db.Redirects.Add(e); }
        e.FromPath = from; e.ToPath = r.ToPath.Trim(); e.StatusCode = r.StatusCode; e.IsActive = r.IsActive;
        await db.SaveChangesAsync(ct); return new RedirectDto(e.Id, e.FromPath, e.ToPath, e.StatusCode, e.IsActive);
    }

    public async Task DeleteRedirectAsync(int id, CancellationToken ct = default)
    {
        var e = await db.Redirects.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Redirect");
        db.Redirects.Remove(e); await db.SaveChangesAsync(ct);
    }
}

using EduGate.Application.Abstractions;
using EduGate.Application.Common;
using EduGate.Domain.Entities;
using FluentValidation;
using Microsoft.EntityFrameworkCore;

namespace EduGate.Application.Features.Shared;

public sealed record MediaRefDto(int Id, string Url, string? Alt, int? Width, int? Height);
public sealed record SeoDto(string? Title, string? Description, string? CanonicalUrl, MediaRefDto? OgImage, bool NoIndex);
public sealed record SeoInput(string? Title, string? Description, string? CanonicalUrl, int? OgImageId, bool NoIndex);
public sealed record IdName(int Id, string Name);
public sealed record ReorderRequest(List<int> Ids);

public static class MediaMap
{
    public static string UrlOf(MediaFile m) => "/media/" + m.StoragePath;
    public static MediaRefDto? Ref(MediaFile? m) => m is null ? null : new(m.Id, UrlOf(m), m.AltText, m.Width, m.Height);
}

public static class SeoEntity
{
    public const string Page = "Page", Destination = "Destination", University = "University", Blog = "BlogPost", Service = "Service";
}

public sealed class SeoInputValidator : AbstractValidator<SeoInput>
{
    public SeoInputValidator()
    {
        RuleFor(x => x.Title).MaximumLength(120);
        RuleFor(x => x.Description).MaximumLength(320);
        RuleFor(x => x.CanonicalUrl).MaximumLength(500)
            .Must(u => string.IsNullOrWhiteSpace(u) || Uri.TryCreate(u, UriKind.Absolute, out var r) && (r.Scheme is "http" or "https"))
            .WithMessage("Canonical URL must be an absolute http(s) URL.");
    }
}

public sealed class SeoService(IAppDbContext db)
{
    public async Task<SeoDto?> GetAsync(string type, int id, CancellationToken ct = default)
    {
        var s = await db.SeoMetadata.AsNoTracking().Include(x => x.OgImage).FirstOrDefaultAsync(x => x.EntityType == type && x.EntityId == id, ct);
        return s is null ? null : new SeoDto(s.Title, s.Description, s.CanonicalUrl, MediaMap.Ref(s.OgImage), s.NoIndex);
    }

    public async Task SaveAsync(string type, int id, SeoInput? input, CancellationToken ct = default)
    {
        if (input is null) return;
        var existing = await db.SeoMetadata.FirstOrDefaultAsync(x => x.EntityType == type && x.EntityId == id, ct);
        var empty = string.IsNullOrWhiteSpace(input.Title) && string.IsNullOrWhiteSpace(input.Description)
                    && string.IsNullOrWhiteSpace(input.CanonicalUrl) && input.OgImageId is null && !input.NoIndex;
        if (empty) { if (existing is not null) db.SeoMetadata.Remove(existing); await db.SaveChangesAsync(ct); return; }
        if (input.OgImageId is int mid && !await db.MediaFiles.AnyAsync(m => m.Id == mid, ct))
            throw new AppException("validation_failed", "Selected Open Graph image does not exist.");
        if (existing is null) { existing = new SeoMetadata { EntityType = type, EntityId = id }; db.SeoMetadata.Add(existing); }
        existing.Title = input.Title?.Trim(); existing.Description = input.Description?.Trim();
        existing.CanonicalUrl = string.IsNullOrWhiteSpace(input.CanonicalUrl) ? null : input.CanonicalUrl.Trim();
        existing.OgImageId = input.OgImageId; existing.NoIndex = input.NoIndex;
        await db.SaveChangesAsync(ct);
    }

    public async Task DeleteAsync(string type, int id, CancellationToken ct = default)
    {
        var existing = await db.SeoMetadata.Where(x => x.EntityType == type && x.EntityId == id).ToListAsync(ct);
        db.SeoMetadata.RemoveRange(existing);
    }
}

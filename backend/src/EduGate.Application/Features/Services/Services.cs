using EduGate.Application.Abstractions;
using EduGate.Application.Common;
using EduGate.Application.Features.Shared;
using EduGate.Domain.Entities;
using EduGate.Domain.Enums;
using FluentValidation;
using Microsoft.EntityFrameworkCore;

namespace EduGate.Application.Features.Services;

public sealed record ServiceDto(int Id, string Slug, string Title, string? Summary, string? DescriptionHtml, string? Icon, List<string> Offerings, MediaRefDto? Image, int SortOrder, PublishStatus Status, SeoDto? Seo = null);
public sealed record ServiceRequest(string Title, string? Slug, string? Summary, string? DescriptionHtml, string? Icon, List<string> Offerings, int? ImageMediaId, int SortOrder, PublishStatus Status, SeoInput? Seo);

public sealed class ServiceRequestValidator : AbstractValidator<ServiceRequest>
{
    public ServiceRequestValidator()
    {
        RuleFor(x => x.Title).NotEmpty().MaximumLength(150);
        RuleFor(x => x.Slug).MaximumLength(150).Matches("^[a-z0-9-]*$").When(x => !string.IsNullOrEmpty(x.Slug));
        RuleFor(x => x.Summary).MaximumLength(600);
        RuleFor(x => x.DescriptionHtml).MaximumLength(100_000);
        RuleFor(x => x.Icon).MaximumLength(40);
        RuleFor(x => x.Offerings).NotNull().Must(o => o.Count <= 20);
        RuleForEach(x => x.Offerings).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Status).IsInEnum();
        RuleFor(x => x.Seo!).SetValidator(new SeoInputValidator()).When(x => x.Seo is not null);
    }
}

public sealed class CatalogService(IAppDbContext db, SeoService seo)
{
    private static ServiceDto Map(Service s, SeoDto? seoDto = null) => new(s.Id, s.Slug, s.Title, s.Summary, s.DescriptionHtml, s.Icon, s.Offerings, MediaMap.Ref(s.ImageMedia), s.SortOrder, s.Status, seoDto);

    public async Task<List<ServiceDto>> ListPublicAsync(CancellationToken ct = default)
        => (await db.Services.AsNoTracking().Include(s => s.ImageMedia).Where(s => s.Status == PublishStatus.Published).OrderBy(s => s.SortOrder).ToListAsync(ct)).Select(s => Map(s)).ToList();

    public async Task<ServiceDto> GetPublicAsync(string slug, CancellationToken ct = default)
    {
        var s = await db.Services.AsNoTracking().Include(x => x.ImageMedia).FirstOrDefaultAsync(x => x.Slug == slug && x.Status == PublishStatus.Published, ct) ?? throw new NotFoundException("Service");
        return Map(s, await seo.GetAsync(SeoEntity.Service, s.Id, ct));
    }

    public async Task<List<ServiceDto>> ListAdminAsync(CancellationToken ct = default)
        => (await db.Services.AsNoTracking().Include(s => s.ImageMedia).OrderBy(s => s.SortOrder).ToListAsync(ct)).Select(s => Map(s)).ToList();

    public async Task<ServiceDto> GetAdminAsync(int id, CancellationToken ct = default)
    {
        var s = await db.Services.AsNoTracking().Include(x => x.ImageMedia).FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Service");
        return Map(s, await seo.GetAsync(SeoEntity.Service, id, ct));
    }

    private async Task<string> UniqueSlugAsync(string desired, int? exceptId, CancellationToken ct)
    {
        var slug = desired; var n = 2;
        while (await db.Services.AnyAsync(s => s.Slug == slug && s.Id != exceptId, ct)) slug = $"{desired}-{n++}";
        return slug;
    }

    private async Task Apply(Service s, ServiceRequest r, CancellationToken ct)
    {
        if (r.ImageMediaId is int mid && !await db.MediaFiles.AnyAsync(m => m.Id == mid, ct)) throw new AppException("validation_failed", "Image does not exist.");
        s.Title = r.Title.Trim(); s.Summary = r.Summary?.Trim(); s.DescriptionHtml = Html.Sanitize(r.DescriptionHtml); s.Icon = r.Icon?.Trim();
        s.Offerings = r.Offerings.Select(o => o.Trim()).Where(o => o.Length > 0).ToList(); s.ImageMediaId = r.ImageMediaId; s.SortOrder = r.SortOrder; s.Status = r.Status;
        s.Slug = await UniqueSlugAsync(string.IsNullOrWhiteSpace(r.Slug) ? Slugger.From(r.Title) : r.Slug!, s.Id == 0 ? null : s.Id, ct);
    }

    public async Task<ServiceDto> CreateAsync(ServiceRequest r, CancellationToken ct = default)
    {
        var s = new Service(); await Apply(s, r, ct); db.Services.Add(s); await db.SaveChangesAsync(ct);
        await seo.SaveAsync(SeoEntity.Service, s.Id, r.Seo, ct); return await GetAdminAsync(s.Id, ct);
    }

    public async Task<ServiceDto> UpdateAsync(int id, ServiceRequest r, CancellationToken ct = default)
    {
        var s = await db.Services.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Service");
        await Apply(s, r, ct); await db.SaveChangesAsync(ct); await seo.SaveAsync(SeoEntity.Service, id, r.Seo, ct); return await GetAdminAsync(id, ct);
    }

    public async Task DeleteAsync(int id, CancellationToken ct = default)
    {
        var s = await db.Services.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Service");
        await seo.DeleteAsync(SeoEntity.Service, id, ct); db.Services.Remove(s); await db.SaveChangesAsync(ct);
    }
}

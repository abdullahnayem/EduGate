using System.Text.Json;
using EduGate.Application.Abstractions;
using EduGate.Application.Common;
using EduGate.Application.Features.Shared;
using EduGate.Domain.Entities;
using EduGate.Domain.Enums;
using FluentValidation;
using Microsoft.EntityFrameworkCore;

namespace EduGate.Application.Features.Pages;

public sealed record PageSectionDto(int Id, string Key, string? Title, string? Subtitle, string? BodyHtml, string? DataJson, MediaRefDto? Media, int SortOrder, bool IsVisible);
public sealed record PageDto(int Id, string Slug, string Title, string? Summary, string? HtmlContent, PublishStatus Status, List<PageSectionDto> Sections, SeoDto? Seo, DateTime UpdatedAt);
public sealed record PageListItemDto(int Id, string Slug, string Title, PublishStatus Status, DateTime UpdatedAt);
public sealed record PageSectionInput(int? Id, string Key, string? Title, string? Subtitle, string? BodyHtml, string? DataJson, int? MediaFileId, int SortOrder, bool IsVisible);
public sealed record PageUpdateRequest(string Title, string? Summary, string? HtmlContent, PublishStatus Status, List<PageSectionInput> Sections, SeoInput? Seo);

public sealed class PageUpdateValidator : AbstractValidator<PageUpdateRequest>
{
    public PageUpdateValidator()
    {
        RuleFor(x => x.Title).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Summary).MaximumLength(1000);
        RuleFor(x => x.HtmlContent).MaximumLength(200_000);
        RuleFor(x => x.Status).IsInEnum();
        RuleFor(x => x.Sections).NotNull().Must(s => s.Count <= 60);
        RuleForEach(x => x.Sections).ChildRules(s =>
        {
            s.RuleFor(i => i.Key).NotEmpty().MaximumLength(80).Matches("^[a-z0-9-]+$");
            s.RuleFor(i => i.Title).MaximumLength(200);
            s.RuleFor(i => i.Subtitle).MaximumLength(500);
            s.RuleFor(i => i.BodyHtml).MaximumLength(100_000);
            s.RuleFor(i => i.DataJson).MaximumLength(50_000).Must(BeJson).WithMessage("DataJson must be valid JSON.");
        });
        RuleFor(x => x.Seo!).SetValidator(new SeoInputValidator()).When(x => x.Seo is not null);
    }
    private static bool BeJson(string? j) { if (string.IsNullOrWhiteSpace(j)) return true; try { JsonDocument.Parse(j); return true; } catch { return false; } }
}

public sealed class PageService(IAppDbContext db, SeoService seo)
{
    private static PageSectionDto Map(PageSection s) => new(s.Id, s.Key, s.Title, s.Subtitle, s.BodyHtml, s.DataJson, MediaMap.Ref(s.MediaFile), s.SortOrder, s.IsVisible);

    public async Task<PageDto> GetPublicAsync(string slug, CancellationToken ct = default)
    {
        var p = await db.Pages.AsNoTracking().Include(x => x.Sections.Where(s => s.IsVisible).OrderBy(s => s.SortOrder)).ThenInclude(s => s.MediaFile)
            .FirstOrDefaultAsync(x => x.Slug == slug && x.Status == PublishStatus.Published, ct) ?? throw new NotFoundException("Page");
        return new PageDto(p.Id, p.Slug, p.Title, p.Summary, p.HtmlContent, p.Status, p.Sections.Select(Map).ToList(), await seo.GetAsync(SeoEntity.Page, p.Id, ct), p.UpdatedAt);
    }

    public async Task<List<PageListItemDto>> ListAsync(CancellationToken ct = default)
        => await db.Pages.AsNoTracking().OrderBy(p => p.Slug).Select(p => new PageListItemDto(p.Id, p.Slug, p.Title, p.Status, p.UpdatedAt)).ToListAsync(ct);

    public async Task<PageDto> GetAdminAsync(int id, CancellationToken ct = default)
    {
        var p = await db.Pages.AsNoTracking().Include(x => x.Sections.OrderBy(s => s.SortOrder)).ThenInclude(s => s.MediaFile).FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new NotFoundException("Page");
        return new PageDto(p.Id, p.Slug, p.Title, p.Summary, p.HtmlContent, p.Status, p.Sections.Select(Map).ToList(), await seo.GetAsync(SeoEntity.Page, p.Id, ct), p.UpdatedAt);
    }

    public async Task<PageDto> UpdateAsync(int id, PageUpdateRequest r, CancellationToken ct = default)
    {
        var p = await db.Pages.Include(x => x.Sections).FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Page");
        p.Title = r.Title.Trim(); p.Summary = r.Summary?.Trim(); p.HtmlContent = Html.Sanitize(r.HtmlContent); p.Status = r.Status;
        var keep = new HashSet<int>();
        foreach (var i in r.Sections)
        {
            var s = i.Id is int sid ? p.Sections.FirstOrDefault(x => x.Id == sid) : null;
            if (s is null) { s = new PageSection { Key = i.Key }; p.Sections.Add(s); }
            s.Key = i.Key; s.Title = i.Title?.Trim(); s.Subtitle = i.Subtitle?.Trim(); s.BodyHtml = Html.Sanitize(i.BodyHtml);
            s.DataJson = string.IsNullOrWhiteSpace(i.DataJson) ? null : i.DataJson; s.MediaFileId = i.MediaFileId; s.SortOrder = i.SortOrder; s.IsVisible = i.IsVisible;
            if (s.Id != 0) keep.Add(s.Id);
        }
        foreach (var s in p.Sections.Where(s => s.Id != 0 && !keep.Contains(s.Id)).ToList()) db.PageSections.Remove(s);
        await db.SaveChangesAsync(ct);
        await seo.SaveAsync(SeoEntity.Page, p.Id, r.Seo, ct);
        return await GetAdminAsync(p.Id, ct);
    }
}

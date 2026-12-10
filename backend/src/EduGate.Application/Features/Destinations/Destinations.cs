using EduGate.Application.Abstractions;
using EduGate.Application.Common;
using EduGate.Application.Features.Shared;
using EduGate.Domain.Entities;
using EduGate.Domain.Enums;
using FluentValidation;
using Microsoft.EntityFrameworkCore;

namespace EduGate.Application.Features.Destinations;

public sealed record DestinationSectionDto(int Id, string Key, string Title, string? ContentHtml, int SortOrder, bool IsVisible, string? OfficialSourceUrl, DateOnly? LastVerifiedOn);
public sealed record DestinationFaqDto(int Id, string Question, string AnswerHtml, int SortOrder);
public sealed record DestinationSummaryDto(int Id, string Slug, DestinationCountry Country, string Name, string? Tagline, string? Summary, string? ThemeColor, MediaRefDto? Hero, int UniversityCount, PublishStatus Status);
public sealed record DestinationDetailDto(int Id, string Slug, DestinationCountry Country, string Name, string? Tagline, string? Summary, string? ThemeColor, MediaRefDto? Hero, int UniversityCount, PublishStatus Status,
    List<DestinationSectionDto> Sections, List<DestinationFaqDto> Faqs, SeoDto? Seo, DateTime UpdatedAt);
public sealed record DestinationSectionInput(int? Id, string Key, string Title, string? ContentHtml, int SortOrder, bool IsVisible, string? OfficialSourceUrl, DateOnly? LastVerifiedOn);
/// <summary>No create/delete: the three destinations are fixed by business rule.</summary>
public sealed record DestinationUpdateRequest(string Name, string? Tagline, string? Summary, string? ThemeColor, int? HeroMediaId, PublishStatus Status, List<DestinationSectionInput> Sections, SeoInput? Seo);

public sealed class DestinationUpdateValidator : AbstractValidator<DestinationUpdateRequest>
{
    public DestinationUpdateValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(150);
        RuleFor(x => x.Tagline).MaximumLength(200);
        RuleFor(x => x.Summary).MaximumLength(1000);
        RuleFor(x => x.ThemeColor).Matches("^#[0-9a-fA-F]{6}$").When(x => !string.IsNullOrEmpty(x.ThemeColor));
        RuleFor(x => x.Status).IsInEnum();
        RuleFor(x => x.Sections).NotNull().Must(s => s.Count <= 40);
        RuleForEach(x => x.Sections).ChildRules(s =>
        {
            s.RuleFor(i => i.Key).NotEmpty().MaximumLength(80).Matches("^[a-z0-9-]+$");
            s.RuleFor(i => i.Title).NotEmpty().MaximumLength(200);
            s.RuleFor(i => i.ContentHtml).MaximumLength(100_000);
            s.RuleFor(i => i.OfficialSourceUrl).MaximumLength(500).Must(u => string.IsNullOrEmpty(u) || Uri.TryCreate(u, UriKind.Absolute, out var r) && r.Scheme is "https" or "http");
        });
        RuleFor(x => x.Seo!).SetValidator(new SeoInputValidator()).When(x => x.Seo is not null);
    }
}

public sealed class DestinationService(IAppDbContext db, SeoService seo)
{
    private IQueryable<DestinationSummaryDto> SummaryQuery(IQueryable<Destination> q) => q.OrderBy(d => d.SortOrder).Select(d => new DestinationSummaryDto(
        d.Id, d.Slug, d.Country, d.Name, d.Tagline, d.Summary, d.ThemeColor,
        d.HeroMedia == null ? null : new MediaRefDto(d.HeroMedia.Id, "/media/" + d.HeroMedia.StoragePath, d.HeroMedia.AltText, d.HeroMedia.Width, d.HeroMedia.Height),
        db.Universities.Count(u => u.Country == d.Country && u.Status == PublishStatus.Published), d.Status));

    public async Task<List<DestinationSummaryDto>> ListPublicAsync(CancellationToken ct = default)
        => await SummaryQuery(db.Destinations.AsNoTracking().Where(d => d.Status == PublishStatus.Published)).ToListAsync(ct);

    public async Task<List<DestinationSummaryDto>> ListAdminAsync(CancellationToken ct = default)
        => await SummaryQuery(db.Destinations.AsNoTracking()).ToListAsync(ct);

    private async Task<DestinationDetailDto> DetailAsync(Destination d, bool publicOnly, CancellationToken ct)
    {
        var count = await db.Universities.CountAsync(u => u.Country == d.Country && u.Status == PublishStatus.Published, ct);
        var sections = d.Sections.Where(s => !publicOnly || s.IsVisible).OrderBy(s => s.SortOrder)
            .Select(s => new DestinationSectionDto(s.Id, s.Key, s.Title, s.ContentHtml, s.SortOrder, s.IsVisible, s.OfficialSourceUrl, s.LastVerifiedOn)).ToList();
        var faqs = d.Faqs.Where(f => !publicOnly || f.Status == PublishStatus.Published).OrderBy(f => f.SortOrder)
            .Select(f => new DestinationFaqDto(f.Id, f.Question, f.AnswerHtml, f.SortOrder)).ToList();
        return new DestinationDetailDto(d.Id, d.Slug, d.Country, d.Name, d.Tagline, d.Summary, d.ThemeColor, MediaMap.Ref(d.HeroMedia), count, d.Status,
            sections, faqs, await seo.GetAsync(SeoEntity.Destination, d.Id, ct), d.UpdatedAt);
    }

    public async Task<DestinationDetailDto> GetPublicAsync(string slug, CancellationToken ct = default)
    {
        var d = await db.Destinations.AsNoTracking().Include(x => x.HeroMedia).Include(x => x.Sections).Include(x => x.Faqs)
            .FirstOrDefaultAsync(x => x.Slug == slug && x.Status == PublishStatus.Published, ct) ?? throw new NotFoundException("Destination");
        return await DetailAsync(d, true, ct);
    }

    public async Task<DestinationDetailDto> GetAdminAsync(int id, CancellationToken ct = default)
    {
        var d = await db.Destinations.AsNoTracking().Include(x => x.HeroMedia).Include(x => x.Sections).Include(x => x.Faqs)
            .FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Destination");
        return await DetailAsync(d, false, ct);
    }

    public async Task<DestinationDetailDto> UpdateAsync(int id, DestinationUpdateRequest r, CancellationToken ct = default)
    {
        var d = await db.Destinations.Include(x => x.Sections).FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Destination");
        if (r.HeroMediaId is int mid && !await db.MediaFiles.AnyAsync(m => m.Id == mid, ct)) throw new AppException("validation_failed", "Hero image does not exist.");
        d.Name = r.Name.Trim(); d.Tagline = r.Tagline?.Trim(); d.Summary = r.Summary?.Trim(); d.ThemeColor = r.ThemeColor; d.HeroMediaId = r.HeroMediaId; d.Status = r.Status;
        var keep = new HashSet<int>();
        foreach (var i in r.Sections)
        {
            var s = i.Id is int sid ? d.Sections.FirstOrDefault(x => x.Id == sid) : null;
            if (s is null) { s = new DestinationSection(); d.Sections.Add(s); }
            s.Key = i.Key; s.Title = i.Title.Trim(); s.ContentHtml = Html.Sanitize(i.ContentHtml); s.SortOrder = i.SortOrder; s.IsVisible = i.IsVisible;
            s.OfficialSourceUrl = string.IsNullOrWhiteSpace(i.OfficialSourceUrl) ? null : i.OfficialSourceUrl.Trim(); s.LastVerifiedOn = i.LastVerifiedOn;
            if (s.Id != 0) keep.Add(s.Id);
        }
        foreach (var s in d.Sections.Where(s => s.Id != 0 && !keep.Contains(s.Id)).ToList()) db.DestinationSections.Remove(s);
        await db.SaveChangesAsync(ct);
        await seo.SaveAsync(SeoEntity.Destination, d.Id, r.Seo, ct);
        return await GetAdminAsync(d.Id, ct);
    }
}

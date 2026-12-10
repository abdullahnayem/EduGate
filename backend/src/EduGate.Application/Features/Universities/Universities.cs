using EduGate.Application.Abstractions;
using EduGate.Application.Common;
using EduGate.Application.Features.Shared;
using EduGate.Domain.Entities;
using EduGate.Domain.Enums;
using FluentValidation;
using Microsoft.EntityFrameworkCore;

namespace EduGate.Application.Features.Universities;

public sealed record UniversityListItemDto(int Id, string Slug, string Name, DestinationCountry Country, InstitutionType Type, string? City, string? LocationText, string? WebsiteUrl,
    MediaRefDto? Logo, bool IsFeatured, int CourseCount, PublishStatus Status);
public sealed record CourseDto(int Id, int UniversityId, string? UniversityName, string Name, DegreeLevel Level, string Subject, string? Duration, decimal? TuitionFee, string? Currency,
    string? TuitionNote, string? EntryRequirements, string? EnglishRequirements, string? ApplicationInfo, string? Intakes, PublishStatus Status);
public sealed record ScholarshipDto(int Id, int UniversityId, string Name, string? DescriptionHtml, decimal? Amount, string? Currency, string? Eligibility, DateOnly? Deadline, string? InfoUrl, PublishStatus Status);
public sealed record UniversityMediaDto(int Id, MediaRefDto Media, string? Caption, int SortOrder);
public sealed record UniversityDetailDto(int Id, string Slug, string Name, DestinationCountry Country, InstitutionType Type, string? City, string? Region, string? LocationText, string? WebsiteUrl,
    string? DescriptionHtml, string? TuitionInfoHtml, string? AdmissionRequirementsHtml, string? ScholarshipSummaryHtml, MediaRefDto? Logo, MediaRefDto? Cover, bool IsFeatured, PublishStatus Status,
    int SortOrder, string? PartnershipSource, List<CourseDto> Courses, List<ScholarshipDto> Scholarships, List<UniversityMediaDto> Media, SeoDto? Seo, DateTime UpdatedAt, int? LogoMediaId, int? CoverMediaId);
public sealed record FilterOptionsDto(List<DestinationCountry> Countries, List<DegreeLevel> Levels, List<string> Subjects, List<InstitutionType> Types);

public class UniversityQuery : PagedQuery
{
    public DestinationCountry? Country { get; set; }
    public DegreeLevel? Level { get; set; }
    public string? Subject { get; set; }
    public bool? Featured { get; set; }
    public InstitutionType? Type { get; set; }
    public PublishStatus? Status { get; set; }   // admin only
}

public sealed record UniversityRequest(string Name, string? Slug, DestinationCountry Country, InstitutionType Type, string? City, string? Region, string? LocationText, string? WebsiteUrl,
    string? DescriptionHtml, string? TuitionInfoHtml, string? AdmissionRequirementsHtml, string? ScholarshipSummaryHtml, int? LogoMediaId, int? CoverMediaId, PublishStatus Status,
    bool IsFeatured, int SortOrder, string? PartnershipSource, SeoInput? Seo);
public sealed record CourseRequest(int UniversityId, string Name, DegreeLevel Level, string Subject, string? Duration, decimal? TuitionFee, string? Currency, string? TuitionNote,
    string? EntryRequirements, string? EnglishRequirements, string? ApplicationInfo, string? Intakes, PublishStatus Status);
public sealed record ScholarshipRequest(int UniversityId, string Name, string? DescriptionHtml, decimal? Amount, string? Currency, string? Eligibility, DateOnly? Deadline, string? InfoUrl, PublishStatus Status);
public sealed record UniversityMediaItem(int MediaFileId, string? Caption, int SortOrder);
public sealed record UniversityMediaRequest(List<UniversityMediaItem> Items);

public class CourseQuery : PagedQuery { public int? UniversityId { get; set; } public DegreeLevel? Level { get; set; } public string? Subject { get; set; } public PublishStatus? Status { get; set; } }

public sealed class UniversityRequestValidator : AbstractValidator<UniversityRequest>
{
    public UniversityRequestValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Slug).MaximumLength(200).Matches("^[a-z0-9-]*$").When(x => !string.IsNullOrEmpty(x.Slug));
        RuleFor(x => x.Country).IsInEnum().WithMessage("Country must be UK, Australia or Japan.");
        RuleFor(x => x.Type).IsInEnum();
        RuleFor(x => x.Status).IsInEnum();
        RuleFor(x => x.City).MaximumLength(100);
        RuleFor(x => x.Region).MaximumLength(100);
        RuleFor(x => x.LocationText).MaximumLength(1000);
        RuleFor(x => x.WebsiteUrl).MaximumLength(500).Must(u => string.IsNullOrWhiteSpace(u) || Uri.TryCreate(u, UriKind.Absolute, out var r) && r.Scheme is "http" or "https").WithMessage("Website must be an http(s) URL.");
        RuleFor(x => x.DescriptionHtml).MaximumLength(100_000);
        RuleFor(x => x.TuitionInfoHtml).MaximumLength(50_000);
        RuleFor(x => x.AdmissionRequirementsHtml).MaximumLength(50_000);
        RuleFor(x => x.ScholarshipSummaryHtml).MaximumLength(50_000);
        RuleFor(x => x.PartnershipSource).MaximumLength(200);
        RuleFor(x => x.Seo!).SetValidator(new SeoInputValidator()).When(x => x.Seo is not null);
    }
}

public sealed class CourseRequestValidator : AbstractValidator<CourseRequest>
{
    public static readonly string[] Currencies = ["GBP", "AUD", "JPY"];
    public CourseRequestValidator()
    {
        RuleFor(x => x.UniversityId).GreaterThan(0);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(250);
        RuleFor(x => x.Level).IsInEnum();
        RuleFor(x => x.Subject).NotEmpty().MaximumLength(120);
        RuleFor(x => x.Duration).MaximumLength(80);
        RuleFor(x => x.TuitionFee).GreaterThanOrEqualTo(0).LessThan(100_000_000m).When(x => x.TuitionFee.HasValue);
        RuleFor(x => x.Currency).Must(c => string.IsNullOrEmpty(c) || Currencies.Contains(c)).WithMessage("Currency must be GBP, AUD or JPY.");
        RuleFor(x => x.TuitionFee).Must((r, f) => !f.HasValue || !string.IsNullOrEmpty(r.Currency)).WithMessage("Currency is required when a tuition fee is set.");
        RuleFor(x => x.TuitionNote).MaximumLength(500);
        RuleFor(x => x.EntryRequirements).MaximumLength(4000);
        RuleFor(x => x.EnglishRequirements).MaximumLength(2000);
        RuleFor(x => x.ApplicationInfo).MaximumLength(4000);
        RuleFor(x => x.Intakes).MaximumLength(200);
        RuleFor(x => x.Status).IsInEnum();
    }
}

public sealed class ScholarshipRequestValidator : AbstractValidator<ScholarshipRequest>
{
    public ScholarshipRequestValidator()
    {
        RuleFor(x => x.UniversityId).GreaterThan(0);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(250);
        RuleFor(x => x.DescriptionHtml).MaximumLength(20_000);
        RuleFor(x => x.Amount).GreaterThanOrEqualTo(0).LessThan(100_000_000m).When(x => x.Amount.HasValue);
        RuleFor(x => x.Currency).Must(c => string.IsNullOrEmpty(c) || CourseRequestValidator.Currencies.Contains(c));
        RuleFor(x => x.Eligibility).MaximumLength(2000);
        RuleFor(x => x.InfoUrl).MaximumLength(500).Must(u => string.IsNullOrWhiteSpace(u) || Uri.TryCreate(u, UriKind.Absolute, out var r) && r.Scheme is "http" or "https");
        RuleFor(x => x.Status).IsInEnum();
    }
}

public sealed class UniversityMediaRequestValidator : AbstractValidator<UniversityMediaRequest>
{
    public UniversityMediaRequestValidator() { RuleFor(x => x.Items).NotNull().Must(i => i.Count <= 30); RuleForEach(x => x.Items).ChildRules(i => { i.RuleFor(x => x.MediaFileId).GreaterThan(0); i.RuleFor(x => x.Caption).MaximumLength(300); }); }
}

public sealed class UniversityService(IAppDbContext db, SeoService seo)
{
    private IQueryable<UniversityListItemDto> ListProjection(IQueryable<University> q, bool publicOnly) => q.Select(u => new UniversityListItemDto(
        u.Id, u.Slug, u.Name, u.Country, u.Type, u.City, u.LocationText, u.WebsiteUrl,
        u.LogoMedia == null ? null : new MediaRefDto(u.LogoMedia.Id, "/media/" + u.LogoMedia.StoragePath, u.LogoMedia.AltText, u.LogoMedia.Width, u.LogoMedia.Height),
        u.IsFeatured, u.Courses.Count(c => !publicOnly || c.Status == PublishStatus.Published), u.Status));

    private static IQueryable<University> Filter(IQueryable<University> q, UniversityQuery f)
    {
        if (!string.IsNullOrWhiteSpace(f.Search)) { var s = f.Search.Trim(); q = q.Where(u => u.Name.Contains(s) || (u.City != null && u.City.Contains(s)) || (u.LocationText != null && u.LocationText.Contains(s))); }
        if (f.Country.HasValue) q = q.Where(u => u.Country == f.Country);
        if (f.Type.HasValue) q = q.Where(u => u.Type == f.Type);
        if (f.Featured == true) q = q.Where(u => u.IsFeatured);
        if (f.Level.HasValue) q = q.Where(u => u.Courses.Any(c => c.Level == f.Level && c.Status == PublishStatus.Published));
        if (!string.IsNullOrWhiteSpace(f.Subject)) { var subj = f.Subject.Trim(); q = q.Where(u => u.Courses.Any(c => c.Subject == subj && c.Status == PublishStatus.Published)); }
        return q;
    }

    public async Task<PagedResult<UniversityListItemDto>> ListPublicAsync(UniversityQuery f, CancellationToken ct = default)
    {
        var q = Filter(db.Universities.AsNoTracking().Where(u => u.Status == PublishStatus.Published), f);
        return await ListProjection(q.OrderByDescending(u => u.IsFeatured).ThenBy(u => u.SortOrder).ThenBy(u => u.Name), true).ToPagedAsync(f.Page, f.PageSize, ct);
    }

    public async Task<List<UniversityListItemDto>> FeaturedAsync(DestinationCountry? country, int take, CancellationToken ct = default)
    {
        var q = db.Universities.AsNoTracking().Where(u => u.Status == PublishStatus.Published && u.IsFeatured);
        if (country.HasValue) q = q.Where(u => u.Country == country);
        return await ListProjection(q.OrderBy(u => u.SortOrder).ThenBy(u => u.Name).Take(Math.Clamp(take, 1, 50)), true).ToListAsync(ct);
    }

    public async Task<FilterOptionsDto> FilterOptionsAsync(DestinationCountry? country, CancellationToken ct = default)
    {
        var pub = db.Universities.AsNoTracking().Where(u => u.Status == PublishStatus.Published);
        if (country.HasValue) pub = pub.Where(u => u.Country == country);
        var countries = await pub.Select(u => u.Country).Distinct().OrderBy(c => c).ToListAsync(ct);
        var types = await pub.Select(u => u.Type).Distinct().ToListAsync(ct);
        var courses = db.UniversityCourses.AsNoTracking().Where(c => c.Status == PublishStatus.Published && c.University!.Status == PublishStatus.Published);
        if (country.HasValue) courses = courses.Where(c => c.University!.Country == country);
        var levels = await courses.Select(c => c.Level).Distinct().OrderBy(l => l).ToListAsync(ct);
        var subjects = await courses.Select(c => c.Subject).Distinct().OrderBy(s => s).Take(200).ToListAsync(ct);
        return new FilterOptionsDto(countries, levels, subjects, types);
    }

    public async Task<PagedResult<UniversityListItemDto>> ListAdminAsync(UniversityQuery f, CancellationToken ct = default)
    {
        var q = Filter(db.Universities.AsNoTracking(), f);
        if (f.Status.HasValue) q = q.Where(u => u.Status == f.Status);
        q = (f.Sort?.ToLowerInvariant(), f.Desc) switch
        {
            ("updated", true) => q.OrderByDescending(u => u.UpdatedAt),
            ("country", _) => f.Desc ? q.OrderByDescending(u => u.Country).ThenBy(u => u.Name) : q.OrderBy(u => u.Country).ThenBy(u => u.Name),
            (_, true) => q.OrderByDescending(u => u.Name),
            _ => q.OrderBy(u => u.Name),
        };
        return await ListProjection(q, false).ToPagedAsync(f.Page, f.PageSize, ct);
    }

    private async Task<UniversityDetailDto> BuildAsync(int id, bool publicOnly, string? slug, CancellationToken ct)
    {
        var q = db.Universities.AsNoTracking().Include(u => u.LogoMedia).Include(u => u.CoverMedia)
            .Include(u => u.Courses.Where(c => !publicOnly || c.Status == PublishStatus.Published).OrderBy(c => c.Level).ThenBy(c => c.Name))
            .Include(u => u.Scholarships.Where(s => !publicOnly || s.Status == PublishStatus.Published).OrderBy(s => s.Name))
            .Include(u => u.Media.OrderBy(m => m.SortOrder)).ThenInclude(m => m.MediaFile).AsSplitQuery();
        var u = slug is not null ? await q.FirstOrDefaultAsync(x => x.Slug == slug && (!publicOnly || x.Status == PublishStatus.Published), ct)
                                 : await q.FirstOrDefaultAsync(x => x.Id == id && (!publicOnly || x.Status == PublishStatus.Published), ct);
        if (u is null) throw new NotFoundException("University");
        return new UniversityDetailDto(u.Id, u.Slug, u.Name, u.Country, u.Type, u.City, u.Region, u.LocationText, u.WebsiteUrl, u.DescriptionHtml, u.TuitionInfoHtml, u.AdmissionRequirementsHtml,
            u.ScholarshipSummaryHtml, MediaMap.Ref(u.LogoMedia), MediaMap.Ref(u.CoverMedia), u.IsFeatured, u.Status, u.SortOrder, u.PartnershipSource,
            u.Courses.Select(c => CourseService.Map(c, null)).ToList(),
            u.Scholarships.Select(ScholarshipMap).ToList(),
            u.Media.Select(m => new UniversityMediaDto(m.Id, MediaMap.Ref(m.MediaFile)!, m.Caption, m.SortOrder)).ToList(),
            await seo.GetAsync(SeoEntity.University, u.Id, ct), u.UpdatedAt, u.LogoMediaId, u.CoverMediaId);
    }

    public static ScholarshipDto ScholarshipMap(UniversityScholarship s) => new(s.Id, s.UniversityId, s.Name, s.DescriptionHtml, s.Amount, s.Currency, s.Eligibility, s.Deadline, s.InfoUrl, s.Status);

    public Task<UniversityDetailDto> GetPublicAsync(int id, CancellationToken ct = default) => BuildAsync(id, true, null, ct);
    public Task<UniversityDetailDto> GetPublicBySlugAsync(string slug, CancellationToken ct = default) => BuildAsync(0, true, slug, ct);
    public Task<UniversityDetailDto> GetAdminAsync(int id, CancellationToken ct = default) => BuildAsync(id, false, null, ct);

    private async Task<string> UniqueSlugAsync(string desired, int? exceptId, CancellationToken ct)
    {
        var slug = desired; var n = 2;
        while (await db.Universities.AnyAsync(s => s.Slug == slug && s.Id != exceptId, ct)) slug = $"{desired}-{n++}";
        return slug;
    }

    private async Task Apply(University u, UniversityRequest r, CancellationToken ct)
    {
        if (!Enum.IsDefined(r.Country)) throw new AppException("validation_failed", "Country must be UK, Australia or Japan.");
        foreach (var mid in new[] { r.LogoMediaId, r.CoverMediaId }.Where(i => i.HasValue).Select(i => i!.Value))
            if (!await db.MediaFiles.AnyAsync(m => m.Id == mid, ct)) throw new AppException("validation_failed", "Selected image does not exist.");
        u.Name = r.Name.Trim(); u.Country = r.Country; u.Type = r.Type; u.City = r.City?.Trim(); u.Region = r.Region?.Trim(); u.LocationText = r.LocationText?.Trim();
        u.WebsiteUrl = string.IsNullOrWhiteSpace(r.WebsiteUrl) ? null : r.WebsiteUrl.Trim();
        u.DescriptionHtml = Html.Sanitize(r.DescriptionHtml); u.TuitionInfoHtml = Html.Sanitize(r.TuitionInfoHtml);
        u.AdmissionRequirementsHtml = Html.Sanitize(r.AdmissionRequirementsHtml); u.ScholarshipSummaryHtml = Html.Sanitize(r.ScholarshipSummaryHtml);
        u.LogoMediaId = r.LogoMediaId; u.CoverMediaId = r.CoverMediaId; u.Status = r.Status; u.IsFeatured = r.IsFeatured; u.SortOrder = r.SortOrder; u.PartnershipSource = r.PartnershipSource?.Trim();
        u.Slug = await UniqueSlugAsync(string.IsNullOrWhiteSpace(r.Slug) ? Slugger.From(r.Name) : r.Slug!, u.Id == 0 ? null : u.Id, ct);
    }

    public async Task<UniversityDetailDto> CreateAsync(UniversityRequest r, CancellationToken ct = default)
    {
        var u = new University(); await Apply(u, r, ct); db.Universities.Add(u); await db.SaveChangesAsync(ct);
        await seo.SaveAsync(SeoEntity.University, u.Id, r.Seo, ct); return await GetAdminAsync(u.Id, ct);
    }

    public async Task<UniversityDetailDto> UpdateAsync(int id, UniversityRequest r, CancellationToken ct = default)
    {
        var u = await db.Universities.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("University");
        await Apply(u, r, ct); await db.SaveChangesAsync(ct); await seo.SaveAsync(SeoEntity.University, id, r.Seo, ct); return await GetAdminAsync(id, ct);
    }

    public async Task SetStatusAsync(int id, PublishStatus status, bool? featured, CancellationToken ct = default)
    {
        var u = await db.Universities.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("University");
        u.Status = status; if (featured.HasValue) u.IsFeatured = featured.Value; await db.SaveChangesAsync(ct);
    }

    /// <summary>Default = archive (reversible). permanent=true removes the row and its courses/scholarships.</summary>
    public async Task DeleteAsync(int id, bool permanent, CancellationToken ct = default)
    {
        var u = await db.Universities.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("University");
        if (!permanent) { u.Status = PublishStatus.Archived; u.IsFeatured = false; }
        else { await seo.DeleteAsync(SeoEntity.University, id, ct); db.Universities.Remove(u); }
        await db.SaveChangesAsync(ct);
    }

    public async Task<UniversityDetailDto> SetMediaAsync(int id, UniversityMediaRequest r, CancellationToken ct = default)
    {
        var u = await db.Universities.Include(x => x.Media).FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("University");
        var ids = r.Items.Select(i => i.MediaFileId).Distinct().ToList();
        if (await db.MediaFiles.CountAsync(m => ids.Contains(m.Id), ct) != ids.Count) throw new AppException("validation_failed", "One or more media files do not exist.");
        db.UniversityMedia.RemoveRange(u.Media);
        foreach (var i in r.Items) u.Media.Add(new UniversityMedia { MediaFileId = i.MediaFileId, Caption = i.Caption?.Trim(), SortOrder = i.SortOrder });
        await db.SaveChangesAsync(ct); return await GetAdminAsync(id, ct);
    }
}

public sealed class CourseService(IAppDbContext db)
{
    public static CourseDto Map(UniversityCourse c, string? uniName) => new(c.Id, c.UniversityId, uniName, c.Name, c.Level, c.Subject, c.Duration, c.TuitionFee, c.Currency, c.TuitionNote,
        c.EntryRequirements, c.EnglishRequirements, c.ApplicationInfo, c.Intakes, c.Status);

    public async Task<PagedResult<CourseDto>> ListAsync(CourseQuery f, CancellationToken ct = default)
    {
        var q = db.UniversityCourses.AsNoTracking().AsQueryable();
        if (f.UniversityId.HasValue) q = q.Where(c => c.UniversityId == f.UniversityId);
        if (f.Level.HasValue) q = q.Where(c => c.Level == f.Level);
        if (f.Status.HasValue) q = q.Where(c => c.Status == f.Status);
        if (!string.IsNullOrWhiteSpace(f.Subject)) q = q.Where(c => c.Subject == f.Subject);
        if (!string.IsNullOrWhiteSpace(f.Search)) q = q.Where(c => c.Name.Contains(f.Search) || c.Subject.Contains(f.Search) || c.University!.Name.Contains(f.Search));
        return await q.OrderBy(c => c.University!.Name).ThenBy(c => c.Name).Select(c => new CourseDto(c.Id, c.UniversityId, c.University!.Name, c.Name, c.Level, c.Subject, c.Duration, c.TuitionFee,
            c.Currency, c.TuitionNote, c.EntryRequirements, c.EnglishRequirements, c.ApplicationInfo, c.Intakes, c.Status)).ToPagedAsync(f.Page, f.PageSize, ct);
    }

    public async Task<CourseDto> GetAsync(int id, CancellationToken ct = default)
    {
        var c = await db.UniversityCourses.AsNoTracking().Include(x => x.University).FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Course");
        return Map(c, c.University?.Name);
    }

    private async Task Apply(UniversityCourse c, CourseRequest r, CancellationToken ct)
    {
        if (!await db.Universities.AnyAsync(u => u.Id == r.UniversityId, ct)) throw new AppException("validation_failed", "University does not exist.");
        c.UniversityId = r.UniversityId; c.Name = r.Name.Trim(); c.Level = r.Level; c.Subject = r.Subject.Trim(); c.Duration = r.Duration?.Trim(); c.TuitionFee = r.TuitionFee;
        c.Currency = r.Currency; c.TuitionNote = r.TuitionNote?.Trim(); c.EntryRequirements = r.EntryRequirements?.Trim(); c.EnglishRequirements = r.EnglishRequirements?.Trim();
        c.ApplicationInfo = r.ApplicationInfo?.Trim(); c.Intakes = r.Intakes?.Trim(); c.Status = r.Status;
    }

    public async Task<CourseDto> CreateAsync(CourseRequest r, CancellationToken ct = default)
    { var c = new UniversityCourse(); await Apply(c, r, ct); db.UniversityCourses.Add(c); await db.SaveChangesAsync(ct); return await GetAsync(c.Id, ct); }

    public async Task<CourseDto> UpdateAsync(int id, CourseRequest r, CancellationToken ct = default)
    {
        var c = await db.UniversityCourses.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Course");
        await Apply(c, r, ct); await db.SaveChangesAsync(ct); return await GetAsync(id, ct);
    }

    public async Task DeleteAsync(int id, CancellationToken ct = default)
    {
        var c = await db.UniversityCourses.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Course");
        db.UniversityCourses.Remove(c); await db.SaveChangesAsync(ct);
    }
}

public sealed class ScholarshipService(IAppDbContext db)
{
    public async Task<List<ScholarshipDto>> ListAsync(int universityId, CancellationToken ct = default)
        => (await db.UniversityScholarships.AsNoTracking().Where(s => s.UniversityId == universityId).OrderBy(s => s.Name).ToListAsync(ct)).Select(UniversityService.ScholarshipMap).ToList();

    private async Task Apply(UniversityScholarship s, ScholarshipRequest r, CancellationToken ct)
    {
        if (!await db.Universities.AnyAsync(u => u.Id == r.UniversityId, ct)) throw new AppException("validation_failed", "University does not exist.");
        s.UniversityId = r.UniversityId; s.Name = r.Name.Trim(); s.DescriptionHtml = Html.Sanitize(r.DescriptionHtml); s.Amount = r.Amount; s.Currency = r.Currency;
        s.Eligibility = r.Eligibility?.Trim(); s.Deadline = r.Deadline; s.InfoUrl = string.IsNullOrWhiteSpace(r.InfoUrl) ? null : r.InfoUrl.Trim(); s.Status = r.Status;
    }

    public async Task<ScholarshipDto> CreateAsync(ScholarshipRequest r, CancellationToken ct = default)
    { var s = new UniversityScholarship(); await Apply(s, r, ct); db.UniversityScholarships.Add(s); await db.SaveChangesAsync(ct); return UniversityService.ScholarshipMap(s); }

    public async Task<ScholarshipDto> UpdateAsync(int id, ScholarshipRequest r, CancellationToken ct = default)
    {
        var s = await db.UniversityScholarships.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Scholarship");
        await Apply(s, r, ct); await db.SaveChangesAsync(ct); return UniversityService.ScholarshipMap(s);
    }

    public async Task DeleteAsync(int id, CancellationToken ct = default)
    {
        var s = await db.UniversityScholarships.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Scholarship");
        db.UniversityScholarships.Remove(s); await db.SaveChangesAsync(ct);
    }
}

using EduGate.Application.Abstractions;
using EduGate.Application.Common;
using EduGate.Application.Features.Shared;
using EduGate.Domain.Entities;
using EduGate.Domain.Enums;
using FluentValidation;
using Microsoft.EntityFrameworkCore;

namespace EduGate.Application.Features.Blogs;

public sealed record BlogListItemDto(int Id, string Slug, string Title, string? Excerpt, MediaRefDto? FeaturedImage, string? CategoryName, string? CategorySlug, DestinationCountry? Country,
    DateTime? PublishedAt, bool IsFeatured, string? AuthorName);
public sealed record BlogDetailDto(int Id, string Slug, string Title, string? Excerpt, string ContentHtml, MediaRefDto? FeaturedImage, string? CategoryName, string? CategorySlug, DestinationCountry? Country,
    DateTime? PublishedAt, DateTime UpdatedAt, string? AuthorName, List<string> Tags, SeoDto? Seo, List<BlogListItemDto> Related);
public sealed record BlogAdminListItemDto(int Id, string Title, string Slug, PublishStatus Status, DateTime? PublishedAt, DateTime? ScheduledAt, string? CategoryName, bool IsFeatured, DateTime UpdatedAt);
public sealed record BlogAdminDto(int Id, string Title, string Slug, string? Excerpt, string ContentHtml, int? FeaturedImageId, MediaRefDto? FeaturedImage, int? CategoryId, DestinationCountry? Country,
    string? AuthorName, PublishStatus Status, DateTime? PublishedAt, DateTime? ScheduledAt, bool IsFeatured, List<string> Tags, SeoDto? Seo, DateTime UpdatedAt);
public sealed record BlogRequest(string Title, string? Slug, string? Excerpt, string ContentHtml, int? FeaturedImageId, int? CategoryId, DestinationCountry? Country, string? AuthorName,
    PublishStatus Status, DateTime? PublishedAt, DateTime? ScheduledAt, bool IsFeatured, List<string>? Tags, SeoInput? Seo);
public sealed record CategoryDto(int Id, string Name, string Slug, string? Description, int PostCount);
public sealed record CategoryRequest(string Name, string? Description);
public sealed record TagDto(int Id, string Name, string Slug, int PostCount);

public class BlogQuery : PagedQuery
{
    public string? Category { get; set; }
    public string? Tag { get; set; }
    public DestinationCountry? Country { get; set; }
    public bool? Featured { get; set; }
    public PublishStatus? Status { get; set; }   // admin only
}

public sealed class BlogRequestValidator : AbstractValidator<BlogRequest>
{
    public BlogRequestValidator()
    {
        RuleFor(x => x.Title).NotEmpty().MaximumLength(250);
        RuleFor(x => x.Slug).MaximumLength(200).Matches("^[a-z0-9-]*$").When(x => !string.IsNullOrEmpty(x.Slug));
        RuleFor(x => x.Excerpt).MaximumLength(600);
        RuleFor(x => x.ContentHtml).NotEmpty().MaximumLength(400_000);
        RuleFor(x => x.Status).IsInEnum();
        RuleFor(x => x.Country).IsInEnum().When(x => x.Country.HasValue);
        RuleFor(x => x.AuthorName).MaximumLength(120);
        RuleFor(x => x.Tags).Must(t => t is null || t.Count <= 15).WithMessage("At most 15 tags.");
        RuleForEach(x => x.Tags).NotEmpty().MaximumLength(40);
        RuleFor(x => x.Seo!).SetValidator(new SeoInputValidator()).When(x => x.Seo is not null);
    }
}

public sealed class CategoryRequestValidator : AbstractValidator<CategoryRequest>
{
    public CategoryRequestValidator() { RuleFor(x => x.Name).NotEmpty().MaximumLength(80); RuleFor(x => x.Description).MaximumLength(400); }
}

public sealed class BlogService(IAppDbContext db, SeoService seo, IClock clock)
{
    private static BlogListItemDto ListMap(BlogPost b) => new(b.Id, b.Slug, b.Title, b.Excerpt, MediaMap.Ref(b.FeaturedImage), b.Category?.Name, b.Category?.Slug, b.Country, b.PublishedAt, b.IsFeatured, b.AuthorName);

    private IQueryable<BlogPost> PublicQuery() { var now = clock.UtcNow; return db.BlogPosts.AsNoTracking().Where(b => b.Status == PublishStatus.Published && b.PublishedAt != null && b.PublishedAt <= now); }

    public async Task<PagedResult<BlogListItemDto>> ListPublicAsync(BlogQuery f, CancellationToken ct = default)
    {
        var q = PublicQuery();
        if (!string.IsNullOrWhiteSpace(f.Search)) q = q.Where(b => b.Title.Contains(f.Search) || (b.Excerpt != null && b.Excerpt.Contains(f.Search)));
        if (!string.IsNullOrWhiteSpace(f.Category)) q = q.Where(b => b.Category!.Slug == f.Category);
        if (!string.IsNullOrWhiteSpace(f.Tag)) q = q.Where(b => b.PostTags.Any(t => t.BlogTag!.Slug == f.Tag));
        if (f.Country.HasValue) q = q.Where(b => b.Country == f.Country);
        if (f.Featured == true) q = q.Where(b => b.IsFeatured);
        var page = await q.Include(b => b.FeaturedImage).Include(b => b.Category).OrderByDescending(b => b.PublishedAt).ToPagedAsync(f.Page, f.PageSize, ct);
        return new PagedResult<BlogListItemDto> { Items = page.Items.Select(ListMap).ToList(), Page = page.Page, PageSize = page.PageSize, TotalCount = page.TotalCount };
    }

    public async Task<BlogDetailDto> GetPublicAsync(string slug, CancellationToken ct = default)
    {
        var b = await PublicQuery().Include(x => x.FeaturedImage).Include(x => x.Category).Include(x => x.PostTags).ThenInclude(t => t.BlogTag).FirstOrDefaultAsync(x => x.Slug == slug, ct)
            ?? throw new NotFoundException("Blog post");
        var related = await PublicQuery().Include(x => x.FeaturedImage).Include(x => x.Category)
            .Where(x => x.Id != b.Id && (x.CategoryId == b.CategoryId || x.Country == b.Country)).OrderByDescending(x => x.PublishedAt).Take(3).ToListAsync(ct);
        return new BlogDetailDto(b.Id, b.Slug, b.Title, b.Excerpt, b.ContentHtml, MediaMap.Ref(b.FeaturedImage), b.Category?.Name, b.Category?.Slug, b.Country, b.PublishedAt, b.UpdatedAt, b.AuthorName,
            b.PostTags.Select(t => t.BlogTag!.Name).ToList(), await seo.GetAsync(SeoEntity.Blog, b.Id, ct), related.Select(ListMap).ToList());
    }

    public async Task<List<CategoryDto>> CategoriesPublicAsync(CancellationToken ct = default)
    {
        var now = clock.UtcNow;
        var rows = await db.BlogCategories.AsNoTracking().OrderBy(c => c.Name)
            .Select(c => new { c.Id, c.Name, c.Slug, c.Description, Count = c.Posts.Count(p => p.Status == PublishStatus.Published && p.PublishedAt <= now) })
            .ToListAsync(ct);
        return rows.Where(r => r.Count > 0).Select(r => new CategoryDto(r.Id, r.Name, r.Slug, r.Description, r.Count)).ToList();
    }

    public async Task<List<CategoryDto>> CategoriesAdminAsync(CancellationToken ct = default)
        => await db.BlogCategories.AsNoTracking().OrderBy(c => c.Name).Select(c => new CategoryDto(c.Id, c.Name, c.Slug, c.Description, c.Posts.Count)).ToListAsync(ct);

    public async Task<List<TagDto>> TagsAsync(CancellationToken ct = default)
        => await db.BlogTags.AsNoTracking().OrderBy(t => t.Name).Select(t => new TagDto(t.Id, t.Name, t.Slug, t.PostTags.Count)).ToListAsync(ct);

    public async Task<CategoryDto> SaveCategoryAsync(int? id, CategoryRequest r, CancellationToken ct = default)
    {
        BlogCategory c;
        if (id is int cid) c = await db.BlogCategories.FirstOrDefaultAsync(x => x.Id == cid, ct) ?? throw new NotFoundException("Category");
        else { c = new BlogCategory(); db.BlogCategories.Add(c); }
        c.Name = r.Name.Trim(); c.Description = r.Description?.Trim();
        var desired = Slugger.From(c.Name); var slug = desired; var n = 2;
        while (await db.BlogCategories.AnyAsync(x => x.Slug == slug && x.Id != c.Id, ct)) slug = $"{desired}-{n++}";
        c.Slug = slug; await db.SaveChangesAsync(ct);
        return new CategoryDto(c.Id, c.Name, c.Slug, c.Description, await db.BlogPosts.CountAsync(p => p.CategoryId == c.Id, ct));
    }

    public async Task DeleteCategoryAsync(int id, CancellationToken ct = default)
    {
        var c = await db.BlogCategories.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Category");
        if (await db.BlogPosts.AnyAsync(p => p.CategoryId == id, ct)) throw new ConflictException("This category still has posts. Move or delete them first.");
        db.BlogCategories.Remove(c); await db.SaveChangesAsync(ct);
    }

    // ---------- admin ----------
    public async Task<PagedResult<BlogAdminListItemDto>> ListAdminAsync(BlogQuery f, CancellationToken ct = default)
    {
        var q = db.BlogPosts.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(f.Search)) q = q.Where(b => b.Title.Contains(f.Search) || b.Slug.Contains(f.Search));
        if (f.Status.HasValue) q = q.Where(b => b.Status == f.Status);
        if (!string.IsNullOrWhiteSpace(f.Category)) q = q.Where(b => b.Category!.Slug == f.Category);
        return await q.OrderByDescending(b => b.UpdatedAt).Select(b => new BlogAdminListItemDto(b.Id, b.Title, b.Slug, b.Status, b.PublishedAt, b.ScheduledAt, b.Category!.Name, b.IsFeatured, b.UpdatedAt))
            .ToPagedAsync(f.Page, f.PageSize, ct);
    }

    public async Task<BlogAdminDto> GetAdminAsync(int id, CancellationToken ct = default)
    {
        var b = await db.BlogPosts.AsNoTracking().Include(x => x.FeaturedImage).Include(x => x.PostTags).ThenInclude(t => t.BlogTag).FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Blog post");
        return new BlogAdminDto(b.Id, b.Title, b.Slug, b.Excerpt, b.ContentHtml, b.FeaturedImageId, MediaMap.Ref(b.FeaturedImage), b.CategoryId, b.Country, b.AuthorName, b.Status, b.PublishedAt, b.ScheduledAt,
            b.IsFeatured, b.PostTags.Select(t => t.BlogTag!.Name).ToList(), await seo.GetAsync(SeoEntity.Blog, b.Id, ct), b.UpdatedAt);
    }

    private async Task Apply(BlogPost b, BlogRequest r, CancellationToken ct)
    {
        if (r.FeaturedImageId is int mid && !await db.MediaFiles.AnyAsync(m => m.Id == mid, ct)) throw new AppException("validation_failed", "Featured image does not exist.");
        if (r.CategoryId is int cid && !await db.BlogCategories.AnyAsync(c => c.Id == cid, ct)) throw new AppException("validation_failed", "Category does not exist.");
        if (r.Status == PublishStatus.Draft && r.ScheduledAt is DateTime sa && sa.ToUniversalTime() <= clock.UtcNow) throw new AppException("validation_failed", "Scheduled time must be in the future.");
        b.Title = r.Title.Trim(); b.Excerpt = string.IsNullOrWhiteSpace(r.Excerpt) ? Html.StripTags(r.ContentHtml, 180) : r.Excerpt.Trim();
        b.ContentHtml = Html.Sanitize(r.ContentHtml) ?? string.Empty; b.FeaturedImageId = r.FeaturedImageId; b.CategoryId = r.CategoryId; b.Country = r.Country;
        b.AuthorName = r.AuthorName?.Trim(); b.IsFeatured = r.IsFeatured;
        b.ScheduledAt = r.Status == PublishStatus.Draft ? r.ScheduledAt?.ToUniversalTime() : null;
        if (r.Status == PublishStatus.Published) { b.PublishedAt = r.PublishedAt?.ToUniversalTime() ?? b.PublishedAt ?? clock.UtcNow; }
        else if (r.Status == PublishStatus.Draft && b.Status != PublishStatus.Published) b.PublishedAt = null;
        b.Status = r.Status;
        var desired = string.IsNullOrWhiteSpace(r.Slug) ? Slugger.From(r.Title) : r.Slug!; var slug = desired; var n = 2;
        while (await db.BlogPosts.AnyAsync(x => x.Slug == slug && x.Id != b.Id, ct)) slug = $"{desired}-{n++}";
        b.Slug = slug;
    }

    private async Task SetTags(BlogPost b, List<string>? names, CancellationToken ct)
    {
        if (names is null) return;
        var wanted = names.Select(n => n.Trim()).Where(n => n.Length > 0).GroupBy(n => Slugger.From(n)).ToDictionary(g => g.Key, g => g.First());
        var slugs = wanted.Keys.ToList();
        var tags = await db.BlogTags.Where(t => slugs.Contains(t.Slug)).ToListAsync(ct);
        foreach (var kv in wanted.Where(kv => tags.All(t => t.Slug != kv.Key))) { var t = new BlogTag { Name = kv.Value, Slug = kv.Key }; db.BlogTags.Add(t); tags.Add(t); }
        var current = b.Id == 0 ? [] : await db.BlogPostTags.Where(x => x.BlogPostId == b.Id).ToListAsync(ct);
        foreach (var c in current.Where(c => tags.All(t => t.Id != c.BlogTagId))) db.BlogPostTags.Remove(c);
        foreach (var t in tags.Where(t => t.Id == 0 || current.All(c => c.BlogTagId != t.Id))) b.PostTags.Add(new BlogPostTag { BlogTag = t });
    }

    public async Task<BlogAdminDto> CreateAsync(BlogRequest r, CancellationToken ct = default)
    {
        var b = new BlogPost(); await Apply(b, r, ct); db.BlogPosts.Add(b); await SetTags(b, r.Tags, ct); await db.SaveChangesAsync(ct);
        await seo.SaveAsync(SeoEntity.Blog, b.Id, r.Seo, ct); return await GetAdminAsync(b.Id, ct);
    }

    public async Task<BlogAdminDto> UpdateAsync(int id, BlogRequest r, CancellationToken ct = default)
    {
        var b = await db.BlogPosts.Include(x => x.PostTags).FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Blog post");
        await Apply(b, r, ct); await SetTags(b, r.Tags, ct); await db.SaveChangesAsync(ct);
        await seo.SaveAsync(SeoEntity.Blog, id, r.Seo, ct); return await GetAdminAsync(id, ct);
    }

    public async Task DeleteAsync(int id, bool permanent, CancellationToken ct = default)
    {
        var b = await db.BlogPosts.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Blog post");
        if (!permanent) b.Status = PublishStatus.Archived;
        else { await seo.DeleteAsync(SeoEntity.Blog, id, ct); db.BlogPosts.Remove(b); }
        await db.SaveChangesAsync(ct);
    }

    /// <summary>Called by the background worker: publishes drafts whose ScheduledAt has passed.</summary>
    public async Task<int> PublishDueAsync(CancellationToken ct = default)
    {
        var now = clock.UtcNow;
        var due = await db.BlogPosts.Where(b => b.Status == PublishStatus.Draft && b.ScheduledAt != null && b.ScheduledAt <= now).ToListAsync(ct);
        foreach (var b in due) { b.Status = PublishStatus.Published; b.PublishedAt = b.ScheduledAt; b.ScheduledAt = null; }
        if (due.Count > 0) await db.SaveChangesAsync(ct);
        return due.Count;
    }
}

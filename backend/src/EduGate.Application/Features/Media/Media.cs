using EduGate.Application.Abstractions;
using EduGate.Application.Common;
using EduGate.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace EduGate.Application.Features.Media;

public sealed record MediaDto(int Id, string Url, string? ThumbnailUrl, string OriginalFileName, string? AltText, string ContentType, long SizeBytes, int? Width, int? Height, string? Folder, DateTime CreatedAt);
public sealed record MediaUpdateRequest(string? AltText, string? Folder);
public sealed record MediaUsageDto(string Entity, int Id, string Name, string Field);

public sealed class MediaOptions
{
    public long MaxUploadBytes { get; set; } = 8 * 1024 * 1024;
    public int MaxDimension { get; set; } = 2560;
}

public sealed class MediaService(IAppDbContext db, IFileStorage storage, IImageProcessor images, Microsoft.Extensions.Options.IOptions<MediaOptions> opts)
{
    public static readonly string[] AllowedExtensions = [".jpg", ".jpeg", ".png", ".webp", ".gif"];
    public static readonly string[] AllowedContentTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];

    public static MediaDto Map(MediaFile m) => new(m.Id, "/media/" + m.StoragePath, m.ThumbnailPath is null ? null : "/media/" + m.ThumbnailPath, m.OriginalFileName, m.AltText, m.ContentType, m.SizeBytes, m.Width, m.Height, m.Folder, m.CreatedAt);

    public static string SafeName(string? name)
    {
        var n = Path.GetFileName(name ?? "file");
        var clean = new string(n.Where(c => char.IsLetterOrDigit(c) || c is '.' or '-' or '_' or ' ').ToArray()).Trim();
        return clean.Length == 0 ? "file" : clean.Length > 120 ? clean[^120..] : clean;
    }

    /// <summary>Validates extension, declared MIME, size, and the ACTUAL bytes (must decode as a real image), then stores a re-encoded copy.</summary>
    public async Task<MediaDto> UploadAsync(Stream content, string originalName, string? declaredContentType, long length, string? altText, string? folder, CancellationToken ct = default)
    {
        if (length <= 0) throw new AppException("validation_failed", "The file is empty.");
        if (length > opts.Value.MaxUploadBytes) throw new AppException("file_too_large", $"File exceeds the {opts.Value.MaxUploadBytes / 1024 / 1024} MB limit.", 413);
        var ext = Path.GetExtension(originalName ?? "").ToLowerInvariant();
        if (!AllowedExtensions.Contains(ext)) throw new AppException("unsupported_file_type", "Only JPG, PNG, WebP and GIF images are allowed.", 415);
        if (declaredContentType is null || !AllowedContentTypes.Contains(declaredContentType.ToLowerInvariant())) throw new AppException("unsupported_file_type", "The file's content type is not an allowed image type.", 415);

        using var ms = new MemoryStream();
        await content.CopyToAsync(ms, ct);
        if (ms.Length > opts.Value.MaxUploadBytes) throw new AppException("file_too_large", "File is too large.", 413);
        ms.Position = 0;
        var processed = images.Process(ms, opts.Value.MaxDimension) ?? throw new AppException("unsupported_file_type", "The file is not a valid image (content check failed).", 415);

        var id = Guid.NewGuid().ToString("N");
        var now = DateTime.UtcNow;
        var key = $"{now:yyyy/MM}/{id}{processed.Extension}";
        string? thumbKey = null;
        var thumb = images.CreateThumbnail(processed.Data, 400);
        await storage.SaveAsync(key, new MemoryStream(processed.Data), ct);
        if (thumb is not null) { thumbKey = $"{now:yyyy/MM}/{id}_thumb{thumb.Extension}"; await storage.SaveAsync(thumbKey, new MemoryStream(thumb.Data), ct); }

        var file = new MediaFile
        {
            StoredFileName = id + processed.Extension, OriginalFileName = SafeName(originalName), ContentType = processed.ContentType, SizeBytes = processed.Data.LongLength, Width = processed.Width,
            Height = processed.Height, AltText = altText?.Trim(), StoragePath = key, ThumbnailPath = thumbKey, Sha256 = Hashing.Sha256Hex(processed.Data),
            Folder = string.IsNullOrWhiteSpace(folder) ? null : SafeName(folder),
        };
        db.MediaFiles.Add(file); await db.SaveChangesAsync(ct);
        return Map(file);
    }

    public async Task<PagedResult<MediaDto>> ListAsync(PagedQuery pq, string? folder, CancellationToken ct = default)
    {
        var q = db.MediaFiles.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(pq.Search)) q = q.Where(m => m.OriginalFileName.Contains(pq.Search) || (m.AltText != null && m.AltText.Contains(pq.Search)));
        if (!string.IsNullOrWhiteSpace(folder)) q = q.Where(m => m.Folder == folder);
        var page = await q.OrderByDescending(m => m.CreatedAt).ToPagedAsync(pq.Page, pq.PageSize, ct);
        return new PagedResult<MediaDto> { Items = page.Items.Select(Map).ToList(), Page = page.Page, PageSize = page.PageSize, TotalCount = page.TotalCount };
    }

    public async Task<MediaDto> GetAsync(int id, CancellationToken ct = default) => Map(await db.MediaFiles.AsNoTracking().FirstOrDefaultAsync(m => m.Id == id, ct) ?? throw new NotFoundException("Media file"));

    public async Task<MediaDto> UpdateAsync(int id, MediaUpdateRequest r, CancellationToken ct = default)
    {
        var m = await db.MediaFiles.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Media file");
        if (r.AltText is { Length: > 300 }) throw new AppException("validation_failed", "Alt text is limited to 300 characters.");
        m.AltText = r.AltText?.Trim(); m.Folder = string.IsNullOrWhiteSpace(r.Folder) ? null : SafeName(r.Folder);
        await db.SaveChangesAsync(ct); return Map(m);
    }

    public async Task<List<MediaUsageDto>> UsageAsync(int id, CancellationToken ct = default)
    {
        var u = new List<MediaUsageDto>();
        u.AddRange(await db.Destinations.Where(d => d.HeroMediaId == id).Select(d => new MediaUsageDto("Destination", d.Id, d.Name, "Hero image")).ToListAsync(ct));
        u.AddRange(await db.Universities.Where(x => x.LogoMediaId == id).Select(x => new MediaUsageDto("University", x.Id, x.Name, "Logo")).ToListAsync(ct));
        u.AddRange(await db.Universities.Where(x => x.CoverMediaId == id).Select(x => new MediaUsageDto("University", x.Id, x.Name, "Cover")).ToListAsync(ct));
        u.AddRange(await db.UniversityMedia.Where(x => x.MediaFileId == id).Select(x => new MediaUsageDto("University", x.UniversityId, x.University!.Name, "Gallery")).ToListAsync(ct));
        u.AddRange(await db.Services.Where(x => x.ImageMediaId == id).Select(x => new MediaUsageDto("Service", x.Id, x.Title, "Image")).ToListAsync(ct));
        u.AddRange(await db.Testimonials.Where(x => x.StudentImageId == id).Select(x => new MediaUsageDto("Testimonial", x.Id, x.StudentName, "Photo")).ToListAsync(ct));
        u.AddRange(await db.BlogPosts.Where(x => x.FeaturedImageId == id).Select(x => new MediaUsageDto("Blog", x.Id, x.Title, "Featured image")).ToListAsync(ct));
        u.AddRange(await db.BlogImages.Where(x => x.MediaFileId == id).Select(x => new MediaUsageDto("Blog", x.BlogPostId, x.BlogPost!.Title, "Gallery")).ToListAsync(ct));
        u.AddRange(await db.PageSections.Where(x => x.MediaFileId == id).Select(x => new MediaUsageDto("Page", x.PageId, x.Page!.Title, "Section " + x.Key)).ToListAsync(ct));
        u.AddRange(await db.SeoMetadata.Where(x => x.OgImageId == id).Select(x => new MediaUsageDto("SEO", x.EntityId, x.EntityType, "Open Graph image")).ToListAsync(ct));
        var sid = id.ToString();
        u.AddRange(await db.SiteSettings.Where(x => x.Value == sid && (x.Key == "Company.LogoMediaId" || x.Key == "Seo.DefaultOgImageId")).Select(x => new MediaUsageDto("Setting", x.Id, x.Key, "Site setting")).ToListAsync(ct));
        return u;
    }

    public async Task DeleteAsync(int id, CancellationToken ct = default)
    {
        var m = await db.MediaFiles.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Media file");
        var usage = await UsageAsync(id, ct);
        if (usage.Count > 0) throw new ConflictException($"This file is in use ({usage.Count} reference(s), e.g. {usage[0].Entity} “{usage[0].Name}”). Remove it there first.");
        db.MediaFiles.Remove(m); await db.SaveChangesAsync(ct);
        await storage.DeleteAsync(m.StoragePath, ct); if (m.ThumbnailPath is not null) await storage.DeleteAsync(m.ThumbnailPath, ct);
    }
}

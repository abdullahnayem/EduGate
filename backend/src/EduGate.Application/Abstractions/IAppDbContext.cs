using EduGate.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;

namespace EduGate.Application.Abstractions;

public interface IAppDbContext
{
    DbSet<ApplicationUser> Users { get; }
    DbSet<RefreshToken> RefreshTokens { get; }
    DbSet<AuditLog> AuditLogs { get; }
    DbSet<MediaFile> MediaFiles { get; }
    DbSet<SiteSetting> SiteSettings { get; }
    DbSet<Page> Pages { get; }
    DbSet<PageSection> PageSections { get; }
    DbSet<Destination> Destinations { get; }
    DbSet<DestinationSection> DestinationSections { get; }
    DbSet<Service> Services { get; }
    DbSet<Faq> Faqs { get; }
    DbSet<Testimonial> Testimonials { get; }
    DbSet<Statistic> Statistics { get; }
    DbSet<BlogCategory> BlogCategories { get; }
    DbSet<BlogTag> BlogTags { get; }
    DbSet<BlogPost> BlogPosts { get; }
    DbSet<BlogPostTag> BlogPostTags { get; }
    DbSet<BlogImage> BlogImages { get; }
    DbSet<SeoMetadata> SeoMetadata { get; }
    DbSet<Redirect> Redirects { get; }
    DbSet<University> Universities { get; }
    DbSet<UniversityCourse> UniversityCourses { get; }
    DbSet<UniversityScholarship> UniversityScholarships { get; }
    DbSet<UniversityMedia> UniversityMedia { get; }
    DbSet<StudentEnquiry> StudentEnquiries { get; }
    DbSet<ConsultationBooking> ConsultationBookings { get; }
    DbSet<ContactMessage> ContactMessages { get; }
    DbSet<EnquiryNote> EnquiryNotes { get; }
    DbSet<EnquiryStatusHistory> EnquiryStatusHistories { get; }
    DbSet<EmailOutbox> EmailOutbox { get; }
    DatabaseFacade Database { get; }
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}

public interface ICurrentUser
{
    Guid? UserId { get; }
    string? Email { get; }
    string? DisplayName { get; }
    string? IpAddress { get; }
    string? UserAgent { get; }
    bool IsInRole(string role);
}

public interface IClock { DateTime UtcNow { get; } }

/// <summary>Storage abstraction: local disk now, object storage (S3/Azure Blob) later.</summary>
public interface IFileStorage
{
    Task SaveAsync(string key, Stream content, CancellationToken ct = default);
    Task<Stream?> OpenReadAsync(string key, CancellationToken ct = default);
    Task DeleteAsync(string key, CancellationToken ct = default);
    Task<bool> ExistsAsync(string key, CancellationToken ct = default);
}

public sealed record ProcessedImage(byte[] Data, string Extension, string ContentType, int Width, int Height);

/// <summary>Decodes the real image bytes (not trusting extension/MIME), strips metadata, resizes and re-encodes.</summary>
public interface IImageProcessor
{
    /// <returns>null when the bytes are not a supported image (jpeg/png/webp/gif).</returns>
    ProcessedImage? Process(Stream input, int maxDimension);
    ProcessedImage? CreateThumbnail(byte[] processed, int size);
}

public interface ITokenService
{
    (string Token, DateTime ExpiresAt) CreateAccessToken(Domain.Entities.ApplicationUser user, IEnumerable<string> roles);
    string GenerateRefreshToken();
    string Hash(string value);
}

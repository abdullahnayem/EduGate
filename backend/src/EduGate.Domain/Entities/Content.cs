using EduGate.Domain.Common;
using EduGate.Domain.Enums;

namespace EduGate.Domain.Entities;

public class Page : BaseEntity, IAuditedEntity
{
    public string Slug { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? Summary { get; set; }
    public string? HtmlContent { get; set; }
    public PublishStatus Status { get; set; } = PublishStatus.Published;
    public List<PageSection> Sections { get; set; } = [];
}

public class PageSection : BaseEntity
{
    public int PageId { get; set; }
    public Page? Page { get; set; }
    public string Key { get; set; } = string.Empty;
    public string? Title { get; set; }
    public string? Subtitle { get; set; }
    public string? BodyHtml { get; set; }
    public string? DataJson { get; set; }          // structured items (steps, timeline, team ...)
    public int? MediaFileId { get; set; }
    public MediaFile? MediaFile { get; set; }
    public int SortOrder { get; set; }
    public bool IsVisible { get; set; } = true;
}

public class Destination : BaseEntity, IAuditedEntity
{
    public DestinationCountry Country { get; set; }
    public string Slug { get; set; } = string.Empty;         // study-in-uk | study-in-australia | study-in-japan
    public string Name { get; set; } = string.Empty;
    public string? Tagline { get; set; }
    public string? Summary { get; set; }
    public string? ThemeColor { get; set; }
    public int? HeroMediaId { get; set; }
    public MediaFile? HeroMedia { get; set; }
    public PublishStatus Status { get; set; } = PublishStatus.Draft;
    public int SortOrder { get; set; }
    public List<DestinationSection> Sections { get; set; } = [];
    public List<Faq> Faqs { get; set; } = [];
}

public class DestinationSection : BaseEntity
{
    public int DestinationId { get; set; }
    public Destination? Destination { get; set; }
    public string Key { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? ContentHtml { get; set; }
    public int SortOrder { get; set; }
    public bool IsVisible { get; set; } = true;
    /// <summary>Official source this content was verified against (gov.uk, immi.homeaffairs.gov.au, studyinjapan.go.jp ...).</summary>
    public string? OfficialSourceUrl { get; set; }
    public DateOnly? LastVerifiedOn { get; set; }
}

public class Service : BaseEntity, IAuditedEntity
{
    public string Slug { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? Summary { get; set; }
    public string? DescriptionHtml { get; set; }
    public string? Icon { get; set; }
    public List<string> Offerings { get; set; } = [];
    public int? ImageMediaId { get; set; }
    public MediaFile? ImageMedia { get; set; }
    public int SortOrder { get; set; }
    public PublishStatus Status { get; set; } = PublishStatus.Published;
}

public class Faq : BaseEntity, IAuditedEntity
{
    public string Category { get; set; } = "General";
    public string Question { get; set; } = string.Empty;
    public string AnswerHtml { get; set; } = string.Empty;
    public int SortOrder { get; set; }
    public PublishStatus Status { get; set; } = PublishStatus.Published;
    public int? DestinationId { get; set; }
    public Destination? Destination { get; set; }
}

public class Testimonial : BaseEntity, IAuditedEntity
{
    public string StudentName { get; set; } = string.Empty;
    public string? UniversityName { get; set; }
    public DestinationCountry? Country { get; set; }
    public string Feedback { get; set; } = string.Empty;
    public int? StudentImageId { get; set; }
    public MediaFile? StudentImage { get; set; }
    /// <summary>Never shown publicly unless Approved (and Status = Published).</summary>
    public ApprovalStatus ApprovalStatus { get; set; } = ApprovalStatus.Pending;
    public DateTime? ApprovedAt { get; set; }
    public string? ApprovedBy { get; set; }
    public bool IsFeatured { get; set; }
    public PublishStatus Status { get; set; } = PublishStatus.Published;
    public int SortOrder { get; set; }
    public DateOnly? LegacyDate { get; set; }
}

public class Statistic : BaseEntity, IAuditedEntity
{
    public string Label { get; set; } = string.Empty;
    public string Value { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? SourceNote { get; set; }           // evidence / where the number comes from
    public bool IsVerified { get; set; }
    public DateTime? VerifiedAt { get; set; }
    public string? VerifiedBy { get; set; }
    public PublishStatus Status { get; set; } = PublishStatus.Draft;
    public int SortOrder { get; set; }
}

public class BlogCategory : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? Description { get; set; }
    public List<BlogPost> Posts { get; set; } = [];
}

public class BlogTag : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public List<BlogPostTag> PostTags { get; set; } = [];
}

public class BlogPost : BaseEntity, IAuditedEntity
{
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? Excerpt { get; set; }
    public string ContentHtml { get; set; } = string.Empty;        // sanitised on write
    public int? FeaturedImageId { get; set; }
    public MediaFile? FeaturedImage { get; set; }
    public int? CategoryId { get; set; }
    public BlogCategory? Category { get; set; }
    public DestinationCountry? Country { get; set; }
    public string? AuthorName { get; set; }
    public PublishStatus Status { get; set; } = PublishStatus.Draft;
    public DateTime? PublishedAt { get; set; }
    /// <summary>If set while Draft, the post is auto-published when this UTC time passes.</summary>
    public DateTime? ScheduledAt { get; set; }
    public bool IsFeatured { get; set; }
    public string? LegacySlug { get; set; }
    public List<BlogPostTag> PostTags { get; set; } = [];
    public List<BlogImage> Images { get; set; } = [];
}

public class BlogPostTag
{
    public int BlogPostId { get; set; }
    public BlogPost? BlogPost { get; set; }
    public int BlogTagId { get; set; }
    public BlogTag? BlogTag { get; set; }
}

public class BlogImage : BaseEntity
{
    public int BlogPostId { get; set; }
    public BlogPost? BlogPost { get; set; }
    public int MediaFileId { get; set; }
    public MediaFile? MediaFile { get; set; }
    public string? Caption { get; set; }
    public int SortOrder { get; set; }
}

/// <summary>Polymorphic SEO record keyed by (EntityType, EntityId). EntityType: Page | Destination | University | BlogPost | Service.</summary>
public class SeoMetadata : BaseEntity
{
    public string EntityType { get; set; } = string.Empty;
    public int EntityId { get; set; }
    public string? Title { get; set; }
    public string? Description { get; set; }
    public string? CanonicalUrl { get; set; }
    public int? OgImageId { get; set; }
    public MediaFile? OgImage { get; set; }
    public bool NoIndex { get; set; }
}

public class Redirect : BaseEntity, IAuditedEntity
{
    public string FromPath { get; set; } = string.Empty;
    public string ToPath { get; set; } = string.Empty;
    public int StatusCode { get; set; } = 301;
    public bool IsActive { get; set; } = true;
}

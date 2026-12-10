using EduGate.Domain.Common;
using EduGate.Domain.Enums;

namespace EduGate.Domain.Entities;

public class University : BaseEntity, IAuditedEntity
{
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public DestinationCountry Country { get; set; }
    public InstitutionType Type { get; set; } = InstitutionType.University;
    public string? City { get; set; }
    public string? Region { get; set; }
    public string? LocationText { get; set; }
    public string? WebsiteUrl { get; set; }
    public string? DescriptionHtml { get; set; }
    public string? TuitionInfoHtml { get; set; }
    public string? AdmissionRequirementsHtml { get; set; }
    public string? ScholarshipSummaryHtml { get; set; }
    public int? LogoMediaId { get; set; }
    public MediaFile? LogoMedia { get; set; }
    public int? CoverMediaId { get; set; }
    public MediaFile? CoverMedia { get; set; }
    public PublishStatus Status { get; set; } = PublishStatus.Draft;
    public bool IsFeatured { get; set; }
    public int SortOrder { get; set; }
    public string? PartnershipSource { get; set; }
    public string? LegacyUrl { get; set; }
    public List<UniversityCourse> Courses { get; set; } = [];
    public List<UniversityScholarship> Scholarships { get; set; } = [];
    public List<UniversityMedia> Media { get; set; } = [];
}

public class UniversityCourse : BaseEntity, IAuditedEntity
{
    public int UniversityId { get; set; }
    public University? University { get; set; }
    public string Name { get; set; } = string.Empty;
    public DegreeLevel Level { get; set; }
    public string Subject { get; set; } = string.Empty;
    public string? Duration { get; set; }
    public decimal? TuitionFee { get; set; }
    public string? Currency { get; set; }              // GBP | AUD | JPY
    public string? TuitionNote { get; set; }
    public string? EntryRequirements { get; set; }
    public string? EnglishRequirements { get; set; }
    public string? ApplicationInfo { get; set; }
    public string? Intakes { get; set; }
    public PublishStatus Status { get; set; } = PublishStatus.Draft;
}

public class UniversityScholarship : BaseEntity, IAuditedEntity
{
    public int UniversityId { get; set; }
    public University? University { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? DescriptionHtml { get; set; }
    public decimal? Amount { get; set; }
    public string? Currency { get; set; }
    public string? Eligibility { get; set; }
    public DateOnly? Deadline { get; set; }
    public string? InfoUrl { get; set; }
    public PublishStatus Status { get; set; } = PublishStatus.Draft;
}

public class UniversityMedia : BaseEntity
{
    public int UniversityId { get; set; }
    public University? University { get; set; }
    public int MediaFileId { get; set; }
    public MediaFile? MediaFile { get; set; }
    public string? Caption { get; set; }
    public int SortOrder { get; set; }
}

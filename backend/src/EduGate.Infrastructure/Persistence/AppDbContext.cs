using EduGate.Application.Abstractions;
using EduGate.Domain.Entities;
using EduGate.Domain.Enums;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace EduGate.Infrastructure.Persistence;

public class AppDbContext(DbContextOptions<AppDbContext> options) : IdentityDbContext<ApplicationUser, ApplicationRole, Guid>(options), IAppDbContext
{
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    public DbSet<MediaFile> MediaFiles => Set<MediaFile>();
    public DbSet<SiteSetting> SiteSettings => Set<SiteSetting>();
    public DbSet<Page> Pages => Set<Page>();
    public DbSet<PageSection> PageSections => Set<PageSection>();
    public DbSet<Destination> Destinations => Set<Destination>();
    public DbSet<DestinationSection> DestinationSections => Set<DestinationSection>();
    public DbSet<Service> Services => Set<Service>();
    public DbSet<Faq> Faqs => Set<Faq>();
    public DbSet<Testimonial> Testimonials => Set<Testimonial>();
    public DbSet<Statistic> Statistics => Set<Statistic>();
    public DbSet<BlogCategory> BlogCategories => Set<BlogCategory>();
    public DbSet<BlogTag> BlogTags => Set<BlogTag>();
    public DbSet<BlogPost> BlogPosts => Set<BlogPost>();
    public DbSet<BlogPostTag> BlogPostTags => Set<BlogPostTag>();
    public DbSet<BlogImage> BlogImages => Set<BlogImage>();
    public DbSet<SeoMetadata> SeoMetadata => Set<SeoMetadata>();
    public DbSet<Redirect> Redirects => Set<Redirect>();
    public DbSet<University> Universities => Set<University>();
    public DbSet<UniversityCourse> UniversityCourses => Set<UniversityCourse>();
    public DbSet<UniversityScholarship> UniversityScholarships => Set<UniversityScholarship>();
    public DbSet<UniversityMedia> UniversityMedia => Set<UniversityMedia>();
    public DbSet<StudentEnquiry> StudentEnquiries => Set<StudentEnquiry>();
    public DbSet<ConsultationBooking> ConsultationBookings => Set<ConsultationBooking>();
    public DbSet<ContactMessage> ContactMessages => Set<ContactMessage>();
    public DbSet<EnquiryNote> EnquiryNotes => Set<EnquiryNote>();
    public DbSet<EnquiryStatusHistory> EnquiryStatusHistories => Set<EnquiryStatusHistory>();
    public DbSet<EmailOutbox> EmailOutbox => Set<EmailOutbox>();

    protected override void ConfigureConventions(ModelConfigurationBuilder cb)
    {
        // Enums are stored as readable strings so the database is self-describing.
        cb.Properties<DestinationCountry>().HaveConversion<string>().HaveMaxLength(20);
        cb.Properties<PublishStatus>().HaveConversion<string>().HaveMaxLength(20);
        cb.Properties<DegreeLevel>().HaveConversion<string>().HaveMaxLength(30);
        cb.Properties<InstitutionType>().HaveConversion<string>().HaveMaxLength(40);
        cb.Properties<ApprovalStatus>().HaveConversion<string>().HaveMaxLength(20);
        cb.Properties<EnquiryStatus>().HaveConversion<string>().HaveMaxLength(30);
        cb.Properties<BookingStatus>().HaveConversion<string>().HaveMaxLength(30);
        cb.Properties<ConsultationMode>().HaveConversion<string>().HaveMaxLength(20);
        cb.Properties<EnglishTestStatus>().HaveConversion<string>().HaveMaxLength(20);
        cb.Properties<ContactMessageStatus>().HaveConversion<string>().HaveMaxLength(20);
        cb.Properties<EmailStatus>().HaveConversion<string>().HaveMaxLength(20);
        cb.Properties<decimal>().HavePrecision(18, 2);
    }

    protected override void OnModelCreating(ModelBuilder b)
    {
        base.OnModelCreating(b);

        b.Entity<ApplicationUser>(e => { e.Property(x => x.FullName).HasMaxLength(120); e.Property(x => x.CreatedBy).HasMaxLength(200); });

        b.Entity<RefreshToken>(e =>
        {
            e.HasIndex(x => x.TokenHash).IsUnique(); e.HasIndex(x => x.UserId); e.HasIndex(x => x.FamilyId);
            e.Property(x => x.TokenHash).HasMaxLength(64); e.Property(x => x.CreatedByIp).HasMaxLength(64); e.Property(x => x.UserAgent).HasMaxLength(300);
            e.Property(x => x.RevokedReason).HasMaxLength(40); e.Property(x => x.ReplacedByTokenHash).HasMaxLength(64);
            e.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<AuditLog>(e =>
        {
            e.HasIndex(x => x.CreatedAt); e.HasIndex(x => x.UserId); e.HasIndex(x => new { x.EntityType, x.EntityId });
            e.Property(x => x.Action).HasMaxLength(40); e.Property(x => x.EntityType).HasMaxLength(80); e.Property(x => x.EntityId).HasMaxLength(40);
            e.Property(x => x.UserEmail).HasMaxLength(200); e.Property(x => x.IpAddress).HasMaxLength(64);
        });

        b.Entity<MediaFile>(e =>
        {
            e.HasIndex(x => x.StoragePath).IsUnique(); e.HasIndex(x => x.Folder); e.HasIndex(x => x.CreatedAt);
            e.Property(x => x.StoredFileName).HasMaxLength(120); e.Property(x => x.OriginalFileName).HasMaxLength(200); e.Property(x => x.ContentType).HasMaxLength(60);
            e.Property(x => x.AltText).HasMaxLength(300); e.Property(x => x.StoragePath).HasMaxLength(300); e.Property(x => x.ThumbnailPath).HasMaxLength(300);
            e.Property(x => x.Sha256).HasMaxLength(64); e.Property(x => x.Folder).HasMaxLength(120);
        });

        b.Entity<SiteSetting>(e => { e.HasIndex(x => x.Key).IsUnique(); e.Property(x => x.Key).HasMaxLength(100); e.Property(x => x.Value).HasMaxLength(2000); e.Property(x => x.Group).HasMaxLength(40); e.Property(x => x.Description).HasMaxLength(300); });

        b.Entity<Page>(e => { e.HasIndex(x => x.Slug).IsUnique(); e.Property(x => x.Slug).HasMaxLength(120); e.Property(x => x.Title).HasMaxLength(200); e.Property(x => x.Summary).HasMaxLength(1000); });
        b.Entity<PageSection>(e =>
        {
            e.HasIndex(x => new { x.PageId, x.Key }).IsUnique(); e.Property(x => x.Key).HasMaxLength(80); e.Property(x => x.Title).HasMaxLength(200); e.Property(x => x.Subtitle).HasMaxLength(500);
            e.HasOne(x => x.Page).WithMany(p => p.Sections).HasForeignKey(x => x.PageId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.MediaFile).WithMany().HasForeignKey(x => x.MediaFileId).OnDelete(DeleteBehavior.Restrict);
        });

        b.Entity<Destination>(e =>
        {
            e.HasIndex(x => x.Country).IsUnique(); e.HasIndex(x => x.Slug).IsUnique();
            e.Property(x => x.Slug).HasMaxLength(80); e.Property(x => x.Name).HasMaxLength(150); e.Property(x => x.Tagline).HasMaxLength(200); e.Property(x => x.Summary).HasMaxLength(1000); e.Property(x => x.ThemeColor).HasMaxLength(7);
            e.HasOne(x => x.HeroMedia).WithMany().HasForeignKey(x => x.HeroMediaId).OnDelete(DeleteBehavior.Restrict);
            // Hard guarantee at database level: only the three allowed countries can exist.
            e.ToTable(t => t.HasCheckConstraint("CK_Destinations_Country", "[Country] IN ('UK','Australia','Japan')"));
        });
        b.Entity<DestinationSection>(e =>
        {
            e.HasIndex(x => new { x.DestinationId, x.Key }).IsUnique(); e.Property(x => x.Key).HasMaxLength(80); e.Property(x => x.Title).HasMaxLength(200); e.Property(x => x.OfficialSourceUrl).HasMaxLength(500);
            e.HasOne(x => x.Destination).WithMany(d => d.Sections).HasForeignKey(x => x.DestinationId).OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<Service>(e =>
        {
            e.HasIndex(x => x.Slug).IsUnique(); e.Property(x => x.Slug).HasMaxLength(150); e.Property(x => x.Title).HasMaxLength(150); e.Property(x => x.Summary).HasMaxLength(600); e.Property(x => x.Icon).HasMaxLength(40);
            e.HasOne(x => x.ImageMedia).WithMany().HasForeignKey(x => x.ImageMediaId).OnDelete(DeleteBehavior.Restrict);
        });

        b.Entity<Faq>(e =>
        {
            e.HasIndex(x => new { x.Status, x.Category, x.SortOrder }); e.Property(x => x.Category).HasMaxLength(80); e.Property(x => x.Question).HasMaxLength(400);
            e.HasOne(x => x.Destination).WithMany(d => d.Faqs).HasForeignKey(x => x.DestinationId).OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<Testimonial>(e =>
        {
            e.HasIndex(x => new { x.ApprovalStatus, x.Status, x.SortOrder }); e.Property(x => x.StudentName).HasMaxLength(120); e.Property(x => x.UniversityName).HasMaxLength(200);
            e.Property(x => x.Feedback).HasMaxLength(3000); e.Property(x => x.ApprovedBy).HasMaxLength(200);
            e.HasOne(x => x.StudentImage).WithMany().HasForeignKey(x => x.StudentImageId).OnDelete(DeleteBehavior.Restrict);
        });

        b.Entity<Statistic>(e => { e.Property(x => x.Label).HasMaxLength(120); e.Property(x => x.Value).HasMaxLength(40); e.Property(x => x.Description).HasMaxLength(300); e.Property(x => x.SourceNote).HasMaxLength(500); e.Property(x => x.VerifiedBy).HasMaxLength(200); });

        b.Entity<BlogCategory>(e => { e.HasIndex(x => x.Slug).IsUnique(); e.Property(x => x.Name).HasMaxLength(80); e.Property(x => x.Slug).HasMaxLength(100); e.Property(x => x.Description).HasMaxLength(400); });
        b.Entity<BlogTag>(e => { e.HasIndex(x => x.Slug).IsUnique(); e.Property(x => x.Name).HasMaxLength(40); e.Property(x => x.Slug).HasMaxLength(60); });
        b.Entity<BlogPost>(e =>
        {
            e.HasIndex(x => x.Slug).IsUnique(); e.HasIndex(x => new { x.Status, x.PublishedAt }); e.HasIndex(x => x.ScheduledAt); e.HasIndex(x => x.LegacySlug);
            e.Property(x => x.Title).HasMaxLength(250); e.Property(x => x.Slug).HasMaxLength(200); e.Property(x => x.Excerpt).HasMaxLength(600); e.Property(x => x.AuthorName).HasMaxLength(120); e.Property(x => x.LegacySlug).HasMaxLength(300);
            e.HasOne(x => x.Category).WithMany(c => c.Posts).HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.FeaturedImage).WithMany().HasForeignKey(x => x.FeaturedImageId).OnDelete(DeleteBehavior.Restrict);
        });
        b.Entity<BlogPostTag>(e =>
        {
            e.HasKey(x => new { x.BlogPostId, x.BlogTagId });
            e.HasOne(x => x.BlogPost).WithMany(p => p.PostTags).HasForeignKey(x => x.BlogPostId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.BlogTag).WithMany(t => t.PostTags).HasForeignKey(x => x.BlogTagId).OnDelete(DeleteBehavior.Cascade);
        });
        b.Entity<BlogImage>(e =>
        {
            e.Property(x => x.Caption).HasMaxLength(300);
            e.HasOne(x => x.BlogPost).WithMany(p => p.Images).HasForeignKey(x => x.BlogPostId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.MediaFile).WithMany().HasForeignKey(x => x.MediaFileId).OnDelete(DeleteBehavior.Restrict);
        });

        b.Entity<SeoMetadata>(e =>
        {
            e.HasIndex(x => new { x.EntityType, x.EntityId }).IsUnique(); e.Property(x => x.EntityType).HasMaxLength(40); e.Property(x => x.Title).HasMaxLength(120);
            e.Property(x => x.Description).HasMaxLength(320); e.Property(x => x.CanonicalUrl).HasMaxLength(500);
            e.HasOne(x => x.OgImage).WithMany().HasForeignKey(x => x.OgImageId).OnDelete(DeleteBehavior.Restrict);
        });
        b.Entity<Redirect>(e => { e.HasIndex(x => x.FromPath).IsUnique(); e.Property(x => x.FromPath).HasMaxLength(400); e.Property(x => x.ToPath).HasMaxLength(500); });

        b.Entity<University>(e =>
        {
            e.HasIndex(x => x.Slug).IsUnique(); e.HasIndex(x => new { x.Country, x.Status }); e.HasIndex(x => x.IsFeatured); e.HasIndex(x => x.Name);
            e.Property(x => x.Name).HasMaxLength(200); e.Property(x => x.Slug).HasMaxLength(200); e.Property(x => x.City).HasMaxLength(100); e.Property(x => x.Region).HasMaxLength(100);
            e.Property(x => x.LocationText).HasMaxLength(1000); e.Property(x => x.WebsiteUrl).HasMaxLength(500); e.Property(x => x.PartnershipSource).HasMaxLength(200); e.Property(x => x.LegacyUrl).HasMaxLength(500);
            e.HasOne(x => x.LogoMedia).WithMany().HasForeignKey(x => x.LogoMediaId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.CoverMedia).WithMany().HasForeignKey(x => x.CoverMediaId).OnDelete(DeleteBehavior.Restrict);
            e.ToTable(t => t.HasCheckConstraint("CK_Universities_Country", "[Country] IN ('UK','Australia','Japan')"));
        });
        b.Entity<UniversityCourse>(e =>
        {
            e.HasIndex(x => new { x.UniversityId, x.Level }); e.HasIndex(x => x.Subject); e.HasIndex(x => x.Status);
            e.Property(x => x.Name).HasMaxLength(250); e.Property(x => x.Subject).HasMaxLength(120); e.Property(x => x.Duration).HasMaxLength(80); e.Property(x => x.Currency).HasMaxLength(3);
            e.Property(x => x.TuitionNote).HasMaxLength(500); e.Property(x => x.EntryRequirements).HasMaxLength(4000); e.Property(x => x.EnglishRequirements).HasMaxLength(2000);
            e.Property(x => x.ApplicationInfo).HasMaxLength(4000); e.Property(x => x.Intakes).HasMaxLength(200);
            e.HasOne(x => x.University).WithMany(u => u.Courses).HasForeignKey(x => x.UniversityId).OnDelete(DeleteBehavior.Cascade);
        });
        b.Entity<UniversityScholarship>(e =>
        {
            e.Property(x => x.Name).HasMaxLength(250); e.Property(x => x.Currency).HasMaxLength(3); e.Property(x => x.Eligibility).HasMaxLength(2000); e.Property(x => x.InfoUrl).HasMaxLength(500);
            e.HasOne(x => x.University).WithMany(u => u.Scholarships).HasForeignKey(x => x.UniversityId).OnDelete(DeleteBehavior.Cascade);
        });
        b.Entity<UniversityMedia>(e =>
        {
            e.Property(x => x.Caption).HasMaxLength(300);
            e.HasOne(x => x.University).WithMany(u => u.Media).HasForeignKey(x => x.UniversityId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.MediaFile).WithMany().HasForeignKey(x => x.MediaFileId).OnDelete(DeleteBehavior.Restrict);
        });

        b.Entity<StudentEnquiry>(e =>
        {
            e.HasIndex(x => x.ReferenceNumber).IsUnique(); e.HasIndex(x => new { x.Status, x.CreatedAt }); e.HasIndex(x => x.PreferredCountry); e.HasIndex(x => x.Email); e.HasIndex(x => new { x.DedupeHash, x.CreatedAt });
            e.HasIndex(x => x.AssignedToUserId);
            e.Property(x => x.ReferenceNumber).HasMaxLength(30); e.Property(x => x.FullName).HasMaxLength(120); e.Property(x => x.Email).HasMaxLength(200); e.Property(x => x.Phone).HasMaxLength(30);
            e.Property(x => x.PreferredSubject).HasMaxLength(120); e.Property(x => x.AcademicQualification).HasMaxLength(200); e.Property(x => x.EnglishTestScore).HasMaxLength(30);
            e.Property(x => x.PreferredIntake).HasMaxLength(60); e.Property(x => x.Message).HasMaxLength(3000); e.Property(x => x.Source).HasMaxLength(30);
            e.Property(x => x.IpHash).HasMaxLength(64); e.Property(x => x.UserAgent).HasMaxLength(300); e.Property(x => x.DedupeHash).HasMaxLength(64);
            e.HasOne(x => x.University).WithMany().HasForeignKey(x => x.UniversityId).OnDelete(DeleteBehavior.SetNull);
            e.HasOne(x => x.AssignedToUser).WithMany().HasForeignKey(x => x.AssignedToUserId).OnDelete(DeleteBehavior.SetNull);
            e.ToTable(t => t.HasCheckConstraint("CK_StudentEnquiries_Country", "[PreferredCountry] IN ('UK','Australia','Japan')"));
        });
        b.Entity<ConsultationBooking>(e =>
        {
            e.HasIndex(x => x.ReferenceNumber).IsUnique(); e.HasIndex(x => new { x.Status, x.CreatedAt }); e.HasIndex(x => new { x.DedupeHash, x.CreatedAt }); e.HasIndex(x => x.EnquiryId); e.HasIndex(x => x.AssignedToUserId);
            e.Property(x => x.ReferenceNumber).HasMaxLength(30); e.Property(x => x.FullName).HasMaxLength(120); e.Property(x => x.Email).HasMaxLength(200); e.Property(x => x.Phone).HasMaxLength(30);
            e.Property(x => x.PreferredTimeSlot).HasMaxLength(40); e.Property(x => x.CancellationReason).HasMaxLength(500); e.Property(x => x.Message).HasMaxLength(3000);
            e.Property(x => x.IpHash).HasMaxLength(64); e.Property(x => x.DedupeHash).HasMaxLength(64);
            e.HasOne(x => x.Enquiry).WithMany().HasForeignKey(x => x.EnquiryId).OnDelete(DeleteBehavior.SetNull);
            e.HasOne(x => x.AssignedToUser).WithMany().HasForeignKey(x => x.AssignedToUserId).OnDelete(DeleteBehavior.SetNull);
            e.ToTable(t => t.HasCheckConstraint("CK_ConsultationBookings_Country", "[PreferredCountry] IN ('UK','Australia','Japan')"));
        });
        b.Entity<ContactMessage>(e =>
        {
            e.HasIndex(x => new { x.Status, x.CreatedAt }); e.HasIndex(x => new { x.DedupeHash, x.CreatedAt });
            e.Property(x => x.Name).HasMaxLength(120); e.Property(x => x.Email).HasMaxLength(200); e.Property(x => x.Phone).HasMaxLength(30); e.Property(x => x.Subject).HasMaxLength(150);
            e.Property(x => x.Message).HasMaxLength(4000); e.Property(x => x.RepliedBy).HasMaxLength(200); e.Property(x => x.IpHash).HasMaxLength(64); e.Property(x => x.DedupeHash).HasMaxLength(64);
        });
        b.Entity<EnquiryNote>(e =>
        {
            e.Property(x => x.Note).HasMaxLength(4000); e.Property(x => x.AuthorName).HasMaxLength(200);
            e.HasIndex(x => x.EnquiryId); e.HasIndex(x => x.ConsultationBookingId); e.HasIndex(x => x.ContactMessageId);
            e.HasOne(x => x.Enquiry).WithMany(n => n.Notes).HasForeignKey(x => x.EnquiryId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.ConsultationBooking).WithMany(n => n.Notes).HasForeignKey(x => x.ConsultationBookingId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.ContactMessage).WithMany(n => n.Notes).HasForeignKey(x => x.ContactMessageId).OnDelete(DeleteBehavior.Cascade);
            e.ToTable(t => t.HasCheckConstraint("CK_EnquiryNotes_OneParent",
                "(CASE WHEN [EnquiryId] IS NULL THEN 0 ELSE 1 END + CASE WHEN [ConsultationBookingId] IS NULL THEN 0 ELSE 1 END + CASE WHEN [ContactMessageId] IS NULL THEN 0 ELSE 1 END) = 1"));
        });
        b.Entity<EnquiryStatusHistory>(e =>
        {
            e.HasIndex(x => new { x.EnquiryId, x.CreatedAt }); e.Property(x => x.ChangedByName).HasMaxLength(200); e.Property(x => x.Comment).HasMaxLength(1000);
            e.HasOne(x => x.Enquiry).WithMany(n => n.StatusHistory).HasForeignKey(x => x.EnquiryId).OnDelete(DeleteBehavior.Cascade);
        });
        b.Entity<EmailOutbox>(e =>
        {
            e.HasIndex(x => new { x.Status, x.NextAttemptAt }); e.Property(x => x.ToEmail).HasMaxLength(200); e.Property(x => x.ToName).HasMaxLength(200); e.Property(x => x.Subject).HasMaxLength(300);
            e.Property(x => x.Kind).HasMaxLength(60); e.Property(x => x.LastError).HasMaxLength(1000); e.Property(x => x.ProviderResponse).HasMaxLength(500);
        });
    }
}

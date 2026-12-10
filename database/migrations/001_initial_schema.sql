IF OBJECT_ID(N'[__EFMigrationsHistory]') IS NULL
BEGIN
    CREATE TABLE [__EFMigrationsHistory] (
        [MigrationId] nvarchar(150) NOT NULL,
        [ProductVersion] nvarchar(32) NOT NULL,
        CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
    );
END;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [AspNetRoles] (
        [Id] uniqueidentifier NOT NULL,
        [Name] nvarchar(256) NULL,
        [NormalizedName] nvarchar(256) NULL,
        [ConcurrencyStamp] nvarchar(max) NULL,
        CONSTRAINT [PK_AspNetRoles] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [AspNetUsers] (
        [Id] uniqueidentifier NOT NULL,
        [FullName] nvarchar(120) NOT NULL,
        [IsActive] bit NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [LastLoginAt] datetime2 NULL,
        [CreatedBy] nvarchar(200) NULL,
        [UserName] nvarchar(256) NULL,
        [NormalizedUserName] nvarchar(256) NULL,
        [Email] nvarchar(256) NULL,
        [NormalizedEmail] nvarchar(256) NULL,
        [EmailConfirmed] bit NOT NULL,
        [PasswordHash] nvarchar(max) NULL,
        [SecurityStamp] nvarchar(max) NULL,
        [ConcurrencyStamp] nvarchar(max) NULL,
        [PhoneNumber] nvarchar(max) NULL,
        [PhoneNumberConfirmed] bit NOT NULL,
        [TwoFactorEnabled] bit NOT NULL,
        [LockoutEnd] datetimeoffset NULL,
        [LockoutEnabled] bit NOT NULL,
        [AccessFailedCount] int NOT NULL,
        CONSTRAINT [PK_AspNetUsers] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [AuditLogs] (
        [Id] bigint NOT NULL IDENTITY,
        [CreatedAt] datetime2 NOT NULL,
        [UserId] uniqueidentifier NULL,
        [UserEmail] nvarchar(200) NULL,
        [Action] nvarchar(40) NOT NULL,
        [EntityType] nvarchar(80) NOT NULL,
        [EntityId] nvarchar(40) NULL,
        [Changes] nvarchar(max) NULL,
        [IpAddress] nvarchar(64) NULL,
        CONSTRAINT [PK_AuditLogs] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [BlogCategories] (
        [Id] int NOT NULL IDENTITY,
        [Name] nvarchar(80) NOT NULL,
        [Slug] nvarchar(100) NOT NULL,
        [Description] nvarchar(400) NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [UpdatedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_BlogCategories] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [BlogTags] (
        [Id] int NOT NULL IDENTITY,
        [Name] nvarchar(40) NOT NULL,
        [Slug] nvarchar(60) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [UpdatedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_BlogTags] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [ContactMessages] (
        [Id] int NOT NULL IDENTITY,
        [Name] nvarchar(120) NOT NULL,
        [Email] nvarchar(200) NOT NULL,
        [Phone] nvarchar(30) NULL,
        [Subject] nvarchar(150) NULL,
        [Message] nvarchar(4000) NOT NULL,
        [Status] nvarchar(20) NOT NULL,
        [IsRead] bit NOT NULL,
        [IsReplied] bit NOT NULL,
        [RepliedAt] datetime2 NULL,
        [RepliedBy] nvarchar(200) NULL,
        [PrivacyConsent] bit NOT NULL,
        [IpHash] nvarchar(64) NULL,
        [DedupeHash] nvarchar(64) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [UpdatedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_ContactMessages] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [EmailOutbox] (
        [Id] int NOT NULL IDENTITY,
        [ToEmail] nvarchar(200) NOT NULL,
        [ToName] nvarchar(200) NULL,
        [Subject] nvarchar(300) NOT NULL,
        [HtmlBody] nvarchar(max) NOT NULL,
        [TextBody] nvarchar(max) NULL,
        [Kind] nvarchar(60) NOT NULL,
        [Status] nvarchar(20) NOT NULL,
        [Attempts] int NOT NULL,
        [NextAttemptAt] datetime2 NULL,
        [SentAt] datetime2 NULL,
        [LastError] nvarchar(1000) NULL,
        [ProviderResponse] nvarchar(500) NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [UpdatedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_EmailOutbox] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [MediaFiles] (
        [Id] int NOT NULL IDENTITY,
        [StoredFileName] nvarchar(120) NOT NULL,
        [OriginalFileName] nvarchar(200) NOT NULL,
        [ContentType] nvarchar(60) NOT NULL,
        [SizeBytes] bigint NOT NULL,
        [Width] int NULL,
        [Height] int NULL,
        [AltText] nvarchar(300) NULL,
        [StoragePath] nvarchar(300) NOT NULL,
        [ThumbnailPath] nvarchar(300) NULL,
        [Sha256] nvarchar(64) NOT NULL,
        [Folder] nvarchar(120) NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [UpdatedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_MediaFiles] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [Pages] (
        [Id] int NOT NULL IDENTITY,
        [Slug] nvarchar(120) NOT NULL,
        [Title] nvarchar(200) NOT NULL,
        [Summary] nvarchar(1000) NULL,
        [HtmlContent] nvarchar(max) NULL,
        [Status] nvarchar(20) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [UpdatedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_Pages] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [Redirects] (
        [Id] int NOT NULL IDENTITY,
        [FromPath] nvarchar(400) NOT NULL,
        [ToPath] nvarchar(500) NOT NULL,
        [StatusCode] int NOT NULL,
        [IsActive] bit NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [UpdatedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_Redirects] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [SiteSettings] (
        [Id] int NOT NULL IDENTITY,
        [Key] nvarchar(100) NOT NULL,
        [Value] nvarchar(2000) NULL,
        [Group] nvarchar(40) NOT NULL,
        [IsPublic] bit NOT NULL,
        [Description] nvarchar(300) NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [UpdatedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_SiteSettings] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [Statistics] (
        [Id] int NOT NULL IDENTITY,
        [Label] nvarchar(120) NOT NULL,
        [Value] nvarchar(40) NOT NULL,
        [Description] nvarchar(300) NULL,
        [SourceNote] nvarchar(500) NULL,
        [IsVerified] bit NOT NULL,
        [VerifiedAt] datetime2 NULL,
        [VerifiedBy] nvarchar(200) NULL,
        [Status] nvarchar(20) NOT NULL,
        [SortOrder] int NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [UpdatedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_Statistics] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [AspNetRoleClaims] (
        [Id] int NOT NULL IDENTITY,
        [RoleId] uniqueidentifier NOT NULL,
        [ClaimType] nvarchar(max) NULL,
        [ClaimValue] nvarchar(max) NULL,
        CONSTRAINT [PK_AspNetRoleClaims] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_AspNetRoleClaims_AspNetRoles_RoleId] FOREIGN KEY ([RoleId]) REFERENCES [AspNetRoles] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [AspNetUserClaims] (
        [Id] int NOT NULL IDENTITY,
        [UserId] uniqueidentifier NOT NULL,
        [ClaimType] nvarchar(max) NULL,
        [ClaimValue] nvarchar(max) NULL,
        CONSTRAINT [PK_AspNetUserClaims] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_AspNetUserClaims_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [AspNetUsers] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [AspNetUserLogins] (
        [LoginProvider] nvarchar(450) NOT NULL,
        [ProviderKey] nvarchar(450) NOT NULL,
        [ProviderDisplayName] nvarchar(max) NULL,
        [UserId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_AspNetUserLogins] PRIMARY KEY ([LoginProvider], [ProviderKey]),
        CONSTRAINT [FK_AspNetUserLogins_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [AspNetUsers] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [AspNetUserRoles] (
        [UserId] uniqueidentifier NOT NULL,
        [RoleId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_AspNetUserRoles] PRIMARY KEY ([UserId], [RoleId]),
        CONSTRAINT [FK_AspNetUserRoles_AspNetRoles_RoleId] FOREIGN KEY ([RoleId]) REFERENCES [AspNetRoles] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_AspNetUserRoles_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [AspNetUsers] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [AspNetUserTokens] (
        [UserId] uniqueidentifier NOT NULL,
        [LoginProvider] nvarchar(450) NOT NULL,
        [Name] nvarchar(450) NOT NULL,
        [Value] nvarchar(max) NULL,
        CONSTRAINT [PK_AspNetUserTokens] PRIMARY KEY ([UserId], [LoginProvider], [Name]),
        CONSTRAINT [FK_AspNetUserTokens_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [AspNetUsers] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [RefreshTokens] (
        [Id] bigint NOT NULL IDENTITY,
        [UserId] uniqueidentifier NOT NULL,
        [TokenHash] nvarchar(64) NOT NULL,
        [FamilyId] uniqueidentifier NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [ExpiresAt] datetime2 NOT NULL,
        [CreatedByIp] nvarchar(64) NULL,
        [UserAgent] nvarchar(300) NULL,
        [RevokedAt] datetime2 NULL,
        [RevokedReason] nvarchar(40) NULL,
        [ReplacedByTokenHash] nvarchar(64) NULL,
        CONSTRAINT [PK_RefreshTokens] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_RefreshTokens_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [AspNetUsers] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [BlogPosts] (
        [Id] int NOT NULL IDENTITY,
        [Title] nvarchar(250) NOT NULL,
        [Slug] nvarchar(200) NOT NULL,
        [Excerpt] nvarchar(600) NULL,
        [ContentHtml] nvarchar(max) NOT NULL,
        [FeaturedImageId] int NULL,
        [CategoryId] int NULL,
        [Country] nvarchar(20) NULL,
        [AuthorName] nvarchar(120) NULL,
        [Status] nvarchar(20) NOT NULL,
        [PublishedAt] datetime2 NULL,
        [ScheduledAt] datetime2 NULL,
        [IsFeatured] bit NOT NULL,
        [LegacySlug] nvarchar(300) NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [UpdatedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_BlogPosts] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_BlogPosts_BlogCategories_CategoryId] FOREIGN KEY ([CategoryId]) REFERENCES [BlogCategories] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_BlogPosts_MediaFiles_FeaturedImageId] FOREIGN KEY ([FeaturedImageId]) REFERENCES [MediaFiles] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [Destinations] (
        [Id] int NOT NULL IDENTITY,
        [Country] nvarchar(20) NOT NULL,
        [Slug] nvarchar(80) NOT NULL,
        [Name] nvarchar(150) NOT NULL,
        [Tagline] nvarchar(200) NULL,
        [Summary] nvarchar(1000) NULL,
        [ThemeColor] nvarchar(7) NULL,
        [HeroMediaId] int NULL,
        [Status] nvarchar(20) NOT NULL,
        [SortOrder] int NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [UpdatedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_Destinations] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_Destinations_Country] CHECK ([Country] IN ('UK','Australia','Japan')),
        CONSTRAINT [FK_Destinations_MediaFiles_HeroMediaId] FOREIGN KEY ([HeroMediaId]) REFERENCES [MediaFiles] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [SeoMetadata] (
        [Id] int NOT NULL IDENTITY,
        [EntityType] nvarchar(40) NOT NULL,
        [EntityId] int NOT NULL,
        [Title] nvarchar(120) NULL,
        [Description] nvarchar(320) NULL,
        [CanonicalUrl] nvarchar(500) NULL,
        [OgImageId] int NULL,
        [NoIndex] bit NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [UpdatedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_SeoMetadata] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_SeoMetadata_MediaFiles_OgImageId] FOREIGN KEY ([OgImageId]) REFERENCES [MediaFiles] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [Services] (
        [Id] int NOT NULL IDENTITY,
        [Slug] nvarchar(150) NOT NULL,
        [Title] nvarchar(150) NOT NULL,
        [Summary] nvarchar(600) NULL,
        [DescriptionHtml] nvarchar(max) NULL,
        [Icon] nvarchar(40) NULL,
        [Offerings] nvarchar(max) NOT NULL,
        [ImageMediaId] int NULL,
        [SortOrder] int NOT NULL,
        [Status] nvarchar(20) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [UpdatedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_Services] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Services_MediaFiles_ImageMediaId] FOREIGN KEY ([ImageMediaId]) REFERENCES [MediaFiles] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [Testimonials] (
        [Id] int NOT NULL IDENTITY,
        [StudentName] nvarchar(120) NOT NULL,
        [UniversityName] nvarchar(200) NULL,
        [Country] nvarchar(20) NULL,
        [Feedback] nvarchar(3000) NOT NULL,
        [StudentImageId] int NULL,
        [ApprovalStatus] nvarchar(20) NOT NULL,
        [ApprovedAt] datetime2 NULL,
        [ApprovedBy] nvarchar(200) NULL,
        [IsFeatured] bit NOT NULL,
        [Status] nvarchar(20) NOT NULL,
        [SortOrder] int NOT NULL,
        [LegacyDate] date NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [UpdatedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_Testimonials] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Testimonials_MediaFiles_StudentImageId] FOREIGN KEY ([StudentImageId]) REFERENCES [MediaFiles] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [Universities] (
        [Id] int NOT NULL IDENTITY,
        [Name] nvarchar(200) NOT NULL,
        [Slug] nvarchar(200) NOT NULL,
        [Country] nvarchar(20) NOT NULL,
        [Type] nvarchar(40) NOT NULL,
        [City] nvarchar(100) NULL,
        [Region] nvarchar(100) NULL,
        [LocationText] nvarchar(1000) NULL,
        [WebsiteUrl] nvarchar(500) NULL,
        [DescriptionHtml] nvarchar(max) NULL,
        [TuitionInfoHtml] nvarchar(max) NULL,
        [AdmissionRequirementsHtml] nvarchar(max) NULL,
        [ScholarshipSummaryHtml] nvarchar(max) NULL,
        [LogoMediaId] int NULL,
        [CoverMediaId] int NULL,
        [Status] nvarchar(20) NOT NULL,
        [IsFeatured] bit NOT NULL,
        [SortOrder] int NOT NULL,
        [PartnershipSource] nvarchar(200) NULL,
        [LegacyUrl] nvarchar(500) NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [UpdatedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_Universities] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_Universities_Country] CHECK ([Country] IN ('UK','Australia','Japan')),
        CONSTRAINT [FK_Universities_MediaFiles_CoverMediaId] FOREIGN KEY ([CoverMediaId]) REFERENCES [MediaFiles] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Universities_MediaFiles_LogoMediaId] FOREIGN KEY ([LogoMediaId]) REFERENCES [MediaFiles] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [PageSections] (
        [Id] int NOT NULL IDENTITY,
        [PageId] int NOT NULL,
        [Key] nvarchar(80) NOT NULL,
        [Title] nvarchar(200) NULL,
        [Subtitle] nvarchar(500) NULL,
        [BodyHtml] nvarchar(max) NULL,
        [DataJson] nvarchar(max) NULL,
        [MediaFileId] int NULL,
        [SortOrder] int NOT NULL,
        [IsVisible] bit NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [UpdatedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_PageSections] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_PageSections_MediaFiles_MediaFileId] FOREIGN KEY ([MediaFileId]) REFERENCES [MediaFiles] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_PageSections_Pages_PageId] FOREIGN KEY ([PageId]) REFERENCES [Pages] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [BlogImages] (
        [Id] int NOT NULL IDENTITY,
        [BlogPostId] int NOT NULL,
        [MediaFileId] int NOT NULL,
        [Caption] nvarchar(300) NULL,
        [SortOrder] int NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [UpdatedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_BlogImages] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_BlogImages_BlogPosts_BlogPostId] FOREIGN KEY ([BlogPostId]) REFERENCES [BlogPosts] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_BlogImages_MediaFiles_MediaFileId] FOREIGN KEY ([MediaFileId]) REFERENCES [MediaFiles] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [BlogPostTags] (
        [BlogPostId] int NOT NULL,
        [BlogTagId] int NOT NULL,
        CONSTRAINT [PK_BlogPostTags] PRIMARY KEY ([BlogPostId], [BlogTagId]),
        CONSTRAINT [FK_BlogPostTags_BlogPosts_BlogPostId] FOREIGN KEY ([BlogPostId]) REFERENCES [BlogPosts] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_BlogPostTags_BlogTags_BlogTagId] FOREIGN KEY ([BlogTagId]) REFERENCES [BlogTags] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [DestinationSections] (
        [Id] int NOT NULL IDENTITY,
        [DestinationId] int NOT NULL,
        [Key] nvarchar(80) NOT NULL,
        [Title] nvarchar(200) NOT NULL,
        [ContentHtml] nvarchar(max) NULL,
        [SortOrder] int NOT NULL,
        [IsVisible] bit NOT NULL,
        [OfficialSourceUrl] nvarchar(500) NULL,
        [LastVerifiedOn] date NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [UpdatedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_DestinationSections] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_DestinationSections_Destinations_DestinationId] FOREIGN KEY ([DestinationId]) REFERENCES [Destinations] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [Faqs] (
        [Id] int NOT NULL IDENTITY,
        [Category] nvarchar(80) NOT NULL,
        [Question] nvarchar(400) NOT NULL,
        [AnswerHtml] nvarchar(max) NOT NULL,
        [SortOrder] int NOT NULL,
        [Status] nvarchar(20) NOT NULL,
        [DestinationId] int NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [UpdatedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_Faqs] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Faqs_Destinations_DestinationId] FOREIGN KEY ([DestinationId]) REFERENCES [Destinations] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [StudentEnquiries] (
        [Id] int NOT NULL IDENTITY,
        [ReferenceNumber] nvarchar(30) NOT NULL,
        [FullName] nvarchar(120) NOT NULL,
        [Email] nvarchar(200) NOT NULL,
        [Phone] nvarchar(30) NOT NULL,
        [PreferredCountry] nvarchar(20) NOT NULL,
        [StudyLevel] nvarchar(30) NOT NULL,
        [PreferredSubject] nvarchar(120) NULL,
        [AcademicQualification] nvarchar(200) NULL,
        [EnglishTestStatus] nvarchar(20) NOT NULL,
        [EnglishTestScore] nvarchar(30) NULL,
        [PreferredIntake] nvarchar(60) NULL,
        [Message] nvarchar(3000) NULL,
        [UniversityId] int NULL,
        [PrivacyConsent] bit NOT NULL,
        [ConsentAt] datetime2 NOT NULL,
        [Status] nvarchar(30) NOT NULL,
        [AssignedToUserId] uniqueidentifier NULL,
        [Source] nvarchar(30) NOT NULL,
        [IpHash] nvarchar(64) NULL,
        [UserAgent] nvarchar(300) NULL,
        [DedupeHash] nvarchar(64) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [UpdatedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_StudentEnquiries] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_StudentEnquiries_Country] CHECK ([PreferredCountry] IN ('UK','Australia','Japan')),
        CONSTRAINT [FK_StudentEnquiries_AspNetUsers_AssignedToUserId] FOREIGN KEY ([AssignedToUserId]) REFERENCES [AspNetUsers] ([Id]) ON DELETE SET NULL,
        CONSTRAINT [FK_StudentEnquiries_Universities_UniversityId] FOREIGN KEY ([UniversityId]) REFERENCES [Universities] ([Id]) ON DELETE SET NULL
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [UniversityCourses] (
        [Id] int NOT NULL IDENTITY,
        [UniversityId] int NOT NULL,
        [Name] nvarchar(250) NOT NULL,
        [Level] nvarchar(30) NOT NULL,
        [Subject] nvarchar(120) NOT NULL,
        [Duration] nvarchar(80) NULL,
        [TuitionFee] decimal(18,2) NULL,
        [Currency] nvarchar(3) NULL,
        [TuitionNote] nvarchar(500) NULL,
        [EntryRequirements] nvarchar(4000) NULL,
        [EnglishRequirements] nvarchar(2000) NULL,
        [ApplicationInfo] nvarchar(4000) NULL,
        [Intakes] nvarchar(200) NULL,
        [Status] nvarchar(20) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [UpdatedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_UniversityCourses] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_UniversityCourses_Universities_UniversityId] FOREIGN KEY ([UniversityId]) REFERENCES [Universities] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [UniversityMedia] (
        [Id] int NOT NULL IDENTITY,
        [UniversityId] int NOT NULL,
        [MediaFileId] int NOT NULL,
        [Caption] nvarchar(300) NULL,
        [SortOrder] int NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [UpdatedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_UniversityMedia] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_UniversityMedia_MediaFiles_MediaFileId] FOREIGN KEY ([MediaFileId]) REFERENCES [MediaFiles] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_UniversityMedia_Universities_UniversityId] FOREIGN KEY ([UniversityId]) REFERENCES [Universities] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [UniversityScholarships] (
        [Id] int NOT NULL IDENTITY,
        [UniversityId] int NOT NULL,
        [Name] nvarchar(250) NOT NULL,
        [DescriptionHtml] nvarchar(max) NULL,
        [Amount] decimal(18,2) NULL,
        [Currency] nvarchar(3) NULL,
        [Eligibility] nvarchar(2000) NULL,
        [Deadline] date NULL,
        [InfoUrl] nvarchar(500) NULL,
        [Status] nvarchar(20) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [UpdatedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_UniversityScholarships] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_UniversityScholarships_Universities_UniversityId] FOREIGN KEY ([UniversityId]) REFERENCES [Universities] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [ConsultationBookings] (
        [Id] int NOT NULL IDENTITY,
        [ReferenceNumber] nvarchar(30) NOT NULL,
        [EnquiryId] int NULL,
        [FullName] nvarchar(120) NOT NULL,
        [Email] nvarchar(200) NOT NULL,
        [Phone] nvarchar(30) NOT NULL,
        [PreferredCountry] nvarchar(20) NOT NULL,
        [Mode] nvarchar(20) NOT NULL,
        [PreferredDate] date NULL,
        [PreferredTimeSlot] nvarchar(40) NULL,
        [ScheduledAtUtc] datetime2 NULL,
        [Status] nvarchar(30) NOT NULL,
        [AssignedToUserId] uniqueidentifier NULL,
        [CancellationReason] nvarchar(500) NULL,
        [Message] nvarchar(3000) NULL,
        [PrivacyConsent] bit NOT NULL,
        [IpHash] nvarchar(64) NULL,
        [DedupeHash] nvarchar(64) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [UpdatedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_ConsultationBookings] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_ConsultationBookings_Country] CHECK ([PreferredCountry] IN ('UK','Australia','Japan')),
        CONSTRAINT [FK_ConsultationBookings_AspNetUsers_AssignedToUserId] FOREIGN KEY ([AssignedToUserId]) REFERENCES [AspNetUsers] ([Id]) ON DELETE SET NULL,
        CONSTRAINT [FK_ConsultationBookings_StudentEnquiries_EnquiryId] FOREIGN KEY ([EnquiryId]) REFERENCES [StudentEnquiries] ([Id]) ON DELETE SET NULL
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [EnquiryStatusHistories] (
        [Id] int NOT NULL IDENTITY,
        [EnquiryId] int NOT NULL,
        [FromStatus] nvarchar(30) NULL,
        [ToStatus] nvarchar(30) NOT NULL,
        [ChangedByUserId] uniqueidentifier NULL,
        [ChangedByName] nvarchar(200) NULL,
        [Comment] nvarchar(1000) NULL,
        [CreatedAt] datetime2 NOT NULL,
        CONSTRAINT [PK_EnquiryStatusHistories] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_EnquiryStatusHistories_StudentEnquiries_EnquiryId] FOREIGN KEY ([EnquiryId]) REFERENCES [StudentEnquiries] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE TABLE [EnquiryNotes] (
        [Id] int NOT NULL IDENTITY,
        [EnquiryId] int NULL,
        [ConsultationBookingId] int NULL,
        [ContactMessageId] int NULL,
        [Note] nvarchar(4000) NOT NULL,
        [AuthorId] uniqueidentifier NULL,
        [AuthorName] nvarchar(200) NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [UpdatedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_EnquiryNotes] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_EnquiryNotes_OneParent] CHECK ((CASE WHEN [EnquiryId] IS NULL THEN 0 ELSE 1 END + CASE WHEN [ConsultationBookingId] IS NULL THEN 0 ELSE 1 END + CASE WHEN [ContactMessageId] IS NULL THEN 0 ELSE 1 END) = 1),
        CONSTRAINT [FK_EnquiryNotes_ConsultationBookings_ConsultationBookingId] FOREIGN KEY ([ConsultationBookingId]) REFERENCES [ConsultationBookings] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_EnquiryNotes_ContactMessages_ContactMessageId] FOREIGN KEY ([ContactMessageId]) REFERENCES [ContactMessages] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_EnquiryNotes_StudentEnquiries_EnquiryId] FOREIGN KEY ([EnquiryId]) REFERENCES [StudentEnquiries] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_AspNetRoleClaims_RoleId] ON [AspNetRoleClaims] ([RoleId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [RoleNameIndex] ON [AspNetRoles] ([NormalizedName]) WHERE [NormalizedName] IS NOT NULL');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_AspNetUserClaims_UserId] ON [AspNetUserClaims] ([UserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_AspNetUserLogins_UserId] ON [AspNetUserLogins] ([UserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_AspNetUserRoles_RoleId] ON [AspNetUserRoles] ([RoleId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [EmailIndex] ON [AspNetUsers] ([NormalizedEmail]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [UserNameIndex] ON [AspNetUsers] ([NormalizedUserName]) WHERE [NormalizedUserName] IS NOT NULL');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_AuditLogs_CreatedAt] ON [AuditLogs] ([CreatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_AuditLogs_EntityType_EntityId] ON [AuditLogs] ([EntityType], [EntityId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_AuditLogs_UserId] ON [AuditLogs] ([UserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_BlogCategories_Slug] ON [BlogCategories] ([Slug]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_BlogImages_BlogPostId] ON [BlogImages] ([BlogPostId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_BlogImages_MediaFileId] ON [BlogImages] ([MediaFileId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_BlogPosts_CategoryId] ON [BlogPosts] ([CategoryId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_BlogPosts_FeaturedImageId] ON [BlogPosts] ([FeaturedImageId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_BlogPosts_LegacySlug] ON [BlogPosts] ([LegacySlug]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_BlogPosts_ScheduledAt] ON [BlogPosts] ([ScheduledAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_BlogPosts_Slug] ON [BlogPosts] ([Slug]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_BlogPosts_Status_PublishedAt] ON [BlogPosts] ([Status], [PublishedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_BlogPostTags_BlogTagId] ON [BlogPostTags] ([BlogTagId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_BlogTags_Slug] ON [BlogTags] ([Slug]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_ConsultationBookings_AssignedToUserId] ON [ConsultationBookings] ([AssignedToUserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_ConsultationBookings_DedupeHash_CreatedAt] ON [ConsultationBookings] ([DedupeHash], [CreatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_ConsultationBookings_EnquiryId] ON [ConsultationBookings] ([EnquiryId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_ConsultationBookings_ReferenceNumber] ON [ConsultationBookings] ([ReferenceNumber]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_ConsultationBookings_Status_CreatedAt] ON [ConsultationBookings] ([Status], [CreatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_ContactMessages_DedupeHash_CreatedAt] ON [ContactMessages] ([DedupeHash], [CreatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_ContactMessages_Status_CreatedAt] ON [ContactMessages] ([Status], [CreatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Destinations_Country] ON [Destinations] ([Country]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_Destinations_HeroMediaId] ON [Destinations] ([HeroMediaId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Destinations_Slug] ON [Destinations] ([Slug]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_DestinationSections_DestinationId_Key] ON [DestinationSections] ([DestinationId], [Key]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_EmailOutbox_Status_NextAttemptAt] ON [EmailOutbox] ([Status], [NextAttemptAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_EnquiryNotes_ConsultationBookingId] ON [EnquiryNotes] ([ConsultationBookingId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_EnquiryNotes_ContactMessageId] ON [EnquiryNotes] ([ContactMessageId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_EnquiryNotes_EnquiryId] ON [EnquiryNotes] ([EnquiryId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_EnquiryStatusHistories_EnquiryId_CreatedAt] ON [EnquiryStatusHistories] ([EnquiryId], [CreatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_Faqs_DestinationId] ON [Faqs] ([DestinationId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_Faqs_Status_Category_SortOrder] ON [Faqs] ([Status], [Category], [SortOrder]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_MediaFiles_CreatedAt] ON [MediaFiles] ([CreatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_MediaFiles_Folder] ON [MediaFiles] ([Folder]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_MediaFiles_StoragePath] ON [MediaFiles] ([StoragePath]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Pages_Slug] ON [Pages] ([Slug]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_PageSections_MediaFileId] ON [PageSections] ([MediaFileId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_PageSections_PageId_Key] ON [PageSections] ([PageId], [Key]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Redirects_FromPath] ON [Redirects] ([FromPath]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_RefreshTokens_FamilyId] ON [RefreshTokens] ([FamilyId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_RefreshTokens_TokenHash] ON [RefreshTokens] ([TokenHash]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_RefreshTokens_UserId] ON [RefreshTokens] ([UserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_SeoMetadata_EntityType_EntityId] ON [SeoMetadata] ([EntityType], [EntityId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_SeoMetadata_OgImageId] ON [SeoMetadata] ([OgImageId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_Services_ImageMediaId] ON [Services] ([ImageMediaId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Services_Slug] ON [Services] ([Slug]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_SiteSettings_Key] ON [SiteSettings] ([Key]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_StudentEnquiries_AssignedToUserId] ON [StudentEnquiries] ([AssignedToUserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_StudentEnquiries_DedupeHash_CreatedAt] ON [StudentEnquiries] ([DedupeHash], [CreatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_StudentEnquiries_Email] ON [StudentEnquiries] ([Email]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_StudentEnquiries_PreferredCountry] ON [StudentEnquiries] ([PreferredCountry]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_StudentEnquiries_ReferenceNumber] ON [StudentEnquiries] ([ReferenceNumber]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_StudentEnquiries_Status_CreatedAt] ON [StudentEnquiries] ([Status], [CreatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_StudentEnquiries_UniversityId] ON [StudentEnquiries] ([UniversityId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_Testimonials_ApprovalStatus_Status_SortOrder] ON [Testimonials] ([ApprovalStatus], [Status], [SortOrder]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_Testimonials_StudentImageId] ON [Testimonials] ([StudentImageId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_Universities_Country_Status] ON [Universities] ([Country], [Status]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_Universities_CoverMediaId] ON [Universities] ([CoverMediaId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_Universities_IsFeatured] ON [Universities] ([IsFeatured]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_Universities_LogoMediaId] ON [Universities] ([LogoMediaId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_Universities_Name] ON [Universities] ([Name]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Universities_Slug] ON [Universities] ([Slug]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_UniversityCourses_Status] ON [UniversityCourses] ([Status]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_UniversityCourses_Subject] ON [UniversityCourses] ([Subject]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_UniversityCourses_UniversityId_Level] ON [UniversityCourses] ([UniversityId], [Level]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_UniversityMedia_MediaFileId] ON [UniversityMedia] ([MediaFileId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_UniversityMedia_UniversityId] ON [UniversityMedia] ([UniversityId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    CREATE INDEX [IX_UniversityScholarships_UniversityId] ON [UniversityScholarships] ([UniversityId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210162549_Initial'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261210162549_Initial', N'10.0.16');
END;

COMMIT;
GO


using EduGate.Domain.Common;
using Microsoft.AspNetCore.Identity;

namespace EduGate.Domain.Entities;

public class ApplicationUser : IdentityUser<Guid>
{
    public string FullName { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }
    public DateTime? LastLoginAt { get; set; }
    public string? CreatedBy { get; set; }
}

public class ApplicationRole : IdentityRole<Guid>
{
    public ApplicationRole() { }
    public ApplicationRole(string name) : base(name) { }
}

/// <summary>Refresh tokens are stored hashed (SHA-256). Rotation: each use revokes the token and issues a new one in the same family.</summary>
public class RefreshToken
{
    public long Id { get; set; }
    public Guid UserId { get; set; }
    public ApplicationUser? User { get; set; }
    public string TokenHash { get; set; } = string.Empty;
    public Guid FamilyId { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime ExpiresAt { get; set; }
    public string? CreatedByIp { get; set; }
    public string? UserAgent { get; set; }
    public DateTime? RevokedAt { get; set; }
    public string? RevokedReason { get; set; }
    public string? ReplacedByTokenHash { get; set; }
    public bool IsActive(DateTime nowUtc) => RevokedAt is null && ExpiresAt > nowUtc;
}

public class AuditLog
{
    public long Id { get; set; }
    public DateTime CreatedAt { get; set; }
    public Guid? UserId { get; set; }
    public string? UserEmail { get; set; }
    public string Action { get; set; } = string.Empty;      // Create | Update | Delete | Login | LoginFailed | ...
    public string EntityType { get; set; } = string.Empty;
    public string? EntityId { get; set; }
    public string? Changes { get; set; }                    // JSON: changed property names (never secrets)
    public string? IpAddress { get; set; }
}

public class MediaFile : BaseEntity, IAuditedEntity
{
    public string StoredFileName { get; set; } = string.Empty;   // random, server-generated
    public string OriginalFileName { get; set; } = string.Empty; // display only, sanitised
    public string ContentType { get; set; } = string.Empty;
    public long SizeBytes { get; set; }
    public int? Width { get; set; }
    public int? Height { get; set; }
    public string? AltText { get; set; }
    public string StoragePath { get; set; } = string.Empty;      // relative key in IFileStorage
    public string? ThumbnailPath { get; set; }
    public string Sha256 { get; set; } = string.Empty;
    public string? Folder { get; set; }
}

public class SiteSetting : BaseEntity, IAuditedEntity
{
    public string Key { get; set; } = string.Empty;
    public string? Value { get; set; }
    public string Group { get; set; } = "General";
    /// <summary>Only IsPublic=true settings are ever returned by the public API.</summary>
    public bool IsPublic { get; set; }
    public string? Description { get; set; }
}

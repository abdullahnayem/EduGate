namespace EduGate.Domain.Common;

/// <summary>Base class for all content / lead entities. Timestamps are always UTC.</summary>
public abstract class BaseEntity
{
    public int Id { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public string? CreatedBy { get; set; }
    public string? UpdatedBy { get; set; }
}

/// <summary>Marks entities that should be written to the audit log when changed.</summary>
public interface IAuditedEntity { }

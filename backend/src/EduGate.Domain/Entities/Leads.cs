using EduGate.Domain.Common;
using EduGate.Domain.Enums;

namespace EduGate.Domain.Entities;

public class StudentEnquiry : BaseEntity, IAuditedEntity
{
    public string ReferenceNumber { get; set; } = string.Empty;   // EG-ENQ-YYYYMMDD-XXXXXX
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public DestinationCountry PreferredCountry { get; set; }
    public DegreeLevel StudyLevel { get; set; }
    public string? PreferredSubject { get; set; }
    public string? AcademicQualification { get; set; }
    public EnglishTestStatus EnglishTestStatus { get; set; }
    public string? EnglishTestScore { get; set; }
    public string? PreferredIntake { get; set; }
    public string? Message { get; set; }
    public int? UniversityId { get; set; }
    public University? University { get; set; }
    public bool PrivacyConsent { get; set; }
    public DateTime ConsentAt { get; set; }
    public EnquiryStatus Status { get; set; } = EnquiryStatus.New;
    public Guid? AssignedToUserId { get; set; }
    public ApplicationUser? AssignedToUser { get; set; }
    public string Source { get; set; } = "Website";
    public string? IpHash { get; set; }
    public string? UserAgent { get; set; }
    public string DedupeHash { get; set; } = string.Empty;
    public List<EnquiryNote> Notes { get; set; } = [];
    public List<EnquiryStatusHistory> StatusHistory { get; set; } = [];
}

public class ConsultationBooking : BaseEntity, IAuditedEntity
{
    public string ReferenceNumber { get; set; } = string.Empty;   // EG-CON-YYYYMMDD-XXXXXX
    public int? EnquiryId { get; set; }
    public StudentEnquiry? Enquiry { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public DestinationCountry PreferredCountry { get; set; }
    public ConsultationMode Mode { get; set; } = ConsultationMode.Online;
    public DateOnly? PreferredDate { get; set; }
    public string? PreferredTimeSlot { get; set; }
    public DateTime? ScheduledAtUtc { get; set; }
    public BookingStatus Status { get; set; } = BookingStatus.Requested;
    public Guid? AssignedToUserId { get; set; }
    public ApplicationUser? AssignedToUser { get; set; }
    public string? CancellationReason { get; set; }
    public string? Message { get; set; }
    public bool PrivacyConsent { get; set; }
    public string? IpHash { get; set; }
    public string DedupeHash { get; set; } = string.Empty;
    public List<EnquiryNote> Notes { get; set; } = [];
}

public class ContactMessage : BaseEntity, IAuditedEntity
{
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string? Subject { get; set; }
    public string Message { get; set; } = string.Empty;
    public ContactMessageStatus Status { get; set; } = ContactMessageStatus.New;
    public bool IsRead { get; set; }
    public bool IsReplied { get; set; }
    public DateTime? RepliedAt { get; set; }
    public string? RepliedBy { get; set; }
    public bool PrivacyConsent { get; set; }
    public string? IpHash { get; set; }
    public string DedupeHash { get; set; } = string.Empty;
    public List<EnquiryNote> Notes { get; set; } = [];
}

/// <summary>Internal staff note attached to exactly one of: enquiry, consultation booking, contact message.</summary>
public class EnquiryNote : BaseEntity
{
    public int? EnquiryId { get; set; }
    public StudentEnquiry? Enquiry { get; set; }
    public int? ConsultationBookingId { get; set; }
    public ConsultationBooking? ConsultationBooking { get; set; }
    public int? ContactMessageId { get; set; }
    public ContactMessage? ContactMessage { get; set; }
    public string Note { get; set; } = string.Empty;
    public Guid? AuthorId { get; set; }
    public string? AuthorName { get; set; }
}

public class EnquiryStatusHistory
{
    public int Id { get; set; }
    public int EnquiryId { get; set; }
    public StudentEnquiry? Enquiry { get; set; }
    public EnquiryStatus? FromStatus { get; set; }
    public EnquiryStatus ToStatus { get; set; }
    public Guid? ChangedByUserId { get; set; }
    public string? ChangedByName { get; set; }
    public string? Comment { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class EmailOutbox : BaseEntity
{
    public string ToEmail { get; set; } = string.Empty;
    public string? ToName { get; set; }
    public string Subject { get; set; } = string.Empty;
    public string HtmlBody { get; set; } = string.Empty;
    public string? TextBody { get; set; }
    public string Kind { get; set; } = string.Empty;
    public EmailStatus Status { get; set; } = EmailStatus.Pending;
    public int Attempts { get; set; }
    public DateTime? NextAttemptAt { get; set; }
    public DateTime? SentAt { get; set; }
    public string? LastError { get; set; }
    public string? ProviderResponse { get; set; }
}

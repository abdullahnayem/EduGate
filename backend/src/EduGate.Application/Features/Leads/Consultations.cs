using EduGate.Application.Abstractions;
using EduGate.Application.Common;
using EduGate.Domain.Entities;
using EduGate.Domain.Enums;
using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace EduGate.Application.Features.Leads;

public sealed record ConsultationCreateRequest(string FullName, string Email, string Phone, DestinationCountry PreferredCountry, DegreeLevel StudyLevel, string? PreferredSubject,
    string? AcademicQualification, EnglishTestStatus EnglishTestStatus, string? EnglishTestScore, string? PreferredIntake, string? Message, bool PrivacyConsent, int? UniversityId,
    ConsultationMode Mode, DateOnly? PreferredDate, string? PreferredTimeSlot, string? Website, long? FormStartedAtMs);

public sealed record BookingListItemDto(int Id, string ReferenceNumber, int? EnquiryId, string FullName, string Email, string Phone, DestinationCountry PreferredCountry, ConsultationMode Mode,
    DateOnly? PreferredDate, string? PreferredTimeSlot, DateTime? ScheduledAtUtc, BookingStatus Status, string? AssignedToName, DateTime CreatedAt);
public sealed record BookingDetailDto(int Id, string ReferenceNumber, int? EnquiryId, string? EnquiryReference, string FullName, string Email, string Phone, DestinationCountry PreferredCountry, ConsultationMode Mode,
    DateOnly? PreferredDate, string? PreferredTimeSlot, DateTime? ScheduledAtUtc, BookingStatus Status, Guid? AssignedToUserId, string? AssignedToName, string? CancellationReason, string? Message,
    DateTime CreatedAt, DateTime UpdatedAt, List<NoteDto> Notes);
public sealed record BookingStatusRequest(BookingStatus Status, DateTime? ScheduledAtUtc, string? Reason, string? Comment);

public class BookingQuery : PagedQuery
{
    public BookingStatus? Status { get; set; }
    public DestinationCountry? Country { get; set; }
    public Guid? AssignedTo { get; set; }
    public DateOnly? From { get; set; }
    public DateOnly? To { get; set; }
}

public sealed class ConsultationCreateValidator : AbstractValidator<ConsultationCreateRequest>
{
    public ConsultationCreateValidator()
    {
        RuleFor(x => x.FullName).ValidName();
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(200);
        RuleFor(x => x.Phone).ValidPhone();
        RuleFor(x => x.PreferredCountry).Must(LeadRules.IsDefinedCountry).WithMessage("Preferred country must be UK, Australia or Japan.");
        RuleFor(x => x.StudyLevel).IsInEnum();
        RuleFor(x => x.EnglishTestStatus).IsInEnum();
        RuleFor(x => x.Mode).IsInEnum();
        RuleFor(x => x.PreferredSubject).MaximumLength(120);
        RuleFor(x => x.AcademicQualification).MaximumLength(200);
        RuleFor(x => x.EnglishTestScore).MaximumLength(30);
        RuleFor(x => x.PreferredIntake).MaximumLength(60);
        RuleFor(x => x.PreferredTimeSlot).MaximumLength(40);
        RuleFor(x => x.Message).MaximumLength(3000);
        RuleFor(x => x.PreferredDate).Must(d => d is null || d.Value >= DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1))).WithMessage("Preferred date cannot be in the past.")
            .Must(d => d is null || d.Value <= DateOnly.FromDateTime(DateTime.UtcNow.AddDays(180))).WithMessage("Preferred date must be within the next 180 days.");
        RuleFor(x => x.PrivacyConsent).Equal(true).WithMessage("You must accept the privacy policy to continue.");
    }
}

public sealed class BookingStatusValidator : AbstractValidator<BookingStatusRequest>
{
    public BookingStatusValidator()
    {
        RuleFor(x => x.Status).IsInEnum();
        RuleFor(x => x.Reason).MaximumLength(500);
        RuleFor(x => x.Comment).MaximumLength(1000);
        RuleFor(x => x.Reason).NotEmpty().When(x => x.Status == BookingStatus.Cancelled).WithMessage("A reason is required to cancel.");
        RuleFor(x => x.ScheduledAtUtc).NotNull().When(x => x.Status is BookingStatus.Confirmed or BookingStatus.Rescheduled).WithMessage("Scheduled date/time is required.");
    }
}

public sealed class ConsultationService(IAppDbContext db, ICurrentUser user, IClock clock, EmailQueue mail, EnquiryService enquiries, StaffDirectory staff, IOptions<SpamOptions> spam)
{
    /// <summary>Creates a booking AND a linked StudentEnquiry so every consultation request is also a tracked lead.</summary>
    public async Task<SubmissionResultDto> CreateAsync(ConsultationCreateRequest r, CancellationToken ct = default)
    {
        var now = clock.UtcNow;
        if (SpamGuard.LooksLikeBot(r.Website, r.FormStartedAtMs, spam.Value.MinFillSeconds, now))
            return new SubmissionResultDto("EG-CON-" + now.ToString("yyyyMMdd") + "-000000", "Thank you. Your consultation request has been received.", false);

        var hash = EnquiryService.Dedupe(r.Email, r.Phone, r.PreferredCountry, "consult|" + r.PreferredDate);
        var since = now.AddHours(-24);
        var dup = await db.ConsultationBookings.AsNoTracking().Where(b => b.DedupeHash == hash && b.CreatedAt >= since).Select(b => b.ReferenceNumber).FirstOrDefaultAsync(ct);
        if (dup is not null) return new SubmissionResultDto(dup, "We already have your consultation request and will confirm your slot shortly.", true);

        var enquiryResult = await enquiries.CreateAsync(new EnquiryCreateRequest(r.FullName, r.Email, r.Phone, r.PreferredCountry, r.StudyLevel, r.PreferredSubject, r.AcademicQualification,
            r.EnglishTestStatus, r.EnglishTestScore, r.PreferredIntake, r.Message, r.PrivacyConsent, r.UniversityId, null, null), "Consultation", ct);
        var enquiryId = await db.StudentEnquiries.Where(e => e.ReferenceNumber == enquiryResult.ReferenceNumber).Select(e => (int?)e.Id).FirstOrDefaultAsync(ct);

        var b = new ConsultationBooking
        {
            ReferenceNumber = RefNumber.New("EG-CON", now), EnquiryId = enquiryId, FullName = r.FullName.Trim(), Email = r.Email.Trim().ToLowerInvariant(), Phone = r.Phone.Trim(),
            PreferredCountry = r.PreferredCountry, Mode = r.Mode, PreferredDate = r.PreferredDate, PreferredTimeSlot = r.PreferredTimeSlot?.Trim(), Message = r.Message?.Trim(),
            PrivacyConsent = true, IpHash = EnquiryService.IpHash(user.IpAddress), DedupeHash = hash, Status = BookingStatus.Requested,
        };
        db.ConsultationBookings.Add(b);
        await mail.NotifyAdminsAsync("admin-new-consultation", $"New consultation request {b.ReferenceNumber}", "New consultation booking",
            [("Reference", b.ReferenceNumber), ("Name", b.FullName), ("Email", b.Email), ("Phone", b.Phone), ("Country", b.PreferredCountry.ToString()), ("Mode", b.Mode.ToString()),
             ("Preferred date", b.PreferredDate?.ToString("yyyy-MM-dd")), ("Preferred time", b.PreferredTimeSlot)], "/consultations", ct);
        await mail.AcknowledgeStudentAsync("student-consultation-ack", b.Email, b.FullName, b.ReferenceNumber, "We received your consultation request",
            "Thank you for booking a free consultation with EduGate International. This is an acknowledgement only — a counsellor will contact you to confirm the date and time.", ct);
        await db.SaveChangesAsync(ct);
        return new SubmissionResultDto(b.ReferenceNumber, "Thank you. Your consultation request has been received and our team will confirm the time with you.", false);
    }

    private IQueryable<ConsultationBooking> Filter(BookingQuery f)
    {
        var q = db.ConsultationBookings.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(f.Search)) { var s = f.Search.Trim(); q = q.Where(b => b.FullName.Contains(s) || b.Email.Contains(s) || b.Phone.Contains(s) || b.ReferenceNumber.Contains(s)); }
        if (f.Status.HasValue) q = q.Where(b => b.Status == f.Status);
        if (f.Country.HasValue) q = q.Where(b => b.PreferredCountry == f.Country);
        if (f.AssignedTo.HasValue) q = q.Where(b => b.AssignedToUserId == f.AssignedTo);
        if (f.From.HasValue) { var from = f.From.Value.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc); q = q.Where(b => b.CreatedAt >= from); }
        if (f.To.HasValue) { var to = f.To.Value.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc); q = q.Where(b => b.CreatedAt < to); }
        return q;
    }

    public async Task<PagedResult<BookingListItemDto>> ListAsync(BookingQuery f, CancellationToken ct = default)
        => await Filter(f).OrderByDescending(b => b.CreatedAt).Select(b => new BookingListItemDto(b.Id, b.ReferenceNumber, b.EnquiryId, b.FullName, b.Email, b.Phone, b.PreferredCountry, b.Mode,
            b.PreferredDate, b.PreferredTimeSlot, b.ScheduledAtUtc, b.Status, b.AssignedToUser == null ? null : b.AssignedToUser.FullName, b.CreatedAt)).ToPagedAsync(f.Page, f.PageSize, ct);

    public async Task<BookingDetailDto> GetAsync(int id, CancellationToken ct = default)
    {
        var b = await db.ConsultationBookings.AsNoTracking().Include(x => x.AssignedToUser).Include(x => x.Enquiry).Include(x => x.Notes).FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Booking");
        return new BookingDetailDto(b.Id, b.ReferenceNumber, b.EnquiryId, b.Enquiry?.ReferenceNumber, b.FullName, b.Email, b.Phone, b.PreferredCountry, b.Mode, b.PreferredDate, b.PreferredTimeSlot,
            b.ScheduledAtUtc, b.Status, b.AssignedToUserId, b.AssignedToUser?.FullName, b.CancellationReason, b.Message, b.CreatedAt, b.UpdatedAt,
            b.Notes.OrderByDescending(n => n.CreatedAt).Select(n => new NoteDto(n.Id, n.Note, n.AuthorName, n.CreatedAt)).ToList());
    }

    public async Task<BookingDetailDto> UpdateStatusAsync(int id, BookingStatusRequest r, CancellationToken ct = default)
    {
        var b = await db.ConsultationBookings.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Booking");
        if (r.Status is BookingStatus.Confirmed or BookingStatus.Rescheduled)
        {
            if (r.ScheduledAtUtc!.Value.ToUniversalTime() <= clock.UtcNow) throw new AppException("validation_failed", "Scheduled time must be in the future.");
            b.ScheduledAtUtc = r.ScheduledAtUtc.Value.ToUniversalTime();
        }
        if (r.Status == BookingStatus.Cancelled) b.CancellationReason = r.Reason?.Trim();
        var previous = b.Status; b.Status = r.Status;
        db.EnquiryNotes.Add(new EnquiryNote { ConsultationBookingId = id, AuthorId = user.UserId, AuthorName = user.DisplayName ?? user.Email,
            Note = $"Status {previous} → {r.Status}" + (b.ScheduledAtUtc is DateTime s && r.Status is BookingStatus.Confirmed or BookingStatus.Rescheduled ? $" (scheduled {s:yyyy-MM-dd HH:mm} UTC)" : "") +
                   (string.IsNullOrWhiteSpace(r.Reason) ? "" : $". Reason: {r.Reason}") + (string.IsNullOrWhiteSpace(r.Comment) ? "" : $". {r.Comment}") });
        await db.SaveChangesAsync(ct); return await GetAsync(id, ct);
    }

    public async Task<BookingDetailDto> AssignAsync(int id, Guid? userId, CancellationToken ct = default)
    {
        var b = await db.ConsultationBookings.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Booking");
        if (userId.HasValue) await staff.RequireAssignableAsync(userId.Value);
        b.AssignedToUserId = userId; await db.SaveChangesAsync(ct); return await GetAsync(id, ct);
    }

    public async Task<NoteDto> AddNoteAsync(int id, string note, CancellationToken ct = default)
    {
        if (!await db.ConsultationBookings.AnyAsync(x => x.Id == id, ct)) throw new NotFoundException("Booking");
        var n = new EnquiryNote { ConsultationBookingId = id, Note = note.Trim(), AuthorId = user.UserId, AuthorName = user.DisplayName ?? user.Email };
        db.EnquiryNotes.Add(n); await db.SaveChangesAsync(ct); return new NoteDto(n.Id, n.Note, n.AuthorName, n.CreatedAt);
    }
}

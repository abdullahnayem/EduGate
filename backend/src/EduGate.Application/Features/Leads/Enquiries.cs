using System.Runtime.CompilerServices;
using EduGate.Application.Abstractions;
using EduGate.Application.Common;
using EduGate.Domain.Entities;
using EduGate.Domain.Enums;
using FluentValidation;
using Microsoft.Extensions.Options;
using Microsoft.EntityFrameworkCore;

namespace EduGate.Application.Features.Leads;

public sealed record EnquiryCreateRequest(string FullName, string Email, string Phone, DestinationCountry PreferredCountry, DegreeLevel StudyLevel, string? PreferredSubject,
    string? AcademicQualification, EnglishTestStatus EnglishTestStatus, string? EnglishTestScore, string? PreferredIntake, string? Message, bool PrivacyConsent, int? UniversityId,
    string? Website, long? FormStartedAtMs);

public sealed record EnquiryListItemDto(int Id, string ReferenceNumber, string FullName, string Email, string Phone, DestinationCountry PreferredCountry, DegreeLevel StudyLevel,
    EnquiryStatus Status, Guid? AssignedToUserId, string? AssignedToName, string Source, DateTime CreatedAt);
public sealed record StatusHistoryDto(int Id, EnquiryStatus? FromStatus, EnquiryStatus ToStatus, string? ChangedByName, string? Comment, DateTime CreatedAt);
public sealed record LinkedBookingDto(int Id, string ReferenceNumber, BookingStatus Status, DateOnly? PreferredDate, DateTime? ScheduledAtUtc);
public sealed record EnquiryDetailDto(int Id, string ReferenceNumber, string FullName, string Email, string Phone, DestinationCountry PreferredCountry, DegreeLevel StudyLevel, string? PreferredSubject,
    string? AcademicQualification, EnglishTestStatus EnglishTestStatus, string? EnglishTestScore, string? PreferredIntake, string? Message, int? UniversityId, string? UniversityName, bool PrivacyConsent,
    DateTime ConsentAt, EnquiryStatus Status, Guid? AssignedToUserId, string? AssignedToName, string Source, DateTime CreatedAt, DateTime UpdatedAt,
    List<NoteDto> Notes, List<StatusHistoryDto> History, List<LinkedBookingDto> Bookings);
public sealed record UpdateStatusRequest(EnquiryStatus Status, string? Comment);

public class EnquiryQuery : PagedQuery
{
    public DestinationCountry? Country { get; set; }
    public EnquiryStatus? Status { get; set; }
    public DegreeLevel? Level { get; set; }
    public Guid? AssignedTo { get; set; }
    public bool? Unassigned { get; set; }
    public DateOnly? From { get; set; }
    public DateOnly? To { get; set; }
}

public sealed class EnquiryCreateValidator : AbstractValidator<EnquiryCreateRequest>
{
    public EnquiryCreateValidator()
    {
        RuleFor(x => x.FullName).ValidName();
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(200);
        RuleFor(x => x.Phone).ValidPhone();
        RuleFor(x => x.PreferredCountry).Must(LeadRules.IsDefinedCountry).WithMessage("Preferred country must be UK, Australia or Japan.");
        RuleFor(x => x.StudyLevel).IsInEnum();
        RuleFor(x => x.PreferredSubject).MaximumLength(120);
        RuleFor(x => x.AcademicQualification).MaximumLength(200);
        RuleFor(x => x.EnglishTestStatus).IsInEnum();
        RuleFor(x => x.EnglishTestScore).MaximumLength(30);
        RuleFor(x => x.PreferredIntake).MaximumLength(60);
        RuleFor(x => x.Message).MaximumLength(3000);
        RuleFor(x => x.PrivacyConsent).Equal(true).WithMessage("You must accept the privacy policy to continue.");
    }
}

public static class SpamGuard
{
    /// <summary>true = looks like a bot (honeypot filled, or submitted impossibly fast).</summary>
    public static bool LooksLikeBot(string? honeypot, long? startedAtMs, int minSeconds, DateTime nowUtc)
    {
        if (!string.IsNullOrWhiteSpace(honeypot)) return true;
        if (minSeconds > 0 && startedAtMs is long s)
        {
            var elapsed = new DateTimeOffset(nowUtc).ToUnixTimeMilliseconds() - s;
            if (elapsed >= 0 && elapsed < minSeconds * 1000L) return true;
        }
        return false;
    }
}

public sealed class EnquiryService(IAppDbContext db, ICurrentUser user, IClock clock, EmailQueue mail, StaffDirectory staff, IOptions<SpamOptions> spam)
{
    internal static string Dedupe(string email, string phone, DestinationCountry c, string extra = "") => Hashing.Sha256Hex($"{Hashing.Normalize(email)}|{Hashing.NormalizePhone(phone)}|{(int)c}|{extra}");
    internal static string IpHash(string? ip) => ip is null ? string.Empty : Hashing.Sha256Hex("ip:" + ip)[..32];

    public async Task<SubmissionResultDto> CreateAsync(EnquiryCreateRequest r, string source, CancellationToken ct = default)
    {
        var now = clock.UtcNow;
        if (SpamGuard.LooksLikeBot(r.Website, r.FormStartedAtMs, spam.Value.MinFillSeconds, now))
            return new SubmissionResultDto("EG-ENQ-" + now.ToString("yyyyMMdd") + "-000000", "Thank you. We have received your enquiry.", false);   // silent accept for bots
        if (r.UniversityId is int uid && !await db.Universities.AnyAsync(u => u.Id == uid && u.Status == PublishStatus.Published, ct)) throw new AppException("validation_failed", "Selected university does not exist.");

        var hash = Dedupe(r.Email, r.Phone, r.PreferredCountry, ((int)r.StudyLevel).ToString());
        var since = now.AddHours(-24);
        var dup = await db.StudentEnquiries.AsNoTracking().Where(e => e.DedupeHash == hash && e.CreatedAt >= since).Select(e => e.ReferenceNumber).FirstOrDefaultAsync(ct);
        if (dup is not null) return new SubmissionResultDto(dup, "We already have your recent enquiry and our team will be in touch shortly.", true);

        var e = new StudentEnquiry
        {
            ReferenceNumber = RefNumber.New("EG-ENQ", now), FullName = r.FullName.Trim(), Email = r.Email.Trim().ToLowerInvariant(), Phone = r.Phone.Trim(), PreferredCountry = r.PreferredCountry,
            StudyLevel = r.StudyLevel, PreferredSubject = r.PreferredSubject?.Trim(), AcademicQualification = r.AcademicQualification?.Trim(), EnglishTestStatus = r.EnglishTestStatus,
            EnglishTestScore = r.EnglishTestScore?.Trim(), PreferredIntake = r.PreferredIntake?.Trim(), Message = r.Message?.Trim(), UniversityId = r.UniversityId, PrivacyConsent = true,
            ConsentAt = now, Status = EnquiryStatus.New, Source = source, IpHash = IpHash(user.IpAddress), UserAgent = Truncate(user.UserAgent, 300), DedupeHash = hash,
        };
        e.StatusHistory.Add(new EnquiryStatusHistory { FromStatus = null, ToStatus = EnquiryStatus.New, ChangedByName = "System", Comment = $"Submitted via {source}", CreatedAt = now });
        db.StudentEnquiries.Add(e);
        await mail.NotifyAdminsAsync("admin-new-enquiry", $"New enquiry {e.ReferenceNumber}: {e.PreferredCountry}", "New student enquiry",
            [("Reference", e.ReferenceNumber), ("Name", e.FullName), ("Email", e.Email), ("Phone", e.Phone), ("Country", e.PreferredCountry.ToString()), ("Study level", e.StudyLevel.ToString()),
             ("Subject", e.PreferredSubject), ("Intake", e.PreferredIntake), ("Source", source)], "/enquiries", ct);
        await mail.AcknowledgeStudentAsync("student-enquiry-ack", e.Email, e.FullName, e.ReferenceNumber, "We have received your enquiry",
            "Thank you for contacting EduGate International. A counsellor will review your details and contact you. This message confirms we received your request; it is not an offer of admission.", ct);
        await db.SaveChangesAsync(ct);
        return new SubmissionResultDto(e.ReferenceNumber, "Thank you. Your enquiry has been received and a counsellor will contact you.", false);
    }

    internal static string? Truncate(string? s, int n) => s is null ? null : s.Length <= n ? s : s[..n];

    private IQueryable<StudentEnquiry> Filter(EnquiryQuery f)
    {
        var q = db.StudentEnquiries.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(f.Search)) { var s = f.Search.Trim(); q = q.Where(e => e.FullName.Contains(s) || e.Email.Contains(s) || e.Phone.Contains(s) || e.ReferenceNumber.Contains(s)); }
        if (f.Country.HasValue) q = q.Where(e => e.PreferredCountry == f.Country);
        if (f.Status.HasValue) q = q.Where(e => e.Status == f.Status);
        if (f.Level.HasValue) q = q.Where(e => e.StudyLevel == f.Level);
        if (f.AssignedTo.HasValue) q = q.Where(e => e.AssignedToUserId == f.AssignedTo);
        if (f.Unassigned == true) q = q.Where(e => e.AssignedToUserId == null);
        if (f.From.HasValue) { var from = f.From.Value.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc); q = q.Where(e => e.CreatedAt >= from); }
        if (f.To.HasValue) { var to = f.To.Value.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc); q = q.Where(e => e.CreatedAt < to); }
        return q;
    }

    public async Task<PagedResult<EnquiryListItemDto>> ListAsync(EnquiryQuery f, CancellationToken ct = default)
    {
        var q = Filter(f);
        q = f.Desc || f.Sort is null ? q.OrderByDescending(e => e.CreatedAt) : q.OrderBy(e => e.CreatedAt);
        return await q.Select(e => new EnquiryListItemDto(e.Id, e.ReferenceNumber, e.FullName, e.Email, e.Phone, e.PreferredCountry, e.StudyLevel, e.Status, e.AssignedToUserId,
            e.AssignedToUser == null ? null : e.AssignedToUser.FullName, e.Source, e.CreatedAt)).ToPagedAsync(f.Page, f.PageSize, ct);
    }

    public async Task<EnquiryDetailDto> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await db.StudentEnquiries.AsNoTracking().Include(x => x.AssignedToUser).Include(x => x.University).Include(x => x.Notes).Include(x => x.StatusHistory)
            .AsSplitQuery().FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Enquiry");
        var bookings = await db.ConsultationBookings.AsNoTracking().Where(b => b.EnquiryId == id).Select(b => new LinkedBookingDto(b.Id, b.ReferenceNumber, b.Status, b.PreferredDate, b.ScheduledAtUtc)).ToListAsync(ct);
        return new EnquiryDetailDto(e.Id, e.ReferenceNumber, e.FullName, e.Email, e.Phone, e.PreferredCountry, e.StudyLevel, e.PreferredSubject, e.AcademicQualification, e.EnglishTestStatus,
            e.EnglishTestScore, e.PreferredIntake, e.Message, e.UniversityId, e.University?.Name, e.PrivacyConsent, e.ConsentAt, e.Status, e.AssignedToUserId, e.AssignedToUser?.FullName, e.Source,
            e.CreatedAt, e.UpdatedAt, e.Notes.OrderByDescending(n => n.CreatedAt).Select(n => new NoteDto(n.Id, n.Note, n.AuthorName, n.CreatedAt)).ToList(),
            e.StatusHistory.OrderByDescending(h => h.CreatedAt).ThenByDescending(h => h.Id).Select(h => new StatusHistoryDto(h.Id, h.FromStatus, h.ToStatus, h.ChangedByName, h.Comment, h.CreatedAt)).ToList(), bookings);
    }

    public async Task<EnquiryDetailDto> UpdateStatusAsync(int id, UpdateStatusRequest r, CancellationToken ct = default)
    {
        if (!Enum.IsDefined(r.Status)) throw new AppException("validation_failed", "Unknown status.");
        var e = await db.StudentEnquiries.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Enquiry");
        if (e.Status == r.Status) throw new AppException("validation_failed", $"Enquiry is already '{r.Status}'.");
        db.EnquiryStatusHistories.Add(new EnquiryStatusHistory { EnquiryId = id, FromStatus = e.Status, ToStatus = r.Status, ChangedByUserId = user.UserId, ChangedByName = user.DisplayName ?? user.Email,
            Comment = r.Comment?.Trim(), CreatedAt = clock.UtcNow });
        e.Status = r.Status;
        await db.SaveChangesAsync(ct);
        return await GetAsync(id, ct);
    }

    public async Task<EnquiryDetailDto> AssignAsync(int id, Guid? userId, CancellationToken ct = default)
    {
        var e = await db.StudentEnquiries.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Enquiry");
        if (userId.HasValue) await staff.RequireAssignableAsync(userId.Value);
        e.AssignedToUserId = userId;
        db.EnquiryNotes.Add(new EnquiryNote { EnquiryId = id, Note = userId is null ? "Unassigned." : "Assigned to a staff member.", AuthorId = user.UserId, AuthorName = user.DisplayName ?? user.Email });
        await db.SaveChangesAsync(ct); return await GetAsync(id, ct);
    }

    public async Task<NoteDto> AddNoteAsync(int id, string note, CancellationToken ct = default)
    {
        if (!await db.StudentEnquiries.AnyAsync(x => x.Id == id, ct)) throw new NotFoundException("Enquiry");
        var n = new EnquiryNote { EnquiryId = id, Note = note.Trim(), AuthorId = user.UserId, AuthorName = user.DisplayName ?? user.Email };
        db.EnquiryNotes.Add(n); await db.SaveChangesAsync(ct); return new NoteDto(n.Id, n.Note, n.AuthorName, n.CreatedAt);
    }

    /// <summary>Streams rows in key-set batches so large exports never load everything into memory.</summary>
    public async IAsyncEnumerable<string[]> ExportAsync(EnquiryQuery f, [EnumeratorCancellation] CancellationToken ct = default)
    {
        yield return ["Reference", "Created (UTC)", "Name", "Email", "Phone", "Country", "Study level", "Subject", "Qualification", "English test", "Intake", "Status", "Assigned to", "Source", "Message"];
        var lastId = int.MaxValue;
        while (true)
        {
            var batch = await Filter(f).Where(e => e.Id < lastId).OrderByDescending(e => e.Id).Take(500).Select(e => new
            { e.Id, e.ReferenceNumber, e.CreatedAt, e.FullName, e.Email, e.Phone, e.PreferredCountry, e.StudyLevel, e.PreferredSubject, e.AcademicQualification, e.EnglishTestStatus, e.EnglishTestScore,
              e.PreferredIntake, e.Status, Assigned = e.AssignedToUser == null ? null : e.AssignedToUser.FullName, e.Source, e.Message }).ToListAsync(ct);
            if (batch.Count == 0) yield break;
            foreach (var e in batch)
                yield return [e.ReferenceNumber, e.CreatedAt.ToString("yyyy-MM-dd HH:mm:ss"), e.FullName, e.Email, e.Phone, e.PreferredCountry.ToString(), e.StudyLevel.ToString(), e.PreferredSubject ?? "",
                    e.AcademicQualification ?? "", $"{e.EnglishTestStatus} {e.EnglishTestScore}".Trim(), e.PreferredIntake ?? "", e.Status.ToString(), e.Assigned ?? "", e.Source, e.Message ?? ""];
            lastId = batch[^1].Id;
        }
    }
}

public static class Csv
{
    /// <summary>RFC-4180 quoting plus neutralisation of spreadsheet formula injection (cells starting with = + - @).</summary>
    public static string Row(IEnumerable<string> cells) => string.Join(',', cells.Select(Cell));
    private static string Cell(string v)
    {
        if (v.Length > 0 && (v[0] is '=' or '+' or '-' or '@' or '\t' or '\r')) v = "'" + v;
        return v.Contains('"') || v.Contains(',') || v.Contains('\n') || v.Contains('\r') ? "\"" + v.Replace("\"", "\"\"") + "\"" : v;
    }
}

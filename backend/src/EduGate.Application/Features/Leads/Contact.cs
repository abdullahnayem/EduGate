using EduGate.Application.Abstractions;
using EduGate.Application.Common;
using EduGate.Domain.Entities;
using EduGate.Domain.Enums;
using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace EduGate.Application.Features.Leads;

public sealed record ContactCreateRequest(string Name, string Email, string? Phone, string? Subject, string Message, bool PrivacyConsent, string? Website, long? FormStartedAtMs);
public sealed record ContactListItemDto(int Id, string Name, string Email, string? Phone, string? Subject, string Preview, ContactMessageStatus Status, bool IsRead, bool IsReplied, DateTime CreatedAt);
public sealed record ContactDetailDto(int Id, string Name, string Email, string? Phone, string? Subject, string Message, ContactMessageStatus Status, bool IsRead, bool IsReplied, DateTime? RepliedAt,
    string? RepliedBy, DateTime CreatedAt, List<NoteDto> Notes);
public sealed record ContactStatusRequest(ContactMessageStatus Status);

public class ContactQuery : PagedQuery { public ContactMessageStatus? Status { get; set; } public bool? Unread { get; set; } }

public sealed class ContactCreateValidator : AbstractValidator<ContactCreateRequest>
{
    public ContactCreateValidator()
    {
        RuleFor(x => x.Name).ValidName();
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(200);
        RuleFor(x => x.Phone).Must(p => string.IsNullOrWhiteSpace(p) || System.Text.RegularExpressions.Regex.IsMatch(p, @"^\+?[0-9][0-9\s\-()]{5,19}$")).WithMessage("Enter a valid phone number.");
        RuleFor(x => x.Subject).MaximumLength(150);
        RuleFor(x => x.Message).NotEmpty().MinimumLength(10).MaximumLength(4000);
        RuleFor(x => x.PrivacyConsent).Equal(true).WithMessage("You must accept the privacy policy to continue.");
    }
}

public sealed class ContactService(IAppDbContext db, ICurrentUser user, IClock clock, EmailQueue mail, IOptions<SpamOptions> spam)
{
    public async Task<SubmissionResultDto> CreateAsync(ContactCreateRequest r, CancellationToken ct = default)
    {
        var now = clock.UtcNow;
        if (SpamGuard.LooksLikeBot(r.Website, r.FormStartedAtMs, spam.Value.MinFillSeconds, now)) return new SubmissionResultDto("EG-MSG-000000", "Thank you. Your message has been received.", false);
        var hash = Hashing.Sha256Hex($"{Hashing.Normalize(r.Email)}|{Hashing.Normalize(r.Message)}");
        var since = now.AddHours(-24);
        var dup = await db.ContactMessages.AsNoTracking().AnyAsync(m => m.DedupeHash == hash && m.CreatedAt >= since, ct);
        if (dup) return new SubmissionResultDto("EG-MSG-DUPLICATE", "We already received this message and will reply soon.", true);
        var m = new ContactMessage { Name = r.Name.Trim(), Email = r.Email.Trim().ToLowerInvariant(), Phone = r.Phone?.Trim(), Subject = r.Subject?.Trim(), Message = r.Message.Trim(),
            PrivacyConsent = true, IpHash = EnquiryService.IpHash(user.IpAddress), DedupeHash = hash };
        db.ContactMessages.Add(m);
        await mail.NotifyAdminsAsync("admin-new-contact", $"New contact message from {m.Name}", "New contact message",
            [("Name", m.Name), ("Email", m.Email), ("Phone", m.Phone), ("Subject", m.Subject), ("Message", m.Message)], "/messages", ct);
        await db.SaveChangesAsync(ct);
        return new SubmissionResultDto($"EG-MSG-{m.Id:D6}", "Thank you. Your message has been received and we will reply soon.", false);
    }

    public async Task<PagedResult<ContactListItemDto>> ListAsync(ContactQuery f, CancellationToken ct = default)
    {
        var q = db.ContactMessages.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(f.Search)) { var s = f.Search.Trim(); q = q.Where(m => m.Name.Contains(s) || m.Email.Contains(s) || (m.Subject != null && m.Subject.Contains(s)) || m.Message.Contains(s)); }
        if (f.Status.HasValue) q = q.Where(m => m.Status == f.Status); else q = q.Where(m => m.Status != ContactMessageStatus.Archived);
        if (f.Unread == true) q = q.Where(m => !m.IsRead);
        var page = await q.OrderByDescending(m => m.CreatedAt).ToPagedAsync(f.Page, f.PageSize, ct);
        return new PagedResult<ContactListItemDto> { Page = page.Page, PageSize = page.PageSize, TotalCount = page.TotalCount,
            Items = page.Items.Select(m => new ContactListItemDto(m.Id, m.Name, m.Email, m.Phone, m.Subject, Html.StripTags(m.Message, 120), m.Status, m.IsRead, m.IsReplied, m.CreatedAt)).ToList() };
    }

    public async Task<ContactDetailDto> GetAsync(int id, CancellationToken ct = default)
    {
        var m = await db.ContactMessages.AsNoTracking().Include(x => x.Notes).FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Message");
        return new ContactDetailDto(m.Id, m.Name, m.Email, m.Phone, m.Subject, m.Message, m.Status, m.IsRead, m.IsReplied, m.RepliedAt, m.RepliedBy, m.CreatedAt,
            m.Notes.OrderByDescending(n => n.CreatedAt).Select(n => new NoteDto(n.Id, n.Note, n.AuthorName, n.CreatedAt)).ToList());
    }

    public async Task<ContactDetailDto> SetReadAsync(int id, bool read, CancellationToken ct = default)
    {
        var m = await db.ContactMessages.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Message");
        m.IsRead = read; if (read && m.Status == ContactMessageStatus.New) m.Status = ContactMessageStatus.Read; if (!read && m.Status == ContactMessageStatus.Read) m.Status = ContactMessageStatus.New;
        await db.SaveChangesAsync(ct); return await GetAsync(id, ct);
    }

    public async Task<ContactDetailDto> SetStatusAsync(int id, ContactMessageStatus status, CancellationToken ct = default)
    {
        if (!Enum.IsDefined(status)) throw new AppException("validation_failed", "Unknown status.");
        var m = await db.ContactMessages.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Message");
        m.Status = status; m.IsRead = status != ContactMessageStatus.New;
        if (status == ContactMessageStatus.Replied) { m.IsReplied = true; m.RepliedAt = clock.UtcNow; m.RepliedBy = user.Email; }
        await db.SaveChangesAsync(ct); return await GetAsync(id, ct);
    }

    public async Task<NoteDto> AddNoteAsync(int id, string note, CancellationToken ct = default)
    {
        if (!await db.ContactMessages.AnyAsync(x => x.Id == id, ct)) throw new NotFoundException("Message");
        var n = new EnquiryNote { ContactMessageId = id, Note = note.Trim(), AuthorId = user.UserId, AuthorName = user.DisplayName ?? user.Email };
        db.EnquiryNotes.Add(n); await db.SaveChangesAsync(ct); return new NoteDto(n.Id, n.Note, n.AuthorName, n.CreatedAt);
    }
}

using System.Net;
using System.Text.RegularExpressions;
using EduGate.Application.Abstractions;
using EduGate.Application.Common;
using EduGate.Domain.Entities;
using EduGate.Domain.Enums;
using FluentValidation;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace EduGate.Application.Features.Leads;

public sealed class AppOptions
{
    public string PublicSiteUrl { get; set; } = "http://localhost:3000";
    public string AdminSiteUrl { get; set; } = "http://localhost:3001";
}

public sealed class SpamOptions
{
    /// <summary>Forms submitted faster than this are treated as bots (0 disables the check).</summary>
    public int MinFillSeconds { get; set; } = 3;
}

public sealed class NotificationOptions
{
    /// <summary>Fallback recipients when the Notifications.AdminEmails site setting is empty.</summary>
    public string[] AdminEmails { get; set; } = [];
    public bool SendStudentAcknowledgement { get; set; } = true;
}

public sealed record SubmissionResultDto(string ReferenceNumber, string Message, bool Duplicate);
public sealed record NoteDto(int Id, string Note, string? AuthorName, DateTime CreatedAt);
public sealed record AddNoteRequest(string Note);
public sealed record AssignRequest(Guid? UserId);
public sealed record StaffDto(Guid Id, string FullName, string Email);

public sealed class AddNoteValidator : AbstractValidator<AddNoteRequest> { public AddNoteValidator() { RuleFor(x => x.Note).NotEmpty().MaximumLength(4000); } }

public static partial class LeadRules
{
    public static IRuleBuilderOptions<T, string> ValidPhone<T>(this IRuleBuilder<T, string> rb) =>
        rb.NotEmpty().Must(p => PhoneRx().IsMatch(p ?? "")).WithMessage("Enter a valid phone number (digits, +, spaces and dashes; 7–20 characters).");
    public static IRuleBuilderOptions<T, string> ValidName<T>(this IRuleBuilder<T, string> rb) =>
        rb.NotEmpty().MinimumLength(2).MaximumLength(120).Must(n => !n.Any(char.IsControl)).WithMessage("Name contains invalid characters.");
    [GeneratedRegex(@"^\+?[0-9][0-9\s\-()]{5,19}$")] private static partial Regex PhoneRx();
    public static bool IsDefinedCountry(DestinationCountry c) => Enum.IsDefined(c);
}

/// <summary>Writes outgoing mail to the EmailOutbox table; a background worker sends it. Status never claims delivery.</summary>
public sealed class EmailQueue(IAppDbContext db, IOptions<NotificationOptions> opts, IOptions<AppOptions> app, Features.Settings.SettingsService settings)
{
    public async Task<string[]> AdminRecipientsAsync(CancellationToken ct)
    {
        var fromSetting = await settings.GetValueAsync("Notifications.AdminEmails", ct);
        var list = (fromSetting ?? string.Empty).Split([',', ';', ' '], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        return list.Length > 0 ? list : opts.Value.AdminEmails;
    }

    public async Task<bool> StudentAckEnabledAsync(CancellationToken ct)
    {
        var v = await settings.GetValueAsync("Notifications.SendStudentAcknowledgement", ct);
        return bool.TryParse(v, out var b) ? b : opts.Value.SendStudentAcknowledgement;
    }

    public void Enqueue(string kind, string toEmail, string? toName, string subject, string htmlBody, string? textBody = null)
        => db.EmailOutbox.Add(new EmailOutbox { Kind = kind, ToEmail = toEmail, ToName = toName, Subject = subject, HtmlBody = htmlBody, TextBody = textBody, Status = EmailStatus.Pending, NextAttemptAt = null });

    public static string E(string? s) => WebUtility.HtmlEncode(s ?? string.Empty);

    public static string Layout(string title, string bodyHtml) => $"""
        <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;color:#1b2a4a">
          <div style="background:#10285f;color:#fff;padding:18px 24px;font-size:18px;font-weight:bold">EduGate International</div>
          <div style="padding:24px;border:1px solid #e3e8f2;border-top:0">
            <h2 style="margin:0 0 12px;font-size:18px">{E(title)}</h2>{bodyHtml}
          </div>
          <p style="font-size:12px;color:#6b7690;padding:12px 24px">You are receiving this message because of a request made on edugateinternational.com.</p>
        </div>
        """;

    public async Task NotifyAdminsAsync(string kind, string subject, string title, IEnumerable<(string Label, string? Value)> rows, string? adminPath, CancellationToken ct)
    {
        var recipients = await AdminRecipientsAsync(ct);
        if (recipients.Length == 0) return;
        var table = "<table style=\"border-collapse:collapse;width:100%;font-size:14px\">" + string.Concat(rows.Select(r =>
            $"<tr><td style=\"padding:6px 8px;color:#6b7690;width:38%;vertical-align:top\">{E(r.Label)}</td><td style=\"padding:6px 8px\">{E(r.Value)}</td></tr>")) + "</table>";
        var link = adminPath is null ? "" : $"<p style=\"margin-top:18px\"><a href=\"{E(app.Value.AdminSiteUrl.TrimEnd('/') + adminPath)}\" style=\"background:#10285f;color:#fff;padding:10px 16px;text-decoration:none;border-radius:6px\">Open in dashboard</a></p>";
        var html = Layout(title, table + link);
        foreach (var to in recipients) Enqueue(kind, to, null, subject, html);
    }

    public async Task AcknowledgeStudentAsync(string kind, string email, string name, string reference, string headline, string body, CancellationToken ct)
    {
        if (!await StudentAckEnabledAsync(ct)) return;
        Enqueue(kind, email, name, $"{headline} — {reference}",
            Layout(headline, $"<p>Dear {E(name)},</p><p>{body}</p><p>Your reference number is <strong>{E(reference)}</strong>. Please quote it if you contact us.</p><p>Kind regards,<br/>The EduGate International team</p>"));
    }
}

public sealed class StaffDirectory(UserManager<ApplicationUser> users)
{
    public async Task<List<StaffDto>> ListAssignableAsync()
    {
        var result = new Dictionary<Guid, StaffDto>();
        foreach (var role in new[] { Domain.Common.Roles.SuperAdmin, Domain.Common.Roles.Admin, Domain.Common.Roles.Counselor })
            foreach (var u in await users.GetUsersInRoleAsync(role)) if (u.IsActive) result[u.Id] = new StaffDto(u.Id, u.FullName, u.Email ?? "");
        return result.Values.OrderBy(s => s.FullName).ToList();
    }

    public async Task<ApplicationUser> RequireAssignableAsync(Guid id)
    {
        var u = await users.FindByIdAsync(id.ToString());
        if (u is null || !u.IsActive) throw new AppException("validation_failed", "Assignee does not exist or is inactive.");
        var roles = await users.GetRolesAsync(u);
        if (!roles.Any(r => r is Domain.Common.Roles.SuperAdmin or Domain.Common.Roles.Admin or Domain.Common.Roles.Counselor)) throw new AppException("validation_failed", "Assignee must be an Admin or Counselor.");
        return u;
    }
}

using EduGate.Application.Abstractions;
using EduGate.Application.Features.Blogs;
using EduGate.Domain.Enums;
using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using MimeKit;

namespace EduGate.Infrastructure.Services;

public sealed class EmailOptions
{
    public string? Host { get; set; }
    public int Port { get; set; } = 587;
    public string? Username { get; set; }
    public string? Password { get; set; }
    public string From { get; set; } = "no-reply@edugateinternational.com";
    public string FromName { get; set; } = "EduGate International";
    /// <summary>StartTls (587) | SslOnConnect (465) | None (local dev catchers only)</summary>
    public string Security { get; set; } = "StartTls";
    public int MaxAttempts { get; set; } = 5;
}

/// <summary>Sends rows from EmailOutbox. "AcceptedBySmtp" = the SMTP server accepted it; we never claim inbox delivery.</summary>
public sealed class EmailDispatchWorker(IServiceScopeFactory scopes, IOptions<EmailOptions> opts, ILogger<EmailDispatchWorker> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        await Task.Delay(TimeSpan.FromSeconds(3), ct);
        while (!ct.IsCancellationRequested)
        {
            try { await ProcessBatchAsync(ct); } catch (OperationCanceledException) { break; } catch (Exception ex) { log.LogError(ex, "Email dispatch loop failed"); }
            try { await Task.Delay(TimeSpan.FromSeconds(10), ct); } catch (OperationCanceledException) { break; }
        }
    }

    public async Task<int> ProcessBatchAsync(CancellationToken ct)
    {
        using var scope = scopes.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<IAppDbContext>();
        var clock = scope.ServiceProvider.GetRequiredService<IClock>();
        var o = opts.Value; var now = clock.UtcNow;
        var batch = await db.EmailOutbox.Where(e => e.Status == EmailStatus.Pending && (e.NextAttemptAt == null || e.NextAttemptAt <= now)).OrderBy(e => e.Id).Take(20).ToListAsync(ct);
        if (batch.Count == 0) return 0;
        if (string.IsNullOrWhiteSpace(o.Host))
        {
            foreach (var m in batch) { m.Status = EmailStatus.Skipped; m.LastError = "SMTP is not configured (Email__Host is empty). Message was NOT sent."; }
            await db.SaveChangesAsync(ct); log.LogWarning("{Count} email(s) skipped: SMTP not configured", batch.Count); return batch.Count;
        }
        using var client = new SmtpClient();
        try
        {
            var sec = Enum.TryParse<SecureSocketOptions>(o.Security, true, out var s) ? s : SecureSocketOptions.StartTls;
            await client.ConnectAsync(o.Host, o.Port, sec, ct);
            if (!string.IsNullOrEmpty(o.Username)) await client.AuthenticateAsync(o.Username, o.Password, ct);
        }
        catch (Exception ex)
        {
            foreach (var m in batch) Fail(m, ex.Message, o.MaxAttempts, now);
            await db.SaveChangesAsync(ct); log.LogError(ex, "SMTP connection failed"); return batch.Count;
        }
        foreach (var m in batch)
        {
            m.Attempts++;
            try
            {
                var msg = new MimeMessage();
                msg.From.Add(new MailboxAddress(o.FromName, o.From));
                msg.To.Add(new MailboxAddress(m.ToName ?? m.ToEmail, m.ToEmail));
                msg.Subject = m.Subject;
                msg.Body = new BodyBuilder { HtmlBody = m.HtmlBody, TextBody = m.TextBody ?? "Please view this message in an HTML-capable email client." }.ToMessageBody();
                var sent = await client.SendAsync(msg, ct);
                if (sent.AcceptedRecipients.Count == 0) throw new InvalidOperationException("SMTP server rejected all recipients.");
                var response = sent.ResponseText ?? "accepted";
                m.Status = EmailStatus.AcceptedBySmtp; m.SentAt = clock.UtcNow; m.ProviderResponse = response.Length > 480 ? response[..480] : response; m.LastError = null;
            }
            catch (Exception ex) { Fail(m, ex.Message, o.MaxAttempts, now); log.LogWarning(ex, "Email {Id} failed", m.Id); }
        }
        await client.DisconnectAsync(true, ct);
        await db.SaveChangesAsync(ct);
        return batch.Count;
    }

    private static void Fail(Domain.Entities.EmailOutbox m, string error, int max, DateTime now)
    {
        if (m.Attempts == 0) m.Attempts = 1;
        m.LastError = error.Length > 900 ? error[..900] : error;
        if (m.Attempts >= max) m.Status = EmailStatus.Failed; else m.NextAttemptAt = now.AddMinutes(Math.Pow(2, m.Attempts));
    }
}

/// <summary>Publishes blog drafts whose ScheduledAt has passed.</summary>
public sealed class ScheduledPublishWorker(IServiceScopeFactory scopes, ILogger<ScheduledPublishWorker> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested)
        {
            try
            {
                using var scope = scopes.CreateScope();
                var n = await scope.ServiceProvider.GetRequiredService<BlogService>().PublishDueAsync(ct);
                if (n > 0) log.LogInformation("Published {Count} scheduled blog post(s)", n);
            }
            catch (OperationCanceledException) { break; }
            catch (Exception ex) { log.LogError(ex, "Scheduled publish failed"); }
            try { await Task.Delay(TimeSpan.FromSeconds(60), ct); } catch (OperationCanceledException) { break; }
        }
    }
}

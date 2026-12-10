using EduGate.Application.Abstractions;
using EduGate.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace EduGate.Application.Features.Dashboard;

public sealed record CountItem(string Label, int Count);
public sealed record ActivityDto(long Id, DateTime At, string Action, string EntityType, string? EntityId, string? UserEmail);
public sealed record RecentEnquiryDto(int Id, string ReferenceNumber, string FullName, DestinationCountry Country, EnquiryStatus Status, DateTime CreatedAt);
public sealed record DashboardDto(int TotalEnquiries, int NewEnquiries, int PendingEnquiries, int UnreadContactMessages, int TotalContactMessages, int PendingConsultations, int TotalConsultations,
    int TotalUniversities, int PublishedBlogs, int PendingTestimonials, List<CountItem> EnquiriesByStatus, List<CountItem> EnquiriesByCountry, List<RecentEnquiryDto> RecentEnquiries, List<ActivityDto> RecentActivity);

public sealed class DashboardService(IAppDbContext db)
{
    public async Task<DashboardDto> GetAsync(bool includeActivity, bool includeLeads, CancellationToken ct = default)
    {
        // Lead data is personal data: only roles that manage leads (SuperAdmin/Admin/Counselor) receive it.
        if (!includeLeads) return await GetContentOnlyAsync(includeActivity, ct);
        var terminal = new[] { EnquiryStatus.Converted, EnquiryStatus.Closed, EnquiryStatus.Rejected };
        var total = await db.StudentEnquiries.CountAsync(ct);
        var isNew = await db.StudentEnquiries.CountAsync(e => e.Status == EnquiryStatus.New, ct);
        var pending = await db.StudentEnquiries.CountAsync(e => !terminal.Contains(e.Status), ct);
        var byStatus = (await db.StudentEnquiries.GroupBy(e => e.Status).Select(g => new { g.Key, C = g.Count() }).ToListAsync(ct)).Select(x => new CountItem(x.Key.ToString(), x.C)).ToList();
        var byCountry = (await db.StudentEnquiries.GroupBy(e => e.PreferredCountry).Select(g => new { g.Key, C = g.Count() }).ToListAsync(ct)).Select(x => new CountItem(x.Key.ToString(), x.C)).ToList();
        var recent = await db.StudentEnquiries.AsNoTracking().OrderByDescending(e => e.CreatedAt).Take(6).Select(e => new RecentEnquiryDto(e.Id, e.ReferenceNumber, e.FullName, e.PreferredCountry, e.Status, e.CreatedAt)).ToListAsync(ct);
        var activity = includeActivity
            ? await db.AuditLogs.AsNoTracking().OrderByDescending(a => a.Id).Take(12).Select(a => new ActivityDto(a.Id, a.CreatedAt, a.Action, a.EntityType, a.EntityId, a.UserEmail)).ToListAsync(ct) : [];
        return new DashboardDto(total, isNew, pending,
            await db.ContactMessages.CountAsync(m => !m.IsRead, ct), await db.ContactMessages.CountAsync(ct),
            await db.ConsultationBookings.CountAsync(b => b.Status == BookingStatus.Requested, ct), await db.ConsultationBookings.CountAsync(ct),
            await db.Universities.CountAsync(u => u.Status != PublishStatus.Archived, ct),
            await db.BlogPosts.CountAsync(b => b.Status == PublishStatus.Published, ct),
            await db.Testimonials.CountAsync(t => t.ApprovalStatus == ApprovalStatus.Pending, ct), byStatus, byCountry, recent, activity);
    }

    private async Task<DashboardDto> GetContentOnlyAsync(bool includeActivity, CancellationToken ct)
        => new(0, 0, 0, 0, 0, 0, 0,
            await db.Universities.CountAsync(u => u.Status != PublishStatus.Archived, ct),
            await db.BlogPosts.CountAsync(b => b.Status == PublishStatus.Published, ct),
            await db.Testimonials.CountAsync(t => t.ApprovalStatus == ApprovalStatus.Pending, ct), [], [], [], []);
}

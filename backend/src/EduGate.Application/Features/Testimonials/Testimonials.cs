using EduGate.Application.Abstractions;
using EduGate.Application.Common;
using EduGate.Application.Features.Shared;
using EduGate.Domain.Common;
using EduGate.Domain.Entities;
using EduGate.Domain.Enums;
using FluentValidation;
using Microsoft.EntityFrameworkCore;

namespace EduGate.Application.Features.Testimonials;

public sealed record PublicTestimonialDto(int Id, string StudentName, string? UniversityName, DestinationCountry? Country, string Feedback, MediaRefDto? Image, bool IsFeatured);
public sealed record TestimonialDto(int Id, string StudentName, string? UniversityName, DestinationCountry? Country, string Feedback, MediaRefDto? Image, ApprovalStatus ApprovalStatus,
    DateTime? ApprovedAt, string? ApprovedBy, bool IsFeatured, PublishStatus Status, int SortOrder, DateTime UpdatedAt);
public sealed record TestimonialRequest(string StudentName, string? UniversityName, DestinationCountry? Country, string Feedback, int? StudentImageId, bool IsFeatured, PublishStatus Status, int SortOrder);
public sealed record ApprovalRequest(ApprovalStatus Status);

public sealed class TestimonialRequestValidator : AbstractValidator<TestimonialRequest>
{
    public TestimonialRequestValidator()
    {
        RuleFor(x => x.StudentName).NotEmpty().MaximumLength(120);
        RuleFor(x => x.UniversityName).MaximumLength(200);
        RuleFor(x => x.Country).IsInEnum().When(x => x.Country.HasValue);
        RuleFor(x => x.Feedback).NotEmpty().MaximumLength(3000);
        RuleFor(x => x.Status).IsInEnum();
    }
}

public sealed class TestimonialService(IAppDbContext db, ICurrentUser user, IClock clock)
{
    private static TestimonialDto Map(Testimonial t) => new(t.Id, t.StudentName, t.UniversityName, t.Country, t.Feedback, MediaMap.Ref(t.StudentImage), t.ApprovalStatus, t.ApprovedAt, t.ApprovedBy, t.IsFeatured, t.Status, t.SortOrder, t.UpdatedAt);

    /// <summary>Only Approved + Published testimonials are ever returned publicly.</summary>
    public async Task<List<PublicTestimonialDto>> ListPublicAsync(DestinationCountry? country, bool? featured, int take, CancellationToken ct = default)
    {
        var q = db.Testimonials.AsNoTracking().Include(t => t.StudentImage).Where(t => t.ApprovalStatus == ApprovalStatus.Approved && t.Status == PublishStatus.Published);
        if (country.HasValue) q = q.Where(t => t.Country == country);
        if (featured == true) q = q.Where(t => t.IsFeatured);
        var list = await q.OrderByDescending(t => t.IsFeatured).ThenBy(t => t.SortOrder).Take(Math.Clamp(take, 1, 100)).ToListAsync(ct);
        return list.Select(t => new PublicTestimonialDto(t.Id, t.StudentName, t.UniversityName, t.Country, t.Feedback, MediaMap.Ref(t.StudentImage), t.IsFeatured)).ToList();
    }

    public async Task<PagedResult<TestimonialDto>> ListAdminAsync(PagedQuery pq, ApprovalStatus? approval, DestinationCountry? country, CancellationToken ct = default)
    {
        var q = db.Testimonials.AsNoTracking().Include(t => t.StudentImage).AsQueryable();
        if (!string.IsNullOrWhiteSpace(pq.Search)) q = q.Where(t => t.StudentName.Contains(pq.Search) || t.Feedback.Contains(pq.Search) || (t.UniversityName != null && t.UniversityName.Contains(pq.Search)));
        if (approval.HasValue) q = q.Where(t => t.ApprovalStatus == approval);
        if (country.HasValue) q = q.Where(t => t.Country == country);
        var page = await q.OrderBy(t => t.SortOrder).ThenBy(t => t.Id).ToPagedAsync(pq.Page, pq.PageSize, ct);
        return new PagedResult<TestimonialDto> { Items = page.Items.Select(Map).ToList(), Page = page.Page, PageSize = page.PageSize, TotalCount = page.TotalCount };
    }

    public async Task<TestimonialDto> GetAsync(int id, CancellationToken ct = default)
        => Map(await db.Testimonials.AsNoTracking().Include(t => t.StudentImage).FirstOrDefaultAsync(t => t.Id == id, ct) ?? throw new NotFoundException("Testimonial"));

    private async Task Apply(Testimonial t, TestimonialRequest r, CancellationToken ct)
    {
        if (r.StudentImageId is int mid && !await db.MediaFiles.AnyAsync(m => m.Id == mid, ct)) throw new AppException("validation_failed", "Image does not exist.");
        t.StudentName = r.StudentName.Trim(); t.UniversityName = r.UniversityName?.Trim(); t.Country = r.Country; t.Feedback = r.Feedback.Trim();
        t.StudentImageId = r.StudentImageId; t.IsFeatured = r.IsFeatured; t.Status = r.Status; t.SortOrder = r.SortOrder;
    }

    public async Task<TestimonialDto> CreateAsync(TestimonialRequest r, CancellationToken ct = default)
    {
        var t = new Testimonial { ApprovalStatus = ApprovalStatus.Pending };   // always starts unapproved
        await Apply(t, r, ct); db.Testimonials.Add(t); await db.SaveChangesAsync(ct); return await GetAsync(t.Id, ct);
    }

    public async Task<TestimonialDto> UpdateAsync(int id, TestimonialRequest r, CancellationToken ct = default)
    {
        var t = await db.Testimonials.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Testimonial");
        var contentChanged = t.Feedback != r.Feedback.Trim() || t.StudentName != r.StudentName.Trim();
        await Apply(t, r, ct);
        if (contentChanged && t.ApprovalStatus == ApprovalStatus.Approved && !(user.IsInRole(Roles.Admin) || user.IsInRole(Roles.SuperAdmin)))
        { t.ApprovalStatus = ApprovalStatus.Pending; t.ApprovedAt = null; t.ApprovedBy = null; }   // editors cannot keep approval after changing the words
        await db.SaveChangesAsync(ct); return await GetAsync(id, ct);
    }

    /// <summary>Endpoint is restricted to Admin/SuperAdmin by authorization policy.</summary>
    public async Task<TestimonialDto> SetApprovalAsync(int id, ApprovalStatus status, CancellationToken ct = default)
    {
        var t = await db.Testimonials.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Testimonial");
        t.ApprovalStatus = status;
        t.ApprovedAt = status == ApprovalStatus.Approved ? clock.UtcNow : null;
        t.ApprovedBy = status == ApprovalStatus.Approved ? user.Email : null;
        await db.SaveChangesAsync(ct); return await GetAsync(id, ct);
    }

    public async Task DeleteAsync(int id, CancellationToken ct = default)
    {
        var t = await db.Testimonials.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Testimonial");
        db.Testimonials.Remove(t); await db.SaveChangesAsync(ct);
    }
}

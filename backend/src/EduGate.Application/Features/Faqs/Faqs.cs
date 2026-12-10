using EduGate.Application.Abstractions;
using EduGate.Application.Common;
using EduGate.Application.Features.Shared;
using EduGate.Domain.Entities;
using EduGate.Domain.Enums;
using FluentValidation;
using Microsoft.EntityFrameworkCore;

namespace EduGate.Application.Features.Faqs;

public sealed record FaqDto(int Id, string Category, string Question, string AnswerHtml, int SortOrder, PublishStatus Status, int? DestinationId);
public sealed record FaqRequest(string Category, string Question, string AnswerHtml, int? SortOrder, PublishStatus Status, int? DestinationId);

public sealed class FaqRequestValidator : AbstractValidator<FaqRequest>
{
    public FaqRequestValidator()
    {
        RuleFor(x => x.Category).NotEmpty().MaximumLength(80);
        RuleFor(x => x.Question).NotEmpty().MaximumLength(400);
        RuleFor(x => x.AnswerHtml).NotEmpty().MaximumLength(20_000);
        RuleFor(x => x.Status).IsInEnum();
    }
}

public sealed class FaqService(IAppDbContext db)
{
    private static FaqDto Map(Faq f) => new(f.Id, f.Category, f.Question, f.AnswerHtml, f.SortOrder, f.Status, f.DestinationId);

    public async Task<List<FaqDto>> ListPublicAsync(string? category, string? destinationSlug, CancellationToken ct = default)
    {
        var q = db.Faqs.AsNoTracking().Where(f => f.Status == PublishStatus.Published);
        if (!string.IsNullOrWhiteSpace(category)) q = q.Where(f => f.Category == category);
        if (!string.IsNullOrWhiteSpace(destinationSlug)) q = q.Where(f => f.Destination!.Slug == destinationSlug);
        else q = q.Where(f => f.DestinationId == null);   // general FAQs only unless a destination is requested
        return (await q.OrderBy(f => f.Category).ThenBy(f => f.SortOrder).ToListAsync(ct)).Select(Map).ToList();
    }

    public async Task<PagedResult<FaqDto>> ListAdminAsync(PagedQuery pq, string? category, int? destinationId, PublishStatus? status, CancellationToken ct = default)
    {
        var q = db.Faqs.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(pq.Search)) q = q.Where(f => f.Question.Contains(pq.Search) || f.AnswerHtml.Contains(pq.Search));
        if (!string.IsNullOrWhiteSpace(category)) q = q.Where(f => f.Category == category);
        if (destinationId is int d) q = q.Where(f => f.DestinationId == d);
        if (status is PublishStatus st) q = q.Where(f => f.Status == st);
        return await q.OrderBy(f => f.DestinationId).ThenBy(f => f.Category).ThenBy(f => f.SortOrder).Select(f => Map(f)).ToPagedAsync(pq.Page, pq.PageSize, ct);
    }

    private async Task Apply(Faq f, FaqRequest r, CancellationToken ct)
    {
        if (r.DestinationId is int did && !await db.Destinations.AnyAsync(d => d.Id == did, ct)) throw new AppException("validation_failed", "Destination does not exist.");
        f.Category = r.Category.Trim(); f.Question = r.Question.Trim(); f.AnswerHtml = Html.Sanitize(r.AnswerHtml) ?? string.Empty;
        f.Status = r.Status; f.DestinationId = r.DestinationId;
        if (r.SortOrder is int so) f.SortOrder = so;
    }

    public async Task<FaqDto> CreateAsync(FaqRequest r, CancellationToken ct = default)
    {
        var f = new Faq(); await Apply(f, r, ct);
        if (r.SortOrder is null) f.SortOrder = (await db.Faqs.MaxAsync(x => (int?)x.SortOrder, ct) ?? 0) + 1;
        db.Faqs.Add(f); await db.SaveChangesAsync(ct); return Map(f);
    }

    public async Task<FaqDto> GetAsync(int id, CancellationToken ct = default) => Map(await db.Faqs.AsNoTracking().FirstOrDefaultAsync(f => f.Id == id, ct) ?? throw new NotFoundException("FAQ"));

    public async Task<FaqDto> UpdateAsync(int id, FaqRequest r, CancellationToken ct = default)
    {
        var f = await db.Faqs.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("FAQ");
        await Apply(f, r, ct); await db.SaveChangesAsync(ct); return Map(f);
    }

    public async Task DeleteAsync(int id, CancellationToken ct = default)
    {
        var f = await db.Faqs.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("FAQ");
        db.Faqs.Remove(f); await db.SaveChangesAsync(ct);
    }

    /// <summary>Re-numbers SortOrder following the supplied id order.</summary>
    public async Task ReorderAsync(IReadOnlyList<int> ids, CancellationToken ct = default)
    {
        var items = await db.Faqs.Where(f => ids.Contains(f.Id)).ToListAsync(ct);
        for (var i = 0; i < ids.Count; i++) { var f = items.FirstOrDefault(x => x.Id == ids[i]); if (f is not null) f.SortOrder = i + 1; }
        await db.SaveChangesAsync(ct);
    }
}

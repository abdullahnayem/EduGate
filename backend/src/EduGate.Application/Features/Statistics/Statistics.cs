using EduGate.Application.Abstractions;
using EduGate.Application.Common;
using EduGate.Domain.Entities;
using EduGate.Domain.Enums;
using FluentValidation;
using Microsoft.EntityFrameworkCore;

namespace EduGate.Application.Features.Statistics;

public sealed record PublicStatisticDto(int Id, string Label, string Value, string? Description);
public sealed record StatisticDto(int Id, string Label, string Value, string? Description, string? SourceNote, bool IsVerified, DateTime? VerifiedAt, string? VerifiedBy, PublishStatus Status, int SortOrder);
public sealed record StatisticRequest(string Label, string Value, string? Description, string? SourceNote, PublishStatus Status, int SortOrder);

public sealed class StatisticRequestValidator : AbstractValidator<StatisticRequest>
{
    public StatisticRequestValidator()
    {
        RuleFor(x => x.Label).NotEmpty().MaximumLength(120);
        RuleFor(x => x.Value).NotEmpty().MaximumLength(40);
        RuleFor(x => x.Description).MaximumLength(300);
        RuleFor(x => x.SourceNote).MaximumLength(500);
        RuleFor(x => x.Status).IsInEnum();
    }
}

public sealed class StatisticService(IAppDbContext db, ICurrentUser user, IClock clock)
{
    private static StatisticDto Map(Statistic s) => new(s.Id, s.Label, s.Value, s.Description, s.SourceNote, s.IsVerified, s.VerifiedAt, s.VerifiedBy, s.Status, s.SortOrder);

    /// <summary>Public numbers: only rows that are Verified AND Published, plus numbers computed live from the database.</summary>
    public async Task<List<PublicStatisticDto>> ListPublicAsync(CancellationToken ct = default)
    {
        var rows = await db.Statistics.AsNoTracking().Where(s => s.IsVerified && s.Status == PublishStatus.Published).OrderBy(s => s.SortOrder)
            .Select(s => new PublicStatisticDto(s.Id, s.Label, s.Value, s.Description)).ToListAsync(ct);
        var unis = await db.Universities.CountAsync(u => u.Status == PublishStatus.Published, ct);
        var computed = new List<PublicStatisticDto>();
        if (unis > 0) computed.Add(new(-1, "Partner institutions listed", unis.ToString(), "Universities and language schools currently published on this site"));
        computed.Add(new(-2, "Destinations", "3", "United Kingdom, Australia and Japan"));
        return computed.Concat(rows).ToList();
    }

    public async Task<List<StatisticDto>> ListAdminAsync(CancellationToken ct = default)
        => (await db.Statistics.AsNoTracking().OrderBy(s => s.SortOrder).ToListAsync(ct)).Select(Map).ToList();

    public async Task<StatisticDto> CreateAsync(StatisticRequest r, CancellationToken ct = default)
    {
        var s = new Statistic { IsVerified = false };
        Apply(s, r); s.Status = PublishStatus.Draft;   // never publishable until verified
        db.Statistics.Add(s); await db.SaveChangesAsync(ct); return Map(s);
    }

    private static void Apply(Statistic s, StatisticRequest r)
    { s.Label = r.Label.Trim(); s.Value = r.Value.Trim(); s.Description = r.Description?.Trim(); s.SourceNote = r.SourceNote?.Trim(); s.Status = r.Status; s.SortOrder = r.SortOrder; }

    public async Task<StatisticDto> UpdateAsync(int id, StatisticRequest r, CancellationToken ct = default)
    {
        var s = await db.Statistics.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Statistic");
        var valueChanged = s.Value != r.Value.Trim() || s.Label != r.Label.Trim();
        Apply(s, r);
        if (valueChanged) { s.IsVerified = false; s.VerifiedAt = null; s.VerifiedBy = null; s.Status = PublishStatus.Draft; }   // changed numbers must be re-verified
        if (!s.IsVerified && s.Status == PublishStatus.Published) throw new AppException("validation_failed", "A statistic must be verified before it can be published.");
        await db.SaveChangesAsync(ct); return Map(s);
    }

    /// <summary>Restricted to Admin/SuperAdmin by policy. Requires a source note as evidence.</summary>
    public async Task<StatisticDto> SetVerifiedAsync(int id, bool verified, CancellationToken ct = default)
    {
        var s = await db.Statistics.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Statistic");
        if (verified && string.IsNullOrWhiteSpace(s.SourceNote)) throw new AppException("validation_failed", "Add a source/evidence note before marking a statistic as verified.");
        s.IsVerified = verified; s.VerifiedAt = verified ? clock.UtcNow : null; s.VerifiedBy = verified ? user.Email : null;
        if (!verified) s.Status = PublishStatus.Draft;
        await db.SaveChangesAsync(ct); return Map(s);
    }

    public async Task DeleteAsync(int id, CancellationToken ct = default)
    {
        var s = await db.Statistics.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Statistic");
        db.Statistics.Remove(s); await db.SaveChangesAsync(ct);
    }
}

using System.Text.Json;
using EduGate.Application.Abstractions;
using EduGate.Domain.Common;
using EduGate.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace EduGate.Infrastructure.Persistence;

/// <summary>Stamps CreatedAt/UpdatedAt (UTC) + CreatedBy/UpdatedBy and writes AuditLog rows for IAuditedEntity changes.</summary>
public sealed class AuditSaveChangesInterceptor(ICurrentUser user, IClock clock) : SaveChangesInterceptor
{
    private sealed record Pending(EntityEntry Entry, string Action, string EntityType, string? Changes);
    private readonly List<Pending> _pending = [];
    private static readonly HashSet<string> Ignored = ["UpdatedAt", "UpdatedBy", "CreatedAt", "CreatedBy"];

    public override InterceptionResult<int> SavingChanges(DbContextEventData e, InterceptionResult<int> result) { Stamp(e.Context); return result; }
    public override ValueTask<InterceptionResult<int>> SavingChangesAsync(DbContextEventData e, InterceptionResult<int> result, CancellationToken ct = default) { Stamp(e.Context); return ValueTask.FromResult(result); }

    private void Stamp(DbContext? ctx)
    {
        if (ctx is null) return;
        _pending.Clear();
        var now = clock.UtcNow; var who = user.Email;
        foreach (var entry in ctx.ChangeTracker.Entries().ToList())
        {
            if (entry.Entity is BaseEntity be)
            {
                if (entry.State == EntityState.Added) { be.CreatedAt = be.CreatedAt == default ? now : be.CreatedAt; be.UpdatedAt = now; be.CreatedBy ??= who; be.UpdatedBy = who; }
                else if (entry.State == EntityState.Modified) { be.UpdatedAt = now; be.UpdatedBy = who; entry.Property(nameof(BaseEntity.CreatedAt)).IsModified = false; entry.Property(nameof(BaseEntity.CreatedBy)).IsModified = false; }
            }
            else if (entry.Entity is EnquiryStatusHistory h && entry.State == EntityState.Added && h.CreatedAt == default) h.CreatedAt = now;
            else if (entry.Entity is ApplicationUser u && entry.State == EntityState.Added && u.CreatedAt == default) u.CreatedAt = now;

            if (!Seeding.AuditContext.Suppress.Value && entry.Entity is IAuditedEntity && entry.State is EntityState.Added or EntityState.Modified or EntityState.Deleted)
            {
                var action = entry.State switch { EntityState.Added => "Create", EntityState.Modified => "Update", _ => "Delete" };
                string? changes = null;
                if (entry.State == EntityState.Modified)
                {
                    var names = entry.Properties.Where(p => p.IsModified && !Ignored.Contains(p.Metadata.Name)).Select(p => p.Metadata.Name).ToList();
                    if (names.Count == 0) continue;   // nothing meaningful changed
                    changes = JsonSerializer.Serialize(names);
                }
                _pending.Add(new Pending(entry, action, entry.Entity.GetType().Name, changes));
            }
        }
    }

    public override int SavedChanges(SaveChangesCompletedEventData e, int result) { Flush(e.Context, false).GetAwaiter().GetResult(); return result; }
    public override async ValueTask<int> SavedChangesAsync(SaveChangesCompletedEventData e, int result, CancellationToken ct = default) { await Flush(e.Context, true, ct); return result; }

    private async Task Flush(DbContext? ctx, bool async, CancellationToken ct = default)
    {
        if (ctx is null || _pending.Count == 0) return;
        var items = _pending.ToList(); _pending.Clear();
        foreach (var p in items)
        {
            var key = p.Entry.Properties.FirstOrDefault(x => x.Metadata.IsPrimaryKey())?.CurrentValue?.ToString();
            ctx.Set<AuditLog>().Add(new AuditLog { Action = p.Action, EntityType = p.EntityType, EntityId = key, Changes = p.Changes, UserId = user.UserId, UserEmail = user.Email, IpAddress = user.IpAddress, CreatedAt = clock.UtcNow });
        }
        if (async) await ctx.SaveChangesAsync(ct); else ctx.SaveChanges();
    }
}

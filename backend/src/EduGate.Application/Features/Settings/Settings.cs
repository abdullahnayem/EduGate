using EduGate.Application.Abstractions;
using EduGate.Application.Common;
using EduGate.Application.Features.Shared;
using EduGate.Domain.Entities;
using FluentValidation;
using Microsoft.EntityFrameworkCore;

namespace EduGate.Application.Features.Settings;

public sealed record SettingDto(string Key, string? Value, string Group, bool IsPublic, string? Description);
public sealed record SettingUpdate(string Key, string? Value);
public sealed record SettingsUpdateRequest(List<SettingUpdate> Settings);
public sealed record PublicSettingsDto(Dictionary<string, string?> Settings, MediaRefDto? Logo, MediaRefDto? DefaultOgImage);

/// <summary>Registry of every allowed setting. Only keys marked public are ever returned by the public API.</summary>
public static class SettingKeys
{
    public sealed record Def(string Group, bool IsPublic, string Description, string? Default = null);

    public static readonly IReadOnlyDictionary<string, Def> All = new Dictionary<string, Def>
    {
        ["Company.Name"] = new("Company", true, "Company name", "EduGate International"),
        ["Company.Tagline"] = new("Company", true, "Tagline", "Building Pathways to International Success"),
        ["Company.LogoMediaId"] = new("Company", true, "Logo (media library id)"),
        ["Contact.PhoneUk"] = new("Contact", true, "UK phone"),
        ["Contact.PhoneBd"] = new("Contact", true, "Bangladesh phone"),
        ["Contact.Email"] = new("Contact", true, "Public contact email"),
        ["Contact.WhatsApp"] = new("Contact", true, "WhatsApp number (digits only, with country code)"),
        ["Contact.AddressUk"] = new("Contact", true, "UK head office address"),
        ["Contact.AddressBd"] = new("Contact", true, "Bangladesh office address"),
        ["Contact.AddressJp"] = new("Contact", true, "Japan office address"),
        ["Contact.Hours"] = new("Contact", true, "Opening hours"),
        ["Social.Facebook"] = new("Social", true, "Facebook URL"),
        ["Social.Messenger"] = new("Social", true, "Messenger URL"),
        ["Social.Instagram"] = new("Social", true, "Instagram URL"),
        ["Social.LinkedIn"] = new("Social", true, "LinkedIn URL"),
        ["Social.YouTube"] = new("Social", true, "YouTube URL"),
        ["Social.TikTok"] = new("Social", true, "TikTok URL"),
        ["Footer.About"] = new("Footer", true, "Footer blurb"),
        ["Footer.Copyright"] = new("Footer", true, "Copyright line"),
        ["Seo.DefaultTitle"] = new("SEO", true, "Default <title>"),
        ["Seo.DefaultDescription"] = new("SEO", true, "Default meta description"),
        ["Seo.DefaultOgImageId"] = new("SEO", true, "Default social-share image (media id)"),
        ["Notifications.AdminEmails"] = new("Notifications", false, "Comma-separated emails that receive new-lead alerts"),
        ["Notifications.SendStudentAcknowledgement"] = new("Notifications", false, "true/false — send acknowledgement email to students", "true"),
    };

    public static readonly string[] MediaIdKeys = ["Company.LogoMediaId", "Seo.DefaultOgImageId"];
}

public sealed class SettingsUpdateValidator : AbstractValidator<SettingsUpdateRequest>
{
    public SettingsUpdateValidator()
    {
        RuleFor(x => x.Settings).NotNull().Must(s => s.Count <= 60);
        RuleForEach(x => x.Settings).ChildRules(r =>
        {
            r.RuleFor(s => s.Key).Must(k => SettingKeys.All.ContainsKey(k)).WithMessage("Unknown setting key.");
            r.RuleFor(s => s.Value).MaximumLength(2000);
        });
    }
}

public sealed class SettingsService(IAppDbContext db)
{
    public async Task<PublicSettingsDto> GetPublicAsync(CancellationToken ct = default)
    {
        var publicKeys = SettingKeys.All.Where(k => k.Value.IsPublic).Select(k => k.Key).ToList();
        var rows = await db.SiteSettings.AsNoTracking().Where(s => publicKeys.Contains(s.Key) && s.IsPublic).ToListAsync(ct);
        var dict = publicKeys.ToDictionary(k => k, k => rows.FirstOrDefault(r => r.Key == k)?.Value ?? SettingKeys.All[k].Default);
        var ids = SettingKeys.MediaIdKeys.Select(k => int.TryParse(dict.GetValueOrDefault(k), out var i) ? i : (int?)null).ToList();
        var mids = ids.Where(i => i.HasValue).Select(i => i!.Value).ToList();
        var media = await db.MediaFiles.AsNoTracking().Where(m => mids.Contains(m.Id)).ToListAsync(ct);
        MediaRefDto? Find(int? id) => id is null ? null : MediaMap.Ref(media.FirstOrDefault(m => m.Id == id));
        foreach (var k in SettingKeys.MediaIdKeys) dict.Remove(k);
        return new PublicSettingsDto(dict, Find(ids[0]), Find(ids[1]));
    }

    public async Task<List<SettingDto>> GetAdminAsync(CancellationToken ct = default)
    {
        var rows = await db.SiteSettings.AsNoTracking().ToListAsync(ct);
        return SettingKeys.All.Select(k => new SettingDto(k.Key, rows.FirstOrDefault(r => r.Key == k.Key)?.Value ?? k.Value.Default, k.Value.Group, k.Value.IsPublic, k.Value.Description)).ToList();
    }

    public async Task<string?> GetValueAsync(string key, CancellationToken ct = default)
        => (await db.SiteSettings.AsNoTracking().Where(s => s.Key == key).Select(s => s.Value).FirstOrDefaultAsync(ct)) ?? SettingKeys.All.GetValueOrDefault(key)?.Default;

    public async Task UpdateAsync(IEnumerable<SettingUpdate> updates, CancellationToken ct = default)
    {
        var list = updates.ToList();
        var keys = list.Select(u => u.Key).ToList();
        var existing = await db.SiteSettings.Where(s => keys.Contains(s.Key)).ToListAsync(ct);
        foreach (var u in list)
        {
            if (!SettingKeys.All.TryGetValue(u.Key, out var def)) throw new AppException("validation_failed", $"Unknown setting '{u.Key}'.");
            var value = string.IsNullOrWhiteSpace(u.Value) ? null : u.Value.Trim();
            if (SettingKeys.MediaIdKeys.Contains(u.Key) && value is not null)
            {
                if (!int.TryParse(value, out var mid) || !await db.MediaFiles.AnyAsync(m => m.Id == mid, ct))
                    throw new AppException("validation_failed", $"'{u.Key}' must be the id of an existing media file.");
            }
            if (u.Key.StartsWith("Social.") && value is not null && !(Uri.TryCreate(value, UriKind.Absolute, out var uri) && uri.Scheme is "http" or "https"))
                throw new AppException("validation_failed", $"'{u.Key}' must be a valid http(s) URL.");
            var row = existing.FirstOrDefault(e => e.Key == u.Key);
            if (row is null) { row = new SiteSetting { Key = u.Key }; db.SiteSettings.Add(row); }
            row.Value = value; row.Group = def.Group; row.IsPublic = def.IsPublic; row.Description = def.Description;
        }
        await db.SaveChangesAsync(ct);
    }
}

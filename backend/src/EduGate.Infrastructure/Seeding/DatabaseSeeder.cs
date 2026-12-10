using System.Text.Json;
using EduGate.Application.Abstractions;
using EduGate.Application.Common;
using EduGate.Domain.Common;
using EduGate.Domain.Entities;
using EduGate.Domain.Enums;
using EduGate.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace EduGate.Infrastructure.Seeding;

public sealed class SeedOptions { public string? Path { get; set; } }

/// <summary>Per-async-flow switch so bulk seeding does not flood the audit log.</summary>
public static class AuditContext { public static readonly AsyncLocal<bool> Suppress = new(); }

/// <summary>
/// Idempotent importer for verified legacy content (database/seed/*.json). Re-running only inserts what is missing and
/// never overwrites edits made in the admin dashboard.
/// </summary>
public sealed class DatabaseSeeder(AppDbContext db, RoleManager<ApplicationRole> roles, IFileStorage storage, IImageProcessor images, IOptions<SeedOptions> opts, ILogger<DatabaseSeeder> log)
{
    private string Dir => opts.Value.Path is { Length: > 0 } p ? p : Path.Combine(AppContext.BaseDirectory, "Seed");
    private static readonly JsonSerializerOptions J = new() { PropertyNameCaseInsensitive = true };
    private readonly Dictionary<string, int> _media = [];

    private T? Load<T>(string file) { var p = Path.Combine(Dir, file); return File.Exists(p) ? JsonSerializer.Deserialize<T>(File.ReadAllText(p), J) : default; }

    public async Task SeedAsync(CancellationToken ct = default)
    {
        AuditContext.Suppress.Value = true;
        try
        {
            if (!Directory.Exists(Dir)) { log.LogWarning("Seed directory {Dir} not found; seeding roles/settings only", Dir); }
            await SeedRoles();
            var company = Load<CompanyDto>("company.json");
            await SeedSettings(company, ct);
            await SeedPages(company, ct);
            await SeedDestinations(ct);
            await SeedServices(ct);
            await SeedFaqs(ct);
            await SeedUniversities(ct);
            await SeedBlogs(ct);
            await SeedTestimonials(ct);
            await SeedStatistics(ct);
            await SeedRedirects(ct);
            log.LogInformation("Seeding complete");
        }
        finally { AuditContext.Suppress.Value = false; }
    }

    private async Task SeedRoles() { foreach (var r in Roles.All) if (!await roles.RoleExistsAsync(r)) await roles.CreateAsync(new ApplicationRole(r)); }

    // ---------- media ----------
    private async Task<int?> Media(string? file, string alt, CancellationToken ct)
    {
        if (string.IsNullOrEmpty(file)) return null;
        if (_media.TryGetValue(file, out var cached)) return cached;
        var existing = await db.MediaFiles.Where(m => m.Folder == "seed" && m.OriginalFileName == file).Select(m => (int?)m.Id).FirstOrDefaultAsync(ct);
        if (existing is int id) { _media[file] = id; return id; }
        var path = Path.Combine(Dir, "media", file);
        if (!File.Exists(path)) { log.LogWarning("Seed media {File} missing", file); return null; }
        await using var fs = File.OpenRead(path);
        var proc = images.Process(fs, 2560);
        if (proc is null) { log.LogWarning("Seed media {File} could not be decoded", file); return null; }
        var guid = Guid.NewGuid().ToString("N"); var now = DateTime.UtcNow;
        var key = $"{now:yyyy/MM}/{guid}{proc.Extension}";
        await storage.SaveAsync(key, new MemoryStream(proc.Data), ct);
        string? thumbKey = null; var thumb = images.CreateThumbnail(proc.Data, 400);
        if (thumb is not null) { thumbKey = $"{now:yyyy/MM}/{guid}_thumb{thumb.Extension}"; await storage.SaveAsync(thumbKey, new MemoryStream(thumb.Data), ct); }
        var m = new MediaFile { StoredFileName = guid + proc.Extension, OriginalFileName = file, ContentType = proc.ContentType, SizeBytes = proc.Data.LongLength, Width = proc.Width, Height = proc.Height,
            AltText = alt, StoragePath = key, ThumbnailPath = thumbKey, Sha256 = Hashing.Sha256Hex(file), Folder = "seed" };
        db.MediaFiles.Add(m); await db.SaveChangesAsync(ct); _media[file] = m.Id; return m.Id;
    }

    // ---------- settings ----------
    private async Task SeedSettings(CompanyDto? c, CancellationToken ct)
    {
        var logo = await Media("edugate-logo.webp", "EduGate International logo", ct);
        var values = new Dictionary<string, string?>
        {
            ["Company.Name"] = "EduGate International", ["Company.Tagline"] = c?.Tagline ?? "Building Pathways to International Success", ["Company.LogoMediaId"] = logo?.ToString(),
            ["Contact.PhoneUk"] = c?.Contact?.PhoneUk, ["Contact.PhoneBd"] = c?.Contact?.PhoneBd, ["Contact.Email"] = c?.Contact?.EmailInfo, ["Contact.WhatsApp"] = c?.Contact?.Whatsapp,
            ["Contact.AddressUk"] = c?.Contact?.HeadOffice, ["Contact.Hours"] = c?.Contact?.Hours, ["Social.Facebook"] = c?.Contact?.Facebook, ["Social.Messenger"] = c?.Contact?.Messenger,
            ["Footer.About"] = "EduGate International guides students from Bangladesh to study in the United Kingdom, Australia and Japan — from first consultation to first day on campus.",
            ["Footer.Copyright"] = "EduGate International. All rights reserved.",
            ["Seo.DefaultTitle"] = "EduGate International — Study in the UK, Australia & Japan from Bangladesh",
            ["Seo.DefaultDescription"] = "Free counselling for Bangladeshi students who want to study in the UK, Australia or Japan: university selection, applications, scholarships and visa guidance.",
            ["Notifications.AdminEmails"] = c?.Contact?.EmailAdmin, ["Notifications.SendStudentAcknowledgement"] = "true",
        };
        var existing = await db.SiteSettings.Select(s => s.Key).ToListAsync(ct);
        foreach (var (key, def) in Application.Features.Settings.SettingKeys.All)
        {
            if (existing.Contains(key)) continue;
            db.SiteSettings.Add(new SiteSetting { Key = key, Value = values.GetValueOrDefault(key) ?? def.Default, Group = def.Group, IsPublic = def.IsPublic, Description = def.Description });
        }
        await db.SaveChangesAsync(ct);
    }

    // ---------- pages ----------
    private async Task<Page> EnsurePage(string slug, string title, string? summary, string? html)
    {
        var p = await db.Pages.Include(x => x.Sections).FirstOrDefaultAsync(x => x.Slug == slug);
        if (p is null) { p = new Page { Slug = slug, Title = title, Summary = summary, HtmlContent = html, Status = PublishStatus.Published }; db.Pages.Add(p); }
        return p;
    }

    private static void Section(Page p, string key, string? title, string? subtitle, string? body, int order, int? media = null)
    {
        if (p.Sections.Any(s => s.Key == key)) return;
        p.Sections.Add(new PageSection { Key = key, Title = title, Subtitle = subtitle, BodyHtml = body is null ? null : $"<p>{System.Net.WebUtility.HtmlEncode(body)}</p>", SortOrder = order, MediaFileId = media });
    }

    private async Task SeedPages(CompanyDto? c, CancellationToken ct)
    {
        var home = await EnsurePage("home", "Home", "Your Global Education Journey Starts Here", null);
        Section(home, "hero", "Your Global Education Journey Starts Here", "Discover world-class education opportunities in the UK, Australia, and Japan with expert guidance from EduGate International.", null, 1);
        Section(home, "why-1", "Guidance from people who have studied abroad", null, "Every member of our administrative team has been an international student. We don't just understand the process — we've lived it.", 10);
        Section(home, "why-2", "Counsellors based in your destination", null, "Our counsellors currently live in the countries they guide students for, so the advice you receive is current and first-hand.", 11);
        Section(home, "why-3", "With you all the way", null, "From your first consultation to your first day on campus, EduGate is by your side — offering complete support, guidance and care throughout your study abroad journey.", 12);
        Section(home, "why-4", "A personal, student-first approach", null, c?.Approach ?? "We provide personalised guidance based on each student's goals, strengths and challenges.", 13);
        Section(home, "how-1", "Free consultation", null, "Talk to a counsellor about your goals, academic background, budget and preferred country. No obligation.", 20);
        Section(home, "how-2", "Choose your country, course & university", null, "We shortlist programmes that fit your profile and explain entry requirements, intakes and costs.", 21);
        Section(home, "how-3", "Apply with confidence", null, "We check your documents, polish your SOP and references, and submit applications directly to the institution.", 22);
        Section(home, "how-4", "Offer, funding & visa guidance", null, "We help you understand your offer, look for scholarships, and prepare visa documents and interview practice. Decisions are made by the institutions and immigration authorities.", 23);
        Section(home, "how-5", "Prepare to fly", null, "Pre-departure orientation, accommodation and travel guidance, so your first day abroad feels familiar.", 24);

        var about = await EnsurePage("about", "About EduGate International", "A fast-growing education consultancy for students who want to study abroad.", null);
        Section(about, "intro", "We are a fast-growing education consultancy", null, "We provide innovative, personalised student consultancy services that transform goals into achievements.", 1);
        Section(about, "vision", "Our vision", null, c?.Vision, 2);
        Section(about, "mission", "Our mission", null, c?.Mission, 3);
        Section(about, "approach", "Our approach", null, c?.Approach, 4);
        Section(about, "leadership-note", "Leadership panel", null, c?.LeadershipNote, 5);
        var i = 0;
        foreach (var t in c?.Team ?? [])
        {
            var m = await Media(t.PhotoFile, t.Name, ct);
            Section(about, $"team-{++i}", t.Name, t.Role, null, 10 + i, m);
        }
        i = 0;
        foreach (var t in c?.Timeline ?? []) Section(about, $"timeline-{++i}", t.Title, $"{t.Date} · {t.Place}", t.Text, 20 + i);

        await EnsurePage("contact", "Contact us", "Talk to an EduGate counsellor.", null);
        var legal = Load<List<LegalDto>>("legal.json")?.FirstOrDefault();
        if (legal is not null) await EnsurePage("policy-and-conditions", legal.Title, null, legal.Html);
        await db.SaveChangesAsync(ct);
    }

    // ---------- destinations ----------
    private sealed record DestSeed(string Country, string Slug, string Name, string? Tagline, string? Summary, string? ThemeColor, List<DestSectionSeed>? Sections, List<DestFaqSeed>? Faqs, SeoSeed? Seo);
    private sealed record DestSectionSeed(string Key, string Title, string? ContentHtml, string? OfficialSourceUrl, string? LastVerifiedOn);
    private sealed record DestFaqSeed(string Question, string AnswerHtml);
    private sealed record SeoSeed(string? Title, string? Description);

    private async Task SeedDestinations(CancellationToken ct)
    {
        var seeds = Load<List<DestSeed>>("destinations.json") ?? [];
        var defaults = new (DestinationCountry C, string Slug, string Name, string Tag, string Color)[]
        {
            (DestinationCountry.UK, "study-in-uk", "Study in the United Kingdom", "World-class universities, one- and two-year postgraduate routes", "#10285f"),
            (DestinationCountry.Australia, "study-in-australia", "Study in Australia", "Quality education in a welcoming, multicultural country", "#0b6e6e"),
            (DestinationCountry.Japan, "study-in-japan", "Study in Japan", "Language schools, universities and a safe, vibrant student life", "#b3202f"),
        };
        var order = 0;
        foreach (var d in defaults)
        {
            order++;
            var seed = seeds.FirstOrDefault(s => string.Equals(s.Country, d.C.ToString(), StringComparison.OrdinalIgnoreCase));
            var dest = await db.Destinations.Include(x => x.Sections).Include(x => x.Faqs).FirstOrDefaultAsync(x => x.Country == d.C, ct);
            if (dest is null)
            {
                dest = new Destination { Country = d.C, Slug = d.Slug, Name = seed?.Name ?? d.Name, Tagline = seed?.Tagline ?? d.Tag, Summary = seed?.Summary, ThemeColor = seed?.ThemeColor ?? d.Color, SortOrder = order,
                    Status = seed is null ? PublishStatus.Draft : PublishStatus.Published };
                db.Destinations.Add(dest);
                var so = 0;
                foreach (var s in seed?.Sections ?? [])
                    dest.Sections.Add(new DestinationSection { Key = s.Key, Title = s.Title, ContentHtml = Html.Sanitize(s.ContentHtml), SortOrder = ++so, IsVisible = true, OfficialSourceUrl = s.OfficialSourceUrl,
                        LastVerifiedOn = DateOnly.TryParse(s.LastVerifiedOn, out var dt) ? dt : null });
                var fo = 0;
                foreach (var f in seed?.Faqs ?? []) dest.Faqs.Add(new Faq { Category = "Destination", Question = f.Question, AnswerHtml = Html.Sanitize(f.AnswerHtml) ?? "", SortOrder = ++fo, Status = PublishStatus.Published });
                await db.SaveChangesAsync(ct);
                if (seed?.Seo is { } seo) { db.SeoMetadata.Add(new SeoMetadata { EntityType = "Destination", EntityId = dest.Id, Title = seo.Title, Description = seo.Description }); await db.SaveChangesAsync(ct); }
            }
        }
    }

    // ---------- services / faqs ----------
    private sealed record ServiceSeed(string Slug, string Title, string Summary, List<string> Offerings, string Icon, int SortOrder);
    private async Task SeedServices(CancellationToken ct)
    {
        foreach (var s in Load<List<ServiceSeed>>("services.json") ?? [])
            if (!await db.Services.AnyAsync(x => x.Slug == s.Slug, ct))
                db.Services.Add(new Service { Slug = s.Slug, Title = s.Title, Summary = s.Summary, Offerings = s.Offerings, Icon = s.Icon, SortOrder = s.SortOrder, Status = PublishStatus.Published });
        await db.SaveChangesAsync(ct);
    }

    private sealed record FaqSeed(string Category, string Question, string Answer, int SortOrder);
    private async Task SeedFaqs(CancellationToken ct)
    {
        foreach (var f in Load<List<FaqSeed>>("faqs.json") ?? [])
            if (!await db.Faqs.AnyAsync(x => x.Question == f.Question && x.DestinationId == null, ct))
                db.Faqs.Add(new Faq { Category = f.Category, Question = f.Question, AnswerHtml = $"<p>{System.Net.WebUtility.HtmlEncode(f.Answer)}</p>", SortOrder = f.SortOrder, Status = PublishStatus.Published });
        await db.SaveChangesAsync(ct);
    }

    // ---------- universities ----------
    private sealed record UniSeed(string Slug, string Name, string Country, string? Website, List<string>? Locations, string? RawLocationText, string? LogoFile, string Type, string? LegacyUrl);
    private static readonly HashSet<string> FeaturedSlugs = ["the-university-of-law-birmingham-campus", "bpp-university", "regent-college-london", "university-of-greenwich", "coventry-university", "anglia-ruskin-university-london",
        "kobe-international-language-school", "kobe-shinnagata-japanese-language-academy", "osaka-tourism-business-japanese-school", "japan-china-language-academy", "asian-international-japanese-language-school"];
    private static readonly HashSet<string> Colleges = ["qa-higher-education", "regent-college-london"];
    private static readonly Dictionary<string, string> JpCities = new()
    { ["kobe-international-language-school"] = "Kobe", ["kobe-shinnagata-japanese-language-academy"] = "Kobe", ["osaka-tourism-business-japanese-school"] = "Osaka", ["japan-china-language-academy"] = "Osaka", ["asian-international-japanese-language-school"] = "Yokohama" };

    private async Task SeedUniversities(CancellationToken ct)
    {
        var seeds = Load<List<UniSeed>>("universities.json") ?? [];
        var existing = (await db.Universities.Select(u => u.Slug).ToListAsync(ct)).ToHashSet();
        var order = 0;
        foreach (var s in seeds)
        {
            order++;
            if (existing.Contains(s.Slug)) continue;
            var country = s.Country.Equals("japan", StringComparison.OrdinalIgnoreCase) ? DestinationCountry.Japan : DestinationCountry.UK;   // denmark/china are never seeded
            var first = s.Locations?.FirstOrDefault()?.Split(',')[0].Trim().TrimEnd('.');
            string? city = country == DestinationCountry.Japan ? JpCities.GetValueOrDefault(s.Slug)
                : first is null || first.Contains("Campus") || first.Contains("University") || first is "Wales" or "Scotland" ? null : first == "Lincion" ? "Lincoln" : first;
            var loc = string.Join("; ", s.Locations ?? []);
            string? region = country == DestinationCountry.UK ? (loc.Contains("Wales") ? "Wales" : loc.Contains("Scotland") ? "Scotland" : "England") : null;
            var logo = await Media(s.LogoFile, $"{s.Name} logo", ct);
            db.Universities.Add(new University
            {
                Name = s.Name, Slug = s.Slug, Country = country, Type = country == DestinationCountry.Japan ? InstitutionType.JapaneseLanguageSchool : Colleges.Contains(s.Slug) ? InstitutionType.College : InstitutionType.University,
                City = city, Region = region, LocationText = string.IsNullOrWhiteSpace(loc) ? null : loc, WebsiteUrl = s.Website, LogoMediaId = logo, Status = PublishStatus.Published,
                IsFeatured = FeaturedSlugs.Contains(s.Slug), SortOrder = order, PartnershipSource = "Listed on the legacy EduGate website (2025)", LegacyUrl = s.LegacyUrl,
            });
        }
        await db.SaveChangesAsync(ct);
    }

    // ---------- blogs ----------
    private sealed record BlogSeed(int LegacyId, string LegacySlug, string LegacyUrl, string Title, string PublishedAt, string Html, string? Excerpt, string? FeaturedImageFile);
    private async Task SeedBlogs(CancellationToken ct)
    {
        var seeds = Load<List<BlogSeed>>("blogs.json") ?? [];
        if (seeds.Count == 0) return;
        BlogCategory Cat(string name) => db.BlogCategories.Local.FirstOrDefault(c => c.Name == name) ?? db.BlogCategories.FirstOrDefault(c => c.Name == name) ?? db.BlogCategories.Add(new BlogCategory { Name = name, Slug = Slugger.From(name) }).Entity;
        foreach (var s in seeds)
        {
            if (await db.BlogPosts.AnyAsync(b => b.LegacySlug == s.LegacySlug, ct)) continue;
            var clean = System.Text.RegularExpressions.Regex.Replace(s.Title, @"^[^\p{L}\p{N}]+", "").Trim();   // drop leading emoji
            var country = clean.Contains("Japan", StringComparison.OrdinalIgnoreCase) ? DestinationCountry.Japan : DestinationCountry.UK;
            var img = await Media(s.FeaturedImageFile, clean, ct);
            var slug = Slugger.From(clean); var n = 2; var baseSlug = slug;
            while (await db.BlogPosts.AnyAsync(b => b.Slug == slug, ct) || db.BlogPosts.Local.Any(b => b.Slug == slug)) slug = $"{baseSlug}-{n++}";
            db.BlogPosts.Add(new BlogPost { Title = clean, Slug = slug, Excerpt = s.Excerpt?.Length > 0 ? Html.StripTags(s.Excerpt, 180) : null, ContentHtml = Html.Sanitize(s.Html) ?? "", FeaturedImageId = img,
                Category = Cat(country == DestinationCountry.Japan ? "Study in Japan" : "Study in the UK"), Country = country, AuthorName = "EduGate International", Status = PublishStatus.Published,
                PublishedAt = DateTime.Parse(s.PublishedAt, null, System.Globalization.DateTimeStyles.AdjustToUniversal | System.Globalization.DateTimeStyles.AssumeUniversal), LegacySlug = s.LegacySlug,
                IsFeatured = s.LegacyId == 14548 });
        }
        await db.SaveChangesAsync(ct);
    }

    // ---------- testimonials / statistics ----------
    private sealed record TestimonialSeed(string Name, string Country, string? University, string Quote, string? LegacyDate, int SortOrder);
    private async Task SeedTestimonials(CancellationToken ct)
    {
        foreach (var t in Load<List<TestimonialSeed>>("testimonials.json") ?? [])
        {
            if (await db.Testimonials.AnyAsync(x => x.StudentName == t.Name && x.Feedback == t.Quote, ct)) continue;
            var country = t.Country.Equals("japan", StringComparison.OrdinalIgnoreCase) ? DestinationCountry.Japan : DestinationCountry.UK;
            db.Testimonials.Add(new Testimonial { StudentName = t.Name, UniversityName = t.University, Country = country, Feedback = t.Quote, SortOrder = t.SortOrder, Status = PublishStatus.Published,
                ApprovalStatus = ApprovalStatus.Pending,   // imported quotes are NOT public until an admin approves them
                LegacyDate = DateOnly.TryParse(t.LegacyDate, out var d) ? d : null });
        }
        await db.SaveChangesAsync(ct);
    }

    private async Task SeedStatistics(CancellationToken ct)
    {
        if (await db.Statistics.AnyAsync(ct)) return;
        const string note = "Claimed on the legacy EduGate website (2025). No supporting evidence supplied — verify before publishing.";
        var rows = new (string L, string V)[] { ("Student satisfaction", "95%"), ("Successful test takers", "3000+"), ("University offers secured", "300+"), ("Visa success rate", "98%"), ("University partnerships", "300+") };
        var i = 0;
        foreach (var (l, v) in rows) db.Statistics.Add(new Statistic { Label = l, Value = v, SourceNote = note, IsVerified = false, Status = PublishStatus.Draft, SortOrder = ++i });
        await db.SaveChangesAsync(ct);
    }

    // ---------- redirects ----------
    private async Task SeedRedirects(CancellationToken ct)
    {
        var map = new List<(string From, string To)>
        {
            ("/country/uk", "/study-in-uk"), ("/country/japan", "/study-in-japan"), ("/country/europe", "/universities"), ("/country/china", "/universities"),
            ("/university", "/universities"), ("/terms-and-conditions", "/policy-and-conditions"), ("/policy-and-conditions-1", "/policy-and-conditions"), ("/wpt-testimonial", "/"),
        };
        foreach (var u in await db.Universities.Where(u => u.LegacyUrl != null).Select(u => new { u.Slug, u.LegacyUrl }).ToListAsync(ct))
            map.Add(("/university/" + u.Slug, "/universities/" + u.Slug));
        foreach (var slug in new[] { "university-of-southern-denmark", "university-of-copenhagen", "aalborg-university", "aarhus-university", "roskilde-university", "copenhagen-business-school", "technical-university-of-denmark-dtu" })
            map.Add(("/university/" + slug, "/universities"));
        foreach (var b in await db.BlogPosts.Where(b => b.LegacySlug != null).Select(b => new { b.Slug, b.LegacySlug }).ToListAsync(ct))
        {
            map.Add(("/" + b.LegacySlug!.ToLowerInvariant(), "/blogs/" + b.Slug));
            map.Add(("/" + Uri.UnescapeDataString(b.LegacySlug), "/blogs/" + b.Slug));
        }
        var have = (await db.Redirects.Select(r => r.FromPath).ToListAsync(ct)).ToHashSet();
        foreach (var (from, to) in map.DistinctBy(m => m.From))
            if (have.Add(from)) db.Redirects.Add(new Redirect { FromPath = from, ToPath = to, StatusCode = 301, IsActive = true });
        // Repair rows created by earlier versions that pointed at the wrong routes.
        foreach (var r in await db.Redirects.Where(r => r.ToPath.StartsWith("/blog/") || r.ToPath == "/success-stories").ToListAsync(ct))
            r.ToPath = r.ToPath == "/success-stories" ? "/" : "/blogs/" + r.ToPath["/blog/".Length..];
        await db.SaveChangesAsync(ct);
    }

    // ---------- DTOs ----------
    private sealed record CompanyDto(string? Tagline, string? Vision, string? Mission, string? Approach, string? LeadershipNote, List<TeamDto>? Team, List<TimelineDto>? Timeline, ContactDto? Contact);
    private sealed record TeamDto(string Name, string Role, string? PhotoFile);
    private sealed record TimelineDto(string Date, string Place, string Title, string Text);
    private sealed record ContactDto(string? HeadOffice, string? PhoneUk, string? PhoneBd, string? Whatsapp, string? EmailInfo, string? EmailAdmin, string? Hours, string? Facebook, string? Messenger);
    private sealed record LegalDto(string Slug, string Title, string Html);
}

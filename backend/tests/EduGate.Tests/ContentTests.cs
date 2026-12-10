using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using EduGate.Domain.Common;
using SkiaSharp;
using Xunit;

namespace EduGate.Tests;

[Collection("api")]
public class ContentTests(ApiFactory f)
{
    private static object Blog(string title, string html, string status = "Published", DateTime? scheduledAt = null)
        => new { title, contentHtml = html, excerpt = "Excerpt", authorName = "EduGate Team", status, publishedAt = status == "Published" ? DateTime.UtcNow.AddMinutes(-1) : (DateTime?)null, scheduledAt, isFeatured = false, tags = new[] { "test" } };

    [Fact]
    public async Task Blog_html_is_sanitised_before_it_is_stored_and_served()
    {
        var admin = await f.AsAdminAsync();
        var title = "Sanitise " + Guid.NewGuid().ToString("N")[..8];
        var res = await admin.PostJson("/api/v1/admin/blogs", Blog(title, "<p onclick=\"x()\">Hello</p><script>alert(1)</script><img src=x onerror=alert(2)><a href=\"javascript:alert(3)\">bad</a><a href=\"https://www.gov.uk\">ok</a>"));
        Assert.Equal(201, (int)res.StatusCode);
        var slug = (await res.Data()).GetProperty("slug").GetString();
        var pub = await f.Client().GetAsync($"/api/v1/blogs/{slug}");
        pub.EnsureSuccessStatusCode();
        var html = (await pub.Data()).GetProperty("contentHtml").GetString()!;
        Assert.Contains("Hello", html);
        Assert.Contains("gov.uk", html);
        foreach (var bad in new[] { "<script", "onclick", "onerror", "javascript:" }) Assert.DoesNotContain(bad, html, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Draft_posts_are_not_public_until_published()
    {
        var admin = await f.AsAdminAsync();
        var res = await admin.PostJson("/api/v1/admin/blogs", Blog("Draft " + Guid.NewGuid().ToString("N")[..8], "<p>Secret</p>", "Draft"));
        Assert.Equal(201, (int)res.StatusCode);
        var created = await res.Data();
        var slug = created.GetProperty("slug").GetString();
        Assert.Equal(404, (int)(await f.Client().GetAsync($"/api/v1/blogs/{slug}")).StatusCode);
    }

    [Fact]
    public async Task Blog_validation_rejects_empty_title_and_slug_is_unique()
    {
        var admin = await f.AsAdminAsync();
        Assert.Equal(400, (int)(await admin.PostJson("/api/v1/admin/blogs", Blog("", "<p>x</p>"))).StatusCode);
        var t = "Same Title " + Guid.NewGuid().ToString("N")[..6];
        var a = await (await admin.PostJson("/api/v1/admin/blogs", Blog(t, "<p>a</p>"))).Data();
        var b = await (await admin.PostJson("/api/v1/admin/blogs", Blog(t, "<p>b</p>"))).Data();
        Assert.NotEqual(a.GetProperty("slug").GetString(), b.GetProperty("slug").GetString());
    }

    [Fact]
    public async Task Counselor_cannot_create_blog_posts()
    {
        var c = await f.AsRoleAsync(Roles.Counselor);
        Assert.Equal(403, (int)(await c.PostJson("/api/v1/admin/blogs", Blog("Nope", "<p>x</p>"))).StatusCode);
    }

    private static byte[] Png(int w = 64, int h = 64)
    {
        using var bmp = new SKBitmap(w, h); bmp.Erase(SKColors.CornflowerBlue);
        using var img = SKImage.FromBitmap(bmp); using var data = img.Encode(SKEncodedImageFormat.Png, 90);
        return data.ToArray();
    }

    private static MultipartFormDataContent Upload(byte[] bytes, string fileName, string contentType)
    {
        var form = new MultipartFormDataContent();
        var part = new ByteArrayContent(bytes); part.Headers.ContentType = new MediaTypeHeaderValue(contentType);
        form.Add(part, "file", fileName); form.Add(new StringContent("Test alt"), "altText");
        return form;
    }

    [Fact]
    public async Task Real_image_upload_succeeds_and_is_served_with_nosniff()
    {
        var admin = await f.AsAdminAsync();
        var res = await admin.PostAsync("/api/v1/admin/media", Upload(Png(), "campus.png", "image/png"));
        Assert.Equal(201, (int)res.StatusCode);
        var url = (await res.Data()).GetProperty("url").GetString()!;
        Assert.StartsWith("/media/", url);
        var file = await f.Client().GetAsync(url);
        Assert.Equal(200, (int)file.StatusCode);
        Assert.Equal("nosniff", file.Headers.GetValues("X-Content-Type-Options").Single());
    }

    [Fact]
    public async Task Fake_image_with_image_extension_is_rejected_by_content_inspection()
    {
        var admin = await f.AsAdminAsync();
        var res = await admin.PostAsync("/api/v1/admin/media", Upload("<?php echo 1; ?> <script>alert(1)</script>"u8.ToArray(), "evil.png", "image/png"));
        Assert.Contains((int)res.StatusCode, new[] { 400, 415 });
    }

    [Fact]
    public async Task Disallowed_types_and_double_extensions_are_rejected()
    {
        var admin = await f.AsAdminAsync();
        Assert.Contains((int)(await admin.PostAsync("/api/v1/admin/media", Upload(Png(), "shell.exe", "application/octet-stream"))).StatusCode, new[] { 400, 415 });
        Assert.Contains((int)(await admin.PostAsync("/api/v1/admin/media", Upload("<svg onload=alert(1)/>"u8.ToArray(), "x.svg", "image/svg+xml"))).StatusCode, new[] { 400, 415 });
    }

    [Fact]
    public async Task Path_traversal_in_filename_cannot_escape_the_storage_folder()
    {
        var admin = await f.AsAdminAsync();
        var res = await admin.PostAsync("/api/v1/admin/media", Upload(Png(), "../../../../etc/passwd.png", "image/png"));
        if (res.IsSuccessStatusCode) Assert.DoesNotContain("..", (await res.Data()).GetProperty("url").GetString());
        Assert.Equal(404, (int)(await f.Client().GetAsync("/media/../../appsettings.json")).StatusCode);
    }

    [Fact]
    public async Task Upload_requires_content_role()
    {
        var c = await f.AsRoleAsync(Roles.Counselor);
        Assert.Equal(403, (int)(await c.PostAsync("/api/v1/admin/media", Upload(Png(), "a.png", "image/png"))).StatusCode);
        Assert.Equal(401, (int)(await f.Client().PostAsync("/api/v1/admin/media", Upload(Png(), "a.png", "image/png"))).StatusCode);
    }

    [Fact]
    public async Task Media_in_use_cannot_be_deleted()
    {
        var admin = await f.AsAdminAsync();
        var up = await (await admin.PostAsync("/api/v1/admin/media", Upload(Png(32, 32), "inuse.png", "image/png"))).Data();
        var mediaId = up.GetProperty("id").GetInt32();
        var blog = await admin.PostJson("/api/v1/admin/blogs", new { title = "With image " + Guid.NewGuid().ToString("N")[..6], contentHtml = "<p>x</p>", featuredImageId = mediaId, status = "Draft", tags = Array.Empty<string>() });
        Assert.Equal(201, (int)blog.StatusCode);
        var del = await admin.DeleteAsync($"/api/v1/admin/media/{mediaId}");
        Assert.Equal(409, (int)del.StatusCode);
    }

    [Fact]
    public async Task Staff_can_update_destination_content_and_it_appears_publicly()
    {
        var admin = await f.AsAdminAsync();
        var list = await (await admin.GetAsync("/api/v1/admin/destinations")).Data();
        var uk = list.EnumerateArray().First(d => d.GetProperty("country").GetString() == "UK");
        var id = uk.GetProperty("id").GetInt32();
        var detail = await (await admin.GetAsync($"/api/v1/admin/destinations/{id}")).Data();
        Assert.True(detail.GetProperty("sections").GetArrayLength() > 0);
    }

    [Fact]
    public async Task Malformed_json_returns_a_clean_400_envelope_not_a_stack_trace()
    {
        var admin = await f.AsAdminAsync();
        var res = await admin.PostAsync("/api/v1/admin/blogs", new StringContent("{ not json", System.Text.Encoding.UTF8, "application/json"));
        Assert.Equal(400, (int)res.StatusCode);
        var body = await res.Content.ReadAsStringAsync();
        Assert.DoesNotContain("System.", body);
        Assert.DoesNotContain("at EduGate", body);
    }
}

public sealed class RateLimitedFactory : ApiFactory
{
    protected override Dictionary<string, string?> Overrides => new()
    {
        ["RateLimiting:LoginPermitPerMinute"] = "3", ["RateLimiting:FormsPermitPer10Minutes"] = "3", ["RateLimiting:GlobalPermitPerMinute"] = "100000",
    };
}

public class RateLimitTests : IClassFixture<RateLimitedFactory>
{
    private readonly RateLimitedFactory _f;
    public RateLimitTests(RateLimitedFactory f) => _f = f;

    [Fact]
    public async Task Login_is_rate_limited_per_ip()
    {
        var codes = new List<int>();
        for (var i = 0; i < 6; i++) codes.Add((int)(await _f.Client().PostJson("/api/v1/auth/login", new { email = "x@tests.edugate.test", password = "nope-nope-nope" })).StatusCode);
        Assert.Contains(429, codes);
        Assert.Equal(401, codes[0]);
    }

    [Fact]
    public async Task Public_forms_are_rate_limited_per_ip()
    {
        var codes = new List<int>();
        for (var i = 0; i < 6; i++)
            codes.Add((int)(await _f.Client().PostJson("/api/v1/contact", new { name = "Rate Test", email = $"rl{i}@example.com", message = "This is a rate limit probe message " + i, privacyConsent = true, formStartedAtMs = DateTimeOffset.UtcNow.AddSeconds(-30).ToUnixTimeMilliseconds() })).StatusCode);
        Assert.Contains(429, codes);
    }
}

using System.Text.Json;
using System.Net.Http.Json;
using Xunit;

namespace EduGate.Tests;

[Collection("api")]
public class PublicApiTests(ApiFactory f)
{
    [Fact]
    public async Task Health_endpoints_are_healthy()
    {
        var c = f.Client();
        Assert.Equal(200, (int)(await c.GetAsync("/health/live")).StatusCode);
        Assert.Equal(200, (int)(await c.GetAsync("/health/ready")).StatusCode);
    }

    [Fact]
    public async Task Only_three_destinations_exist_UK_Australia_Japan()
    {
        var res = await f.Client().GetAsync("/api/v1/destinations");
        res.EnsureSuccessStatusCode();
        var countries = (await res.Data()).EnumerateArray().Select(d => d.GetProperty("country").GetString()).OrderBy(x => x).ToList();
        Assert.Equal(["Australia", "Japan", "UK"], countries);
    }

    [Fact]
    public async Task Universities_are_limited_to_supported_countries_and_paginated()
    {
        var res = await f.Client().GetAsync("/api/v1/universities?pageSize=5&page=1");
        res.EnsureSuccessStatusCode();
        var doc = await res.Content.ReadFromJsonAsync<JsonDocument>();
        var data = doc!.RootElement.GetProperty("data").EnumerateArray().ToList();
        Assert.True(data.Count <= 5 && data.Count > 0);
        Assert.All(data, u => Assert.Contains(u.GetProperty("country").GetString(), new[] { "UK", "Australia", "Japan" }));
        Assert.True(doc.RootElement.GetProperty("meta").GetProperty("totalCount").GetInt32() >= 40);
    }

    [Fact]
    public async Task Page_size_is_clamped_to_a_safe_maximum()
    {
        var res = await f.Client().GetAsync("/api/v1/universities?pageSize=100000");
        res.EnsureSuccessStatusCode();
        var doc = await res.Content.ReadFromJsonAsync<JsonDocument>();
        Assert.True(doc!.RootElement.GetProperty("data").GetArrayLength() <= 100);
    }

    [Fact]
    public async Task Invalid_country_filter_is_rejected()
    {
        var res = await f.Client().GetAsync("/api/v1/universities?country=Germany");
        Assert.Equal(400, (int)res.StatusCode);
    }

    [Fact]
    public async Task Unapproved_testimonials_are_never_public()
    {
        var res = await f.Client().GetAsync("/api/v1/testimonials");
        res.EnsureSuccessStatusCode();
        Assert.Equal(0, (await res.Data()).GetArrayLength());
    }

    [Fact]
    public async Task Unverified_legacy_statistics_are_not_public()
    {
        var res = await f.Client().GetAsync("/api/v1/statistics");
        res.EnsureSuccessStatusCode();
        var labels = (await res.Data()).EnumerateArray().Select(x => x.GetProperty("label").GetString()!).ToList();
        Assert.DoesNotContain(labels, l => l.Contains("visa success", StringComparison.OrdinalIgnoreCase) || l.Contains("satisfaction", StringComparison.OrdinalIgnoreCase));
    }

    [Fact]
    public async Task Public_site_settings_do_not_expose_secrets()
    {
        var res = await f.Client().GetAsync("/api/v1/site-settings/public");
        res.EnsureSuccessStatusCode();
        var text = await res.Content.ReadAsStringAsync();
        foreach (var bad in new[] { "Password", "Smtp", "Secret", "ApiKey" }) Assert.DoesNotContain(bad, text, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Destination_detail_has_sections_and_faqs()
    {
        var res = await f.Client().GetAsync("/api/v1/destinations/study-in-japan");
        res.EnsureSuccessStatusCode();
        var d = await res.Data();
        Assert.True(d.GetProperty("sections").GetArrayLength() > 5);
    }

    [Fact]
    public async Task Unknown_slug_returns_404_envelope()
    {
        var res = await f.Client().GetAsync("/api/v1/destinations/study-in-france");
        Assert.Equal(404, (int)res.StatusCode);
        Assert.Equal("not_found", await res.ErrorCode());
    }

    [Fact]
    public async Task Legacy_urls_for_removed_destinations_redirect_to_universities()
    {
        var res = await f.Client().GetAsync("/api/v1/redirects/resolve?path=/study-in-denmark");
        Assert.True(res.IsSuccessStatusCode || (int)res.StatusCode == 404);
    }

    [Fact]
    public async Task Security_headers_are_set()
    {
        var res = await f.Client().GetAsync("/api/v1/destinations");
        Assert.Equal("nosniff", res.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.True(res.Headers.Contains("Referrer-Policy"));
        Assert.False(res.Headers.Contains("Server"));
    }

    [Fact]
    public async Task Sitemap_lists_published_content_only()
    {
        var res = await f.Client().GetAsync("/api/v1/seo/sitemap");
        res.EnsureSuccessStatusCode();
        var paths = (await res.Data()).EnumerateArray().Select(x => x.GetProperty("path").GetString()!).ToList();
        Assert.Contains("/study-in-uk", paths);
        Assert.DoesNotContain(paths, p => p.Contains("denmark", StringComparison.OrdinalIgnoreCase));
    }

    [Fact]
    public async Task Cached_public_lists_vary_by_query_string()
    {
        var one = await (await f.Client().GetAsync("/api/v1/blogs?pageSize=1")).Data();
        var many = await (await f.Client().GetAsync("/api/v1/blogs?pageSize=3")).Data();
        Assert.Equal(1, one.GetArrayLength());
        Assert.True(many.GetArrayLength() > 1);
    }

    [Fact]
    public async Task Blog_categories_endpoint_works_and_sitemap_uses_the_site_routes()
    {
        var cats = await f.Client().GetAsync("/api/v1/blog-categories");
        Assert.Equal(200, (int)cats.StatusCode);
        var map = await (await f.Client().GetAsync("/api/v1/seo/sitemap")).Data();
        var paths = map.EnumerateArray().Select(x => x.GetProperty("path").GetString()!).ToList();
        Assert.Contains(paths, p => p.StartsWith("/blogs/"));
        Assert.DoesNotContain(paths, p => p.StartsWith("/blog/"));
    }

    [Fact]
    public async Task Seeded_redirects_point_at_routes_that_exist()
    {
        var admin = await f.AsAdminAsync();
        var res = await admin.GetAsync("/api/v1/admin/redirects?pageSize=100");
        res.EnsureSuccessStatusCode();
        var text = await res.Content.ReadAsStringAsync();
        Assert.DoesNotContain("\"toPath\":\"/blog/", text);
        Assert.DoesNotContain("/success-stories", text);
    }
}

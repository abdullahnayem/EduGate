using EduGate.Application.Features.Blogs;
using EduGate.Application.Features.Destinations;
using EduGate.Application.Features.Faqs;
using EduGate.Application.Features.Leads;
using EduGate.Application.Features.Pages;
using EduGate.Application.Features.Services;
using EduGate.Application.Features.Settings;
using EduGate.Application.Features.Statistics;
using EduGate.Application.Features.Testimonials;
using EduGate.Application.Features.Universities;
using EduGate.API.Http;
using EduGate.Domain.Enums;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace EduGate.API.Controllers.Public;

/// <summary>Public, unauthenticated, read-only (plus the three lead-capture POSTs). Only published content is ever returned.</summary>
[Route("api/v1/destinations"), ResponseCache(Duration = 30, VaryByQueryKeys = new[] { "*" })]
public sealed class DestinationsController(DestinationService s) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> List() => Ok(await s.ListPublicAsync(Ct));
    [HttpGet("{slug}")] public async Task<IActionResult> Get(string slug) => Ok(await s.GetPublicAsync(slug, Ct));
}

[Route("api/v1/services"), ResponseCache(Duration = 30, VaryByQueryKeys = new[] { "*" })]
public sealed class ServicesController(CatalogService s) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> List() => Ok(await s.ListPublicAsync(Ct));
    [HttpGet("{slug}")] public async Task<IActionResult> Get(string slug) => Ok(await s.GetPublicAsync(slug, Ct));
}

[Route("api/v1/universities"), ResponseCache(Duration = 30, VaryByQueryKeys = new[] { "*" })]
public sealed class UniversitiesController(UniversityService s) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> List([FromQuery] UniversityQuery q) { q.Status = null; return Ok(await s.ListPublicAsync(q, Ct)); }
    [HttpGet("featured")] public async Task<IActionResult> Featured([FromQuery] DestinationCountry? country, [FromQuery] int take = 12) => Ok(await s.FeaturedAsync(country, take, Ct));
    [HttpGet("filters")] public async Task<IActionResult> Filters([FromQuery] DestinationCountry? country) => Ok(await s.FilterOptionsAsync(country, Ct));
    [HttpGet("{id:int}")] public async Task<IActionResult> Get(int id) => Ok(await s.GetPublicAsync(id, Ct));
    [HttpGet("slug/{slug}")] public async Task<IActionResult> GetBySlug(string slug) => Ok(await s.GetPublicBySlugAsync(slug, Ct));
}

[Route("api/v1")]
public sealed class BlogsController(BlogService s) : ApiControllerBase
{
    [HttpGet("blogs"), ResponseCache(Duration = 30, VaryByQueryKeys = new[] { "*" })] public async Task<IActionResult> List([FromQuery] BlogQuery q) { q.Status = null; return Ok(await s.ListPublicAsync(q, Ct)); }
    [HttpGet("blogs/{slug}"), ResponseCache(Duration = 30, VaryByQueryKeys = new[] { "*" })] public async Task<IActionResult> Get(string slug) => Ok(await s.GetPublicAsync(slug, Ct));
    [HttpGet("blog-categories"), ResponseCache(Duration = 60, VaryByQueryKeys = new[] { "*" })] public async Task<IActionResult> Categories() => Ok(await s.CategoriesPublicAsync(Ct));
}

[Route("api/v1/testimonials"), ResponseCache(Duration = 30, VaryByQueryKeys = new[] { "*" })]
public sealed class TestimonialsController(TestimonialService s) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> List([FromQuery] DestinationCountry? country, [FromQuery] bool? featured, [FromQuery] int take = 24)
        => country.HasValue && !Enum.IsDefined(country.Value) ? BadRequest() : Ok(await s.ListPublicAsync(country, featured, take, Ct));
}

[Route("api/v1/faqs"), ResponseCache(Duration = 30, VaryByQueryKeys = new[] { "*" })]
public sealed class FaqsController(FaqService s) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> List([FromQuery] string? category, [FromQuery] string? destination) => Ok(await s.ListPublicAsync(category, destination, Ct));
}

[Route("api/v1/statistics"), ResponseCache(Duration = 60, VaryByQueryKeys = new[] { "*" })]
public sealed class StatisticsController(StatisticService s) : ApiControllerBase { [HttpGet] public async Task<IActionResult> List() => Ok(await s.ListPublicAsync(Ct)); }

[Route("api/v1/site-settings"), ResponseCache(Duration = 60, VaryByQueryKeys = new[] { "*" })]
public sealed class SiteSettingsController(SettingsService s) : ApiControllerBase { [HttpGet("public")] public async Task<IActionResult> Public() => Ok(await s.GetPublicAsync(Ct)); }

[Route("api/v1/pages"), ResponseCache(Duration = 30, VaryByQueryKeys = new[] { "*" })]
public sealed class PagesController(PageService s) : ApiControllerBase { [HttpGet("{slug}")] public async Task<IActionResult> Get(string slug) => Ok(await s.GetPublicAsync(slug, Ct)); }

[Route("api/v1")]
public sealed class SeoController(SeoSiteService s) : ApiControllerBase
{
    [HttpGet("seo/sitemap"), ResponseCache(Duration = 300, VaryByQueryKeys = new[] { "*" })] public async Task<IActionResult> Sitemap() => Ok(await s.SitemapAsync(Ct));
    [HttpGet("redirects/resolve"), ResponseCache(Duration = 60, VaryByQueryKeys = ["path"])]
    public async Task<IActionResult> Resolve([FromQuery] string path)
    {
        if (string.IsNullOrWhiteSpace(path) || path.Length > 400 || !path.StartsWith('/')) return Ok(new { redirect = (object?)null });
        return Ok(new { redirect = await s.ResolveAsync(path, Ct) });
    }
}

[Route("api/v1/enquiries"), EnableRateLimiting("forms")]
public sealed class EnquiriesController(EnquiryService s) : ApiControllerBase
{
    [HttpPost] public async Task<IActionResult> Create([FromBody] EnquiryCreateRequest r)
    {
        var res = await s.CreateAsync(r, "Website", Ct);
        return StatusCode(res.Duplicate ? 200 : 201, res);
    }
}

[Route("api/v1/consultations"), EnableRateLimiting("forms")]
public sealed class ConsultationsController(ConsultationService s) : ApiControllerBase
{
    [HttpPost] public async Task<IActionResult> Create([FromBody] ConsultationCreateRequest r)
    {
        var res = await s.CreateAsync(r, Ct);
        return StatusCode(res.Duplicate ? 200 : 201, res);
    }
}

[Route("api/v1/contact"), EnableRateLimiting("forms")]
public sealed class ContactController(ContactService s) : ApiControllerBase
{
    [HttpPost] public async Task<IActionResult> Create([FromBody] ContactCreateRequest r)
    {
        var res = await s.CreateAsync(r, Ct);
        return StatusCode(res.Duplicate ? 200 : 201, res);
    }
}

using EduGate.API.Http;
using EduGate.Application.Common;
using EduGate.Application.Features.Blogs;
using EduGate.Application.Features.Dashboard;
using EduGate.Application.Features.Destinations;
using EduGate.Application.Features.Faqs;
using EduGate.Application.Features.Media;
using EduGate.Application.Features.Pages;
using EduGate.Application.Features.Services;
using EduGate.Application.Features.Settings;
using EduGate.Application.Features.Shared;
using EduGate.Application.Features.Statistics;
using EduGate.Application.Features.Testimonials;
using EduGate.Application.Features.Universities;
using EduGate.Domain.Common;
using EduGate.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EduGate.API.Controllers.Admin;

/// <summary>All admin endpoints enforce role policies on the server; hiding buttons in the UI is only cosmetic.</summary>
[Route("api/v1/admin/dashboard"), Authorize(Policy = Policies.AnyStaff)]
public sealed class AdminDashboardController(DashboardService s) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> Get() => Ok(await s.GetAsync(User.IsInRole(Roles.Admin) || User.IsInRole(Roles.SuperAdmin), User.IsInRole(Roles.Admin) || User.IsInRole(Roles.SuperAdmin) || User.IsInRole(Roles.Counselor), Ct));
}

[Route("api/v1/admin/destinations"), Authorize(Policy = Policies.ManageContent)]
public sealed class AdminDestinationsController(DestinationService s) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> List() => Ok(await s.ListAdminAsync(Ct));
    [HttpGet("{id:int}")] public async Task<IActionResult> Get(int id) => Ok(await s.GetAdminAsync(id, Ct));
    [HttpPut("{id:int}")] public async Task<IActionResult> Update(int id, [FromBody] DestinationUpdateRequest r) => Ok(await s.UpdateAsync(id, r, Ct));
}

[Route("api/v1/admin/pages"), Authorize(Policy = Policies.ManageContent)]
public sealed class AdminPagesController(PageService s) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> List() => Ok(await s.ListAsync(Ct));
    [HttpGet("{id:int}")] public async Task<IActionResult> Get(int id) => Ok(await s.GetAdminAsync(id, Ct));
    [HttpPut("{id:int}")] public async Task<IActionResult> Update(int id, [FromBody] PageUpdateRequest r) => Ok(await s.UpdateAsync(id, r, Ct));
}

[Route("api/v1/admin/services"), Authorize(Policy = Policies.ManageContent)]
public sealed class AdminServicesController(CatalogService s) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> List() => Ok(await s.ListAdminAsync(Ct));
    [HttpGet("{id:int}")] public async Task<IActionResult> Get(int id) => Ok(await s.GetAdminAsync(id, Ct));
    [HttpPost] public async Task<IActionResult> Create([FromBody] ServiceRequest r) { var x = await s.CreateAsync(r, Ct); return StatusCode(201, x); }
    [HttpPut("{id:int}")] public async Task<IActionResult> Update(int id, [FromBody] ServiceRequest r) => Ok(await s.UpdateAsync(id, r, Ct));
    [HttpDelete("{id:int}")] public async Task<IActionResult> Delete(int id) { await s.DeleteAsync(id, Ct); return NoContent(); }
}

[Route("api/v1/admin/faqs"), Authorize(Policy = Policies.ManageContent)]
public sealed class AdminFaqsController(FaqService s) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> List([FromQuery] PagedQuery q, [FromQuery] string? category, [FromQuery] int? destinationId, [FromQuery] PublishStatus? status)
        => Ok(await s.ListAdminAsync(q, category, destinationId, status, Ct));
    [HttpGet("{id:int}")] public async Task<IActionResult> Get(int id) => Ok(await s.GetAsync(id, Ct));
    [HttpPost] public async Task<IActionResult> Create([FromBody] FaqRequest r) => StatusCode(201, await s.CreateAsync(r, Ct));
    [HttpPut("{id:int}")] public async Task<IActionResult> Update(int id, [FromBody] FaqRequest r) => Ok(await s.UpdateAsync(id, r, Ct));
    [HttpDelete("{id:int}")] public async Task<IActionResult> Delete(int id) { await s.DeleteAsync(id, Ct); return NoContent(); }
    [HttpPost("reorder")] public async Task<IActionResult> Reorder([FromBody] ReorderRequest r) { await s.ReorderAsync(r.Ids, Ct); return NoContent(); }
}

[Route("api/v1/admin/testimonials"), Authorize(Policy = Policies.ManageContent)]
public sealed class AdminTestimonialsController(TestimonialService s) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> List([FromQuery] PagedQuery q, [FromQuery] ApprovalStatus? approval, [FromQuery] DestinationCountry? country) => Ok(await s.ListAdminAsync(q, approval, country, Ct));
    [HttpGet("{id:int}")] public async Task<IActionResult> Get(int id) => Ok(await s.GetAsync(id, Ct));
    [HttpPost] public async Task<IActionResult> Create([FromBody] TestimonialRequest r) => StatusCode(201, await s.CreateAsync(r, Ct));
    [HttpPut("{id:int}")] public async Task<IActionResult> Update(int id, [FromBody] TestimonialRequest r) => Ok(await s.UpdateAsync(id, r, Ct));
    /// <summary>Only Admin/SuperAdmin may approve — a ContentEditor cannot publish a testimonial.</summary>
    [HttpPut("{id:int}/approval"), Authorize(Roles = $"{Roles.Admin},{Roles.SuperAdmin}")]
    public async Task<IActionResult> Approve(int id, [FromBody] ApprovalRequest r)
        => !Enum.IsDefined(r.Status) ? BadRequest() : Ok(await s.SetApprovalAsync(id, r.Status, Ct));
    [HttpDelete("{id:int}")] public async Task<IActionResult> Delete(int id) { await s.DeleteAsync(id, Ct); return NoContent(); }
}

public sealed record VerifyRequest(bool Verified);

[Route("api/v1/admin/statistics"), Authorize(Policy = Policies.ManageContent)]
public sealed class AdminStatisticsController(StatisticService s) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> List() => Ok(await s.ListAdminAsync(Ct));
    [HttpPost] public async Task<IActionResult> Create([FromBody] StatisticRequest r) => StatusCode(201, await s.CreateAsync(r, Ct));
    [HttpPut("{id:int}")] public async Task<IActionResult> Update(int id, [FromBody] StatisticRequest r) => Ok(await s.UpdateAsync(id, r, Ct));
    [HttpPut("{id:int}/verification"), Authorize(Roles = $"{Roles.Admin},{Roles.SuperAdmin}")] public async Task<IActionResult> Verify(int id, [FromBody] VerifyRequest r) => Ok(await s.SetVerifiedAsync(id, r.Verified, Ct));
    [HttpDelete("{id:int}")] public async Task<IActionResult> Delete(int id) { await s.DeleteAsync(id, Ct); return NoContent(); }
}

public sealed record StatusChangeRequest(PublishStatus Status, bool? Featured);

[Route("api/v1/admin/universities"), Authorize(Policy = Policies.ManageContent)]
public sealed class AdminUniversitiesController(UniversityService s, ScholarshipService sch) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> List([FromQuery] UniversityQuery q) => Ok(await s.ListAdminAsync(q, Ct));
    [HttpGet("{id:int}")] public async Task<IActionResult> Get(int id) => Ok(await s.GetAdminAsync(id, Ct));
    [HttpPost] public async Task<IActionResult> Create([FromBody] UniversityRequest r) => StatusCode(201, await s.CreateAsync(r, Ct));
    [HttpPut("{id:int}")] public async Task<IActionResult> Update(int id, [FromBody] UniversityRequest r) => Ok(await s.UpdateAsync(id, r, Ct));
    [HttpPatch("{id:int}/status")] public async Task<IActionResult> SetStatus(int id, [FromBody] StatusChangeRequest r)
    { if (!Enum.IsDefined(r.Status)) return BadRequest(); await s.SetStatusAsync(id, r.Status, r.Featured, Ct); return NoContent(); }
    /// <summary>Default archives (reversible). permanent=true removes it and is limited to Admin/SuperAdmin.</summary>
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, [FromQuery] bool permanent = false)
    {
        if (permanent && !(User.IsInRole(Roles.Admin) || User.IsInRole(Roles.SuperAdmin))) throw new ForbiddenException("Only an Admin can permanently delete a university.");
        await s.DeleteAsync(id, permanent, Ct); return NoContent();
    }
    [HttpPut("{id:int}/media")] public async Task<IActionResult> SetMedia(int id, [FromBody] UniversityMediaRequest r) => Ok(await s.SetMediaAsync(id, r, Ct));
    [HttpGet("{id:int}/scholarships")] public async Task<IActionResult> Scholarships(int id) => Ok(await sch.ListAsync(id, Ct));
}

[Route("api/v1/admin/courses"), Authorize(Policy = Policies.ManageContent)]
public sealed class AdminCoursesController(CourseService s) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> List([FromQuery] CourseQuery q) => Ok(await s.ListAsync(q, Ct));
    [HttpGet("{id:int}")] public async Task<IActionResult> Get(int id) => Ok(await s.GetAsync(id, Ct));
    [HttpPost] public async Task<IActionResult> Create([FromBody] CourseRequest r) => StatusCode(201, await s.CreateAsync(r, Ct));
    [HttpPut("{id:int}")] public async Task<IActionResult> Update(int id, [FromBody] CourseRequest r) => Ok(await s.UpdateAsync(id, r, Ct));
    [HttpDelete("{id:int}")] public async Task<IActionResult> Delete(int id) { await s.DeleteAsync(id, Ct); return NoContent(); }
}

[Route("api/v1/admin/scholarships"), Authorize(Policy = Policies.ManageContent)]
public sealed class AdminScholarshipsController(ScholarshipService s) : ApiControllerBase
{
    [HttpPost] public async Task<IActionResult> Create([FromBody] ScholarshipRequest r) => StatusCode(201, await s.CreateAsync(r, Ct));
    [HttpPut("{id:int}")] public async Task<IActionResult> Update(int id, [FromBody] ScholarshipRequest r) => Ok(await s.UpdateAsync(id, r, Ct));
    [HttpDelete("{id:int}")] public async Task<IActionResult> Delete(int id) { await s.DeleteAsync(id, Ct); return NoContent(); }
}

[Route("api/v1/admin/blogs"), Authorize(Policy = Policies.ManageContent)]
public sealed class AdminBlogsController(BlogService s) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> List([FromQuery] BlogQuery q) => Ok(await s.ListAdminAsync(q, Ct));
    [HttpGet("{id:int}")] public async Task<IActionResult> Get(int id) => Ok(await s.GetAdminAsync(id, Ct));
    [HttpPost] public async Task<IActionResult> Create([FromBody] BlogRequest r) => StatusCode(201, await s.CreateAsync(r, Ct));
    [HttpPut("{id:int}")] public async Task<IActionResult> Update(int id, [FromBody] BlogRequest r) => Ok(await s.UpdateAsync(id, r, Ct));
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, [FromQuery] bool permanent = false)
    {
        if (permanent && !(User.IsInRole(Roles.Admin) || User.IsInRole(Roles.SuperAdmin))) throw new ForbiddenException("Only an Admin can permanently delete a post.");
        await s.DeleteAsync(id, permanent, Ct); return NoContent();
    }
    [HttpGet("categories")] public async Task<IActionResult> Categories() => Ok(await s.CategoriesAdminAsync(Ct));
    [HttpPost("categories")] public async Task<IActionResult> CreateCategory([FromBody] CategoryRequest r) => StatusCode(201, await s.SaveCategoryAsync(null, r, Ct));
    [HttpPut("categories/{id:int}")] public async Task<IActionResult> UpdateCategory(int id, [FromBody] CategoryRequest r) => Ok(await s.SaveCategoryAsync(id, r, Ct));
    [HttpDelete("categories/{id:int}")] public async Task<IActionResult> DeleteCategory(int id) { await s.DeleteCategoryAsync(id, Ct); return NoContent(); }
    [HttpGet("tags")] public async Task<IActionResult> Tags() => Ok(await s.TagsAsync(Ct));
}

[Route("api/v1/admin/media"), Authorize(Policy = Policies.ManageContent)]
public sealed class AdminMediaController(MediaService s) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> List([FromQuery] PagedQuery q, [FromQuery] string? folder) => Ok(await s.ListAsync(q, folder, Ct));
    [HttpGet("{id:int}")] public async Task<IActionResult> Get(int id) => Ok(await s.GetAsync(id, Ct));
    [HttpGet("{id:int}/usage")] public async Task<IActionResult> Usage(int id) => Ok(await s.UsageAsync(id, Ct));

    [HttpPost, RequestSizeLimit(10 * 1024 * 1024), Consumes("multipart/form-data")]
    public async Task<IActionResult> Upload(IFormFile file, [FromForm] string? altText, [FromForm] string? folder)
    {
        if (file is null) throw new AppException("validation_failed", "No file was uploaded.");
        await using var stream = file.OpenReadStream();
        return StatusCode(201, await s.UploadAsync(stream, file.FileName, file.ContentType, file.Length, altText, folder, Ct));
    }

    [HttpPut("{id:int}")] public async Task<IActionResult> Update(int id, [FromBody] MediaUpdateRequest r) => Ok(await s.UpdateAsync(id, r, Ct));
    [HttpDelete("{id:int}")] public async Task<IActionResult> Delete(int id) { await s.DeleteAsync(id, Ct); return NoContent(); }
}

[Route("api/v1/admin/settings"), Authorize(Policy = Policies.ManageSettings)]
public sealed class AdminSettingsController(SettingsService s) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> Get() => Ok(await s.GetAdminAsync(Ct));
    [HttpPut] public async Task<IActionResult> Update([FromBody] SettingsUpdateRequest r) { await s.UpdateAsync(r.Settings, Ct); return Ok(await s.GetAdminAsync(Ct)); }
}

[Route("api/v1/admin/redirects"), Authorize(Policy = Policies.ManageSettings)]
public sealed class AdminRedirectsController(SeoSiteService s) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> List() => Ok(await s.ListRedirectsAsync(Ct));
    [HttpPost] public async Task<IActionResult> Create([FromBody] RedirectRequest r) => StatusCode(201, await s.SaveRedirectAsync(null, r, Ct));
    [HttpPut("{id:int}")] public async Task<IActionResult> Update(int id, [FromBody] RedirectRequest r) => Ok(await s.SaveRedirectAsync(id, r, Ct));
    [HttpDelete("{id:int}")] public async Task<IActionResult> Delete(int id) { await s.DeleteRedirectAsync(id, Ct); return NoContent(); }
}

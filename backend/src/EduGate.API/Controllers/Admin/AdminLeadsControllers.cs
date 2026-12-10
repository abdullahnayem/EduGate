using System.Text;
using EduGate.API.Http;
using EduGate.Application.Common;
using EduGate.Application.Features.Leads;
using EduGate.Application.Features.Users;
using EduGate.Domain.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EduGate.API.Controllers.Admin;

[Route("api/v1/admin/staff"), Authorize(Policy = Policies.AnyStaff)]
public sealed class AdminStaffController(StaffDirectory staff) : ApiControllerBase
{
    [HttpGet("assignable")] public async Task<IActionResult> Assignable() => Ok(await staff.ListAssignableAsync());
}

[Route("api/v1/admin/enquiries"), Authorize(Policy = Policies.ManageLeads)]
public sealed class AdminEnquiriesController(EnquiryService s) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> List([FromQuery] EnquiryQuery q) => Ok(await s.ListAsync(q, Ct));
    [HttpGet("{id:int}")] public async Task<IActionResult> Get(int id) => Ok(await s.GetAsync(id, Ct));
    [HttpPut("{id:int}/status")] public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdateStatusRequest r) => Ok(await s.UpdateStatusAsync(id, r, Ct));
    [HttpPut("{id:int}/assignment")] public async Task<IActionResult> Assign(int id, [FromBody] AssignRequest r) => Ok(await s.AssignAsync(id, r.UserId, Ct));
    [HttpPost("{id:int}/notes")] public async Task<IActionResult> AddNote(int id, [FromBody] AddNoteRequest r) => StatusCode(201, await s.AddNoteAsync(id, r.Note, Ct));

    /// <summary>Streams CSV in batches (no full in-memory load). Formula-injection characters are neutralised.</summary>
    [HttpGet("export")]
    public async Task Export([FromQuery] EnquiryQuery q)
    {
        Response.ContentType = "text/csv; charset=utf-8";
        Response.Headers.ContentDisposition = $"attachment; filename=\"edugate-enquiries-{DateTime.UtcNow:yyyyMMdd-HHmm}.csv\"";
        Response.Headers.CacheControl = "no-store";
        await Response.Body.WriteAsync(Encoding.UTF8.GetPreamble(), Ct);
        await foreach (var row in s.ExportAsync(q, Ct)) await Response.WriteAsync(Csv.Row(row) + "\r\n", Encoding.UTF8, Ct);
    }
}

[Route("api/v1/admin/consultations"), Authorize(Policy = Policies.ManageLeads)]
public sealed class AdminConsultationsController(ConsultationService s) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> List([FromQuery] BookingQuery q) => Ok(await s.ListAsync(q, Ct));
    [HttpGet("{id:int}")] public async Task<IActionResult> Get(int id) => Ok(await s.GetAsync(id, Ct));
    [HttpPut("{id:int}/status")] public async Task<IActionResult> UpdateStatus(int id, [FromBody] BookingStatusRequest r) => Ok(await s.UpdateStatusAsync(id, r, Ct));
    [HttpPut("{id:int}/assignment")] public async Task<IActionResult> Assign(int id, [FromBody] AssignRequest r) => Ok(await s.AssignAsync(id, r.UserId, Ct));
    [HttpPost("{id:int}/notes")] public async Task<IActionResult> AddNote(int id, [FromBody] AddNoteRequest r) => StatusCode(201, await s.AddNoteAsync(id, r.Note, Ct));
}

public sealed record ReadRequest(bool Read);

[Route("api/v1/admin/contact-messages"), Authorize(Policy = Policies.ManageLeads)]
public sealed class AdminContactController(ContactService s) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> List([FromQuery] ContactQuery q) => Ok(await s.ListAsync(q, Ct));
    [HttpGet("{id:int}")] public async Task<IActionResult> Get(int id) => Ok(await s.GetAsync(id, Ct));
    [HttpPut("{id:int}/read")] public async Task<IActionResult> SetRead(int id, [FromBody] ReadRequest r) => Ok(await s.SetReadAsync(id, r.Read, Ct));
    [HttpPut("{id:int}/status")] public async Task<IActionResult> SetStatus(int id, [FromBody] ContactStatusRequest r) => Ok(await s.SetStatusAsync(id, r.Status, Ct));
    [HttpPost("{id:int}/notes")] public async Task<IActionResult> AddNote(int id, [FromBody] AddNoteRequest r) => StatusCode(201, await s.AddNoteAsync(id, r.Note, Ct));
}

[Route("api/v1/admin/users"), Authorize(Policy = Policies.ManageUsers)]
public sealed class AdminUsersController(UserAdminService s) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> List([FromQuery] PagedQuery q) => Ok(await s.ListAsync(q, Ct));
    [HttpGet("{id:guid}")] public async Task<IActionResult> Get(Guid id) => Ok(await s.GetAsync(id));
    [HttpPost] public async Task<IActionResult> Create([FromBody] CreateUserRequest r) => StatusCode(201, await s.CreateAsync(r, Ct));
    [HttpPut("{id:guid}")] public async Task<IActionResult> Update(Guid id, [FromBody] UpdateUserRequest r) => Ok(await s.UpdateAsync(id, r, Ct));
    [HttpPost("{id:guid}/reset-access")] public async Task<IActionResult> ResetAccess(Guid id) { await s.ResetAccessAsync(id, Ct); return Ok(new { message = "A password reset link was queued for this user and all their sessions were ended." }); }
    [HttpPost("{id:guid}/unlock")] public async Task<IActionResult> Unlock(Guid id) { await s.UnlockAsync(id); return NoContent(); }
}

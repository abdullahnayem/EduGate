using System.Net.Http.Json;
using System.Text.Json;
using EduGate.Domain.Common;
using Xunit;

namespace EduGate.Tests;

[Collection("api")]
public class AuthorizationTests(ApiFactory f)
{
    private static int Code(HttpResponseMessage r) => (int)r.StatusCode;

    [Fact]
    public async Task ContentEditor_can_manage_content_but_not_leads_settings_or_users()
    {
        var c = await f.AsRoleAsync(Roles.ContentEditor);
        Assert.Equal(200, Code(await c.GetAsync("/api/v1/admin/blogs")));
        Assert.Equal(403, Code(await c.GetAsync("/api/v1/admin/enquiries")));
        Assert.Equal(403, Code(await c.GetAsync("/api/v1/admin/contact-messages")));
        Assert.Equal(403, Code(await c.GetAsync("/api/v1/admin/settings")));
        Assert.Equal(403, Code(await c.GetAsync("/api/v1/admin/users")));
    }

    [Fact]
    public async Task Counselor_can_handle_leads_but_not_content_or_users()
    {
        var c = await f.AsRoleAsync(Roles.Counselor);
        Assert.Equal(200, Code(await c.GetAsync("/api/v1/admin/enquiries")));
        Assert.Equal(200, Code(await c.GetAsync("/api/v1/admin/consultations")));
        Assert.Equal(403, Code(await c.GetAsync("/api/v1/admin/blogs")));
        Assert.Equal(403, Code(await c.GetAsync("/api/v1/admin/universities")));
        Assert.Equal(403, Code(await c.GetAsync("/api/v1/admin/users")));
    }

    [Fact]
    public async Task Admin_can_manage_settings_but_not_users()
    {
        var c = await f.AsRoleAsync(Roles.Admin);
        Assert.Equal(200, Code(await c.GetAsync("/api/v1/admin/settings")));
        Assert.Equal(200, Code(await c.GetAsync("/api/v1/admin/enquiries")));
        Assert.Equal(403, Code(await c.GetAsync("/api/v1/admin/users")));
    }

    [Fact]
    public async Task SuperAdmin_can_list_users_and_create_a_staff_user_with_a_strong_password()
    {
        var c = await f.AsAdminAsync();
        Assert.Equal(200, Code(await c.GetAsync("/api/v1/admin/users")));
        var weak = await c.PostJson("/api/v1/admin/users", new { email = "weak@tests.edugate.test", fullName = "Weak", role = "Counselor", password = "short" });
        Assert.Equal(400, Code(weak));
        var ok = await c.PostJson("/api/v1/admin/users", new { email = "newstaff@tests.edugate.test", fullName = "New Staff", role = "Counselor", password = "Str0ng!Passw0rd-Staff" });
        Assert.Equal(201, Code(ok));
        var bad = await c.PostJson("/api/v1/admin/users", new { email = "x@tests.edugate.test", fullName = "X", role = "Hacker", password = "Str0ng!Passw0rd-Staff" });
        Assert.Equal(400, Code(bad));
    }

    [Fact]
    public async Task Only_Admin_or_SuperAdmin_can_approve_a_testimonial()
    {
        var admin = await f.AsAdminAsync();
        var list = await (await admin.GetAsync("/api/v1/admin/testimonials?approval=Pending&pageSize=1")).Content.ReadFromJsonAsync<JsonDocument>();
        var id = list!.RootElement.GetProperty("data").EnumerateArray().First().GetProperty("id").GetInt32();

        var editor = await f.AsRoleAsync(Roles.ContentEditor);
        Assert.Equal(403, Code(await editor.PutJson($"/api/v1/admin/testimonials/{id}/approval", new { status = "Approved" })));
        var pub = await f.Client().GetAsync("/api/v1/testimonials");
        Assert.DoesNotContain("\"id\":" + id + ",", await pub.Content.ReadAsStringAsync());

        var counselor = await f.AsRoleAsync(Roles.Counselor);
        Assert.Equal(403, Code(await counselor.PutJson($"/api/v1/admin/testimonials/{id}/approval", new { status = "Approved" })));
    }

    [Fact]
    public async Task Approved_testimonial_becomes_public_and_can_be_unpublished()
    {
        var admin = await f.AsAdminAsync();
        var list = await (await admin.GetAsync("/api/v1/admin/testimonials?approval=Pending&pageSize=2")).Content.ReadFromJsonAsync<JsonDocument>();
        var id = list!.RootElement.GetProperty("data").EnumerateArray().Last().GetProperty("id").GetInt32();
        Assert.Equal(200, Code(await admin.PutJson($"/api/v1/admin/testimonials/{id}/approval", new { status = "Approved" })));
        // Approval alone is not enough: the entry must also be set to Published (two independent gates).
        var t = await (await admin.GetAsync($"/api/v1/admin/testimonials/{id}")).Data();
        Assert.Equal(200, Code(await admin.PutJson($"/api/v1/admin/testimonials/{id}", new { studentName = t.GetProperty("studentName").GetString(), universityName = t.GetProperty("universityName").GetString(), country = t.GetProperty("country").GetString(), feedback = t.GetProperty("feedback").GetString(), isFeatured = false, status = "Published", sortOrder = 0 })));
        var pub = await (await f.Client().GetAsync("/api/v1/testimonials?_=" + Guid.NewGuid().ToString("N"))).Content.ReadFromJsonAsync<JsonDocument>();
        Assert.Contains(pub!.RootElement.GetProperty("data").EnumerateArray(), t => t.GetProperty("id").GetInt32() == id);
        Assert.Equal(200, Code(await admin.PutJson($"/api/v1/admin/testimonials/{id}/approval", new { status = "Rejected" })));
        var pub2 = await (await f.Client().GetAsync("/api/v1/testimonials?_=" + Guid.NewGuid().ToString("N"))).Content.ReadFromJsonAsync<JsonDocument>();
        Assert.DoesNotContain(pub2!.RootElement.GetProperty("data").EnumerateArray(), t => t.GetProperty("id").GetInt32() == id);
    }

    [Fact]
    public async Task Unverified_statistic_cannot_be_published_by_a_content_editor()
    {
        var editor = await f.AsRoleAsync(Roles.ContentEditor);
        var list = await (await editor.GetAsync("/api/v1/admin/statistics")).Content.ReadFromJsonAsync<JsonDocument>();
        Assert.True(list!.RootElement.GetProperty("data").GetArrayLength() > 0);
        var id = list.RootElement.GetProperty("data").EnumerateArray().First().GetProperty("id").GetInt32();
        Assert.Equal(403, Code(await editor.PutJson($"/api/v1/admin/statistics/{id}/verification", new { verified = true })));
    }

    [Fact]
    public async Task Dashboard_hides_lead_data_from_content_editors()
    {
        var editor = await f.AsRoleAsync(Roles.ContentEditor);
        var d = await (await editor.GetAsync("/api/v1/admin/dashboard")).Data();
        Assert.Equal(0, d.GetProperty("totalEnquiries").GetInt32());
        Assert.Equal(0, d.GetProperty("recentEnquiries").GetArrayLength());
        var counselor = await f.AsRoleAsync(Roles.Counselor);
        var c = await (await counselor.GetAsync("/api/v1/admin/dashboard")).Data();
        Assert.True(c.GetProperty("totalEnquiries").GetInt32() >= 0);
    }
}

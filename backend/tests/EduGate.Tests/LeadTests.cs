using System.Net.Http.Json;
using System.Text.Json;
using Xunit;

namespace EduGate.Tests;

[Collection("api")]
public class LeadTests(ApiFactory f)
{
    private static long Started() => DateTimeOffset.UtcNow.AddSeconds(-30).ToUnixTimeMilliseconds();

    private static object Enquiry(string email, string name = "Rahim Uddin", bool consent = true, string country = "Japan", string? website = null, long? started = null, string? message = "I would like to study in Japan.")
        => new { fullName = name, email, phone = "+8801712345678", preferredCountry = country, studyLevel = "Undergraduate", preferredSubject = "Computer Science", academicQualification = "HSC",
                 englishTestStatus = "Planning", message, privacyConsent = consent, website, formStartedAtMs = started ?? Started() };

    [Fact]
    public async Task Valid_enquiry_is_stored_and_visible_to_staff_with_status_history()
    {
        var email = $"student{Guid.NewGuid():N}@example.com";
        var res = await f.Client().PostJson("/api/v1/enquiries", Enquiry(email));
        Assert.Equal(201, (int)res.StatusCode);
        var data = await res.Data();
        var reference = data.GetProperty("referenceNumber").GetString()!;
        Assert.StartsWith("EG-ENQ-", reference);
        Assert.DoesNotContain("deliver", data.GetProperty("message").GetString()!, StringComparison.OrdinalIgnoreCase);

        var admin = await f.AsAdminAsync();
        var list = await (await admin.GetAsync($"/api/v1/admin/enquiries?search={email}")).Content.ReadFromJsonAsync<JsonDocument>();
        var row = list!.RootElement.GetProperty("data").EnumerateArray().Single();
        Assert.Equal("New", row.GetProperty("status").GetString());
        var id = row.GetProperty("id").GetInt32();

        Assert.Equal(200, (int)(await admin.PutJson($"/api/v1/admin/enquiries/{id}/status", new { status = "Contacted", comment = "Called the student" })).StatusCode);
        Assert.Equal(201, (int)(await admin.PostJson($"/api/v1/admin/enquiries/{id}/notes", new { note = "Wants intake April 2027" })).StatusCode);

        var detail = await (await admin.GetAsync($"/api/v1/admin/enquiries/{id}")).Data();
        Assert.Equal("Contacted", detail.GetProperty("status").GetString());
        Assert.True(detail.GetProperty("history").GetArrayLength() >= 2);
        Assert.Equal(1, detail.GetProperty("notes").GetArrayLength());
    }

    [Fact]
    public async Task Enquiry_without_privacy_consent_or_with_bad_fields_is_rejected_with_field_errors()
    {
        var res = await f.Client().PostJson("/api/v1/enquiries", Enquiry("not-an-email", name: "", consent: false));
        Assert.Equal(400, (int)res.StatusCode);
        Assert.Equal("validation_failed", await res.ErrorCode());
        var body = await res.Content.ReadAsStringAsync();
        Assert.Contains("details", body);
    }

    [Fact]
    public async Task Unsupported_destination_country_is_rejected()
    {
        var res = await f.Client().PostJson("/api/v1/enquiries", Enquiry($"c{Guid.NewGuid():N}@example.com", country: "Canada"));
        Assert.Equal(400, (int)res.StatusCode);
    }

    [Fact]
    public async Task Honeypot_submission_is_silently_accepted_but_not_stored()
    {
        var email = $"bot{Guid.NewGuid():N}@example.com";
        var res = await f.Client().PostJson("/api/v1/enquiries", Enquiry(email, website: "http://spam.example"));
        Assert.True(res.IsSuccessStatusCode);
        var admin = await f.AsAdminAsync();
        var list = await (await admin.GetAsync($"/api/v1/admin/enquiries?search={email}")).Content.ReadFromJsonAsync<JsonDocument>();
        Assert.Equal(0, list!.RootElement.GetProperty("data").GetArrayLength());
    }

    [Fact]
    public async Task Instant_submission_is_treated_as_a_bot()
    {
        var email = $"fast{Guid.NewGuid():N}@example.com";
        var res = await f.Client().PostJson("/api/v1/enquiries", Enquiry(email, started: DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()));
        Assert.True(res.IsSuccessStatusCode);
        var admin = await f.AsAdminAsync();
        var list = await (await admin.GetAsync($"/api/v1/admin/enquiries?search={email}")).Content.ReadFromJsonAsync<JsonDocument>();
        Assert.Equal(0, list!.RootElement.GetProperty("data").GetArrayLength());
    }

    [Fact]
    public async Task Identical_resubmission_within_24h_is_deduplicated()
    {
        var email = $"dup{Guid.NewGuid():N}@example.com";
        await f.Client().PostJson("/api/v1/enquiries", Enquiry(email));
        var second = await f.Client().PostJson("/api/v1/enquiries", Enquiry(email));
        Assert.True((await second.Data()).GetProperty("duplicate").GetBoolean());
        var admin = await f.AsAdminAsync();
        var list = await (await admin.GetAsync($"/api/v1/admin/enquiries?search={email}")).Content.ReadFromJsonAsync<JsonDocument>();
        Assert.Equal(1, list!.RootElement.GetProperty("data").GetArrayLength());
    }

    [Fact]
    public async Task Consultation_booking_creates_a_linked_enquiry_and_staff_can_confirm_it()
    {
        var email = $"consult{Guid.NewGuid():N}@example.com";
        var tomorrow = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(3)).ToString("yyyy-MM-dd");
        var res = await f.Client().PostJson("/api/v1/consultations", new
        {
            fullName = "Karim Hasan", email, phone = "01912345678", preferredCountry = "UK", studyLevel = "Postgraduate", englishTestStatus = "Completed", englishTestScore = "6.5",
            privacyConsent = true, mode = "Online", preferredDate = tomorrow, preferredTimeSlot = "Afternoon", formStartedAtMs = Started(),
        });
        Assert.Equal(201, (int)res.StatusCode);
        Assert.StartsWith("EG-CON-", (await res.Data()).GetProperty("referenceNumber").GetString());

        var counselor = await f.AsRoleAsync("Counselor");
        var list = await (await counselor.GetAsync($"/api/v1/admin/consultations?search={email}")).Content.ReadFromJsonAsync<JsonDocument>();
        var row = list!.RootElement.GetProperty("data").EnumerateArray().Single();
        Assert.True(row.GetProperty("enquiryId").ValueKind == JsonValueKind.Number);
        var id = row.GetProperty("id").GetInt32();
        var confirm = await counselor.PutJson($"/api/v1/admin/consultations/{id}/status", new { status = "Confirmed", scheduledAtUtc = DateTime.UtcNow.AddDays(3).Date.AddHours(9) });
        Assert.Equal(200, (int)confirm.StatusCode);
        var enq = await counselor.GetAsync($"/api/v1/admin/enquiries?search={email}");
        Assert.Contains("Consultation", await enq.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Contact_message_flow_and_validation()
    {
        var bad = await f.Client().PostJson("/api/v1/contact", new { name = "A", email = "x", message = "short", privacyConsent = false, formStartedAtMs = Started() });
        Assert.Equal(400, (int)bad.StatusCode);

        var email = $"msg{Guid.NewGuid():N}@example.com";
        var ok = await f.Client().PostJson("/api/v1/contact", new { name = "Nadia Akter", email, subject = "Question", message = "Do you help with Japanese language school admission?", privacyConsent = true, formStartedAtMs = Started() });
        Assert.Equal(201, (int)ok.StatusCode);
        var admin = await f.AsAdminAsync();
        var list = await (await admin.GetAsync($"/api/v1/admin/contact-messages?search={email}")).Content.ReadFromJsonAsync<JsonDocument>();
        var id = list!.RootElement.GetProperty("data").EnumerateArray().Single().GetProperty("id").GetInt32();
        Assert.Equal(200, (int)(await admin.PutJson($"/api/v1/admin/contact-messages/{id}/read", new { read = true })).StatusCode);
    }

    [Fact]
    public async Task Csv_export_neutralises_spreadsheet_formula_injection()
    {
        var email = $"csv{Guid.NewGuid():N}@example.com";
        await f.Client().PostJson("/api/v1/enquiries", Enquiry(email, name: "=HYPERLINK(\"http://evil.example\",\"x\")"));
        var admin = await f.AsAdminAsync();
        var res = await admin.GetAsync("/api/v1/admin/enquiries/export");
        res.EnsureSuccessStatusCode();
        Assert.Contains("csv", res.Content.Headers.ContentType!.MediaType);
        var csv = await res.Content.ReadAsStringAsync();
        Assert.Contains(email, csv);
        Assert.DoesNotContain(",=HYPERLINK", csv);
        Assert.DoesNotContain(",\"=HYPERLINK", csv);
    }

    [Fact]
    public async Task Assign_enquiry_to_a_counselor()
    {
        var email = $"assign{Guid.NewGuid():N}@example.com";
        await f.Client().PostJson("/api/v1/enquiries", Enquiry(email));
        var admin = await f.AsAdminAsync();
        var staff = await (await admin.GetAsync("/api/v1/admin/staff/assignable")).Data();
        Assert.True(staff.GetArrayLength() > 0);
        var uid = staff.EnumerateArray().First().GetProperty("id").GetString();
        var list = await (await admin.GetAsync($"/api/v1/admin/enquiries?search={email}")).Content.ReadFromJsonAsync<JsonDocument>();
        var id = list!.RootElement.GetProperty("data").EnumerateArray().Single().GetProperty("id").GetInt32();
        Assert.Equal(200, (int)(await admin.PutJson($"/api/v1/admin/enquiries/{id}/assignment", new { userId = uid })).StatusCode);
    }
}

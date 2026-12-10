using EduGate.Domain.Common;
using EduGate.Domain.Entities;
using EduGate.Infrastructure.Persistence;
using EduGate.Infrastructure.Seeding;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace EduGate.API.Cli;

/// <summary>
/// Operational commands, run as: dotnet EduGate.API.dll &lt;command&gt;
///   migrate            apply pending EF Core migrations (never drops data). Add --list to only show pending.
///   seed               import verified legacy content (idempotent; never overwrites admin edits)
///   provision-admin    create the first SuperAdmin: --email you@x.com --name "Full Name" [--reset-password]
///                      password comes from env EDUGATE_ADMIN_PASSWORD or a hidden prompt — never from arguments.
/// </summary>
public static class Commands
{
    public static readonly string[] Names = ["migrate", "seed", "provision-admin"];

    public static async Task<int> RunAsync(WebApplication app, string[] args)
    {
        using var scope = app.Services.CreateScope();
        var sp = scope.ServiceProvider;
        try
        {
            switch (args[0])
            {
                case "migrate":
                {
                    var db = sp.GetRequiredService<AppDbContext>();
                    var pending = (await db.Database.GetPendingMigrationsAsync()).ToList();
                    Console.WriteLine($"Pending migrations: {(pending.Count == 0 ? "none" : string.Join(", ", pending))}");
                    if (args.Contains("--list")) return 0;
                    await db.Database.MigrateAsync();
                    Console.WriteLine("Database is up to date."); return 0;
                }
                case "seed":
                    await sp.GetRequiredService<DatabaseSeeder>().SeedAsync();
                    Console.WriteLine("Seed complete."); return 0;
                case "provision-admin":
                    return await ProvisionAdmin(sp, args);
            }
        }
        catch (Exception ex) { Console.Error.WriteLine("ERROR: " + ex.Message); return 1; }
        return 0;
    }

    private static string? Arg(string[] a, string name) { var i = Array.IndexOf(a, name); return i >= 0 && i + 1 < a.Length ? a[i + 1] : null; }

    private static async Task<int> ProvisionAdmin(IServiceProvider sp, string[] args)
    {
        var email = Arg(args, "--email"); var name = Arg(args, "--name") ?? "Super Admin";
        if (string.IsNullOrWhiteSpace(email) || !email.Contains('@')) { Console.Error.WriteLine("Usage: provision-admin --email you@example.com --name \"Full Name\" [--reset-password]"); return 2; }
        var password = Environment.GetEnvironmentVariable("EDUGATE_ADMIN_PASSWORD");
        if (string.IsNullOrEmpty(password)) password = ReadPasswordTwice();
        if (string.IsNullOrEmpty(password)) { Console.Error.WriteLine("No password supplied."); return 2; }

        var roles = sp.GetRequiredService<RoleManager<ApplicationRole>>();
        foreach (var r in Roles.All) if (!await roles.RoleExistsAsync(r)) await roles.CreateAsync(new ApplicationRole(r));
        var users = sp.GetRequiredService<UserManager<ApplicationUser>>();
        var existing = await users.FindByEmailAsync(email);
        if (existing is not null)
        {
            if (!args.Contains("--reset-password")) { Console.Error.WriteLine("A user with this email already exists. Re-run with --reset-password to set a new password."); return 3; }
            var token = await users.GeneratePasswordResetTokenAsync(existing);
            var res = await users.ResetPasswordAsync(existing, token, password);
            if (!res.Succeeded) { Console.Error.WriteLine(string.Join("; ", res.Errors.Select(e => e.Description))); return 4; }
            existing.IsActive = true; await users.UpdateAsync(existing); await users.UpdateSecurityStampAsync(existing);
            if (!await users.IsInRoleAsync(existing, Roles.SuperAdmin)) await users.AddToRoleAsync(existing, Roles.SuperAdmin);
            Console.WriteLine($"Password reset for {email}."); return 0;
        }
        var user = new ApplicationUser { UserName = email, Email = email, FullName = name, EmailConfirmed = true, IsActive = true, CreatedAt = DateTime.UtcNow, CreatedBy = "cli" };
        var created = await users.CreateAsync(user, password);
        if (!created.Succeeded) { Console.Error.WriteLine(string.Join("; ", created.Errors.Select(e => e.Description))); return 4; }
        await users.AddToRoleAsync(user, Roles.SuperAdmin);
        Console.WriteLine($"SuperAdmin created: {email}");
        return 0;
    }

    private static string? ReadPasswordTwice()
    {
        var a = Prompt("Password: "); var b = Prompt("Confirm password: ");
        if (a != b) { Console.Error.WriteLine("Passwords do not match."); return null; }
        return a;
    }

    private static string Prompt(string label)
    {
        Console.Error.Write(label);
        if (Console.IsInputRedirected) return Console.ReadLine() ?? "";
        var sb = new System.Text.StringBuilder();
        ConsoleKeyInfo k;
        while ((k = Console.ReadKey(true)).Key != ConsoleKey.Enter) { if (k.Key == ConsoleKey.Backspace) { if (sb.Length > 0) sb.Length--; } else if (!char.IsControl(k.KeyChar)) sb.Append(k.KeyChar); }
        Console.Error.WriteLine();
        return sb.ToString();
    }
}

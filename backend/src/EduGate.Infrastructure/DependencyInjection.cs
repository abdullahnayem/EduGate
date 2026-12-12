using EduGate.Application.Abstractions;
using EduGate.Application.Features.Auth;
using EduGate.Application.Features.Blogs;
using EduGate.Application.Features.Dashboard;
using EduGate.Application.Features.Destinations;
using EduGate.Application.Features.Faqs;
using EduGate.Application.Features.Leads;
using EduGate.Application.Features.Media;
using EduGate.Application.Features.Pages;
using EduGate.Application.Features.Services;
using EduGate.Application.Features.Settings;
using EduGate.Application.Features.Shared;
using EduGate.Application.Features.Statistics;
using EduGate.Application.Features.Testimonials;
using EduGate.Application.Features.Universities;
using EduGate.Application.Features.Users;
using EduGate.Domain.Entities;
using EduGate.Infrastructure.Persistence;
using EduGate.Infrastructure.Seeding;
using EduGate.Infrastructure.Services;
using FluentValidation;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace EduGate.Infrastructure;

public sealed class NullCurrentUser : ICurrentUser
{
    public Guid? UserId => null; public string? Email => null; public string? DisplayName => null; public string? IpAddress => null; public string? UserAgent => null;
    public bool IsInRole(string role) => false;
}

public static class DependencyInjection
{
    public static IServiceCollection AddEduGate(this IServiceCollection s, IConfiguration cfg)
    {
        s.Configure<JwtOptions>(cfg.GetSection("Jwt"));
        s.AddOptions<JwtOptions>().Validate(o => !string.IsNullOrWhiteSpace(o.Secret) && o.Secret.Length >= 32, "Jwt:Secret must be set (env Jwt__Secret) and at least 32 characters.").ValidateOnStart();
        s.Configure<StorageOptions>(cfg.GetSection("Storage"));
        s.Configure<EmailOptions>(cfg.GetSection("Email"));
        s.Configure<AuthOptions>(cfg.GetSection("Auth"));
        s.Configure<AppOptions>(cfg.GetSection("App"));
        s.Configure<SpamOptions>(cfg.GetSection("Spam"));
        s.Configure<NotificationOptions>(cfg.GetSection("Notifications"));
        s.Configure<MediaOptions>(cfg.GetSection("Media"));
        s.Configure<SeedOptions>(cfg.GetSection("Seed"));

        s.AddScoped<AuditSaveChangesInterceptor>();
        s.AddDbContext<AppDbContext>((sp, o) =>
        {
            var cs = cfg.GetConnectionString("DefaultConnection") ?? throw new InvalidOperationException("ConnectionStrings:DefaultConnection is not configured.");
            o.UseSqlServer(cs, sql => { sql.EnableRetryOnFailure(5, TimeSpan.FromSeconds(10), null); sql.UseQuerySplittingBehavior(QuerySplittingBehavior.SplitQuery); sql.MigrationsAssembly(typeof(AppDbContext).Assembly.FullName); });
            o.AddInterceptors(sp.GetRequiredService<AuditSaveChangesInterceptor>());
        });
        s.AddScoped<IAppDbContext>(sp => sp.GetRequiredService<AppDbContext>());

        s.AddIdentityCore<ApplicationUser>(o =>
        {
            o.Password.RequiredLength = 6; o.Password.RequireDigit = false; o.Password.RequireLowercase = false; o.Password.RequireUppercase = false; o.Password.RequireNonAlphanumeric = false; o.Password.RequiredUniqueChars = 1;
            o.Lockout.AllowedForNewUsers = true; o.Lockout.MaxFailedAccessAttempts = 5; o.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
            o.User.RequireUniqueEmail = true;
            o.Tokens.PasswordResetTokenProvider = TokenOptions.DefaultProvider;
        }).AddRoles<ApplicationRole>().AddEntityFrameworkStores<AppDbContext>().AddDefaultTokenProviders();
        s.Configure<DataProtectionTokenProviderOptions>(o => o.TokenLifespan = TimeSpan.FromHours(1));

        s.AddSingleton<IClock, SystemClock>();
        s.AddSingleton<IImageProcessor, SkiaImageProcessor>();
        s.AddSingleton<IFileStorage, LocalFileStorage>();
        s.AddScoped<ITokenService, TokenService>();
        s.TryAddScoped<ICurrentUser, NullCurrentUser>();

        foreach (var t in new[] { typeof(SeoService), typeof(SettingsService), typeof(PageService), typeof(DestinationService), typeof(CatalogService), typeof(FaqService), typeof(TestimonialService),
                 typeof(StatisticService), typeof(UniversityService), typeof(CourseService), typeof(ScholarshipService), typeof(BlogService), typeof(EmailQueue), typeof(StaffDirectory), typeof(EnquiryService),
                 typeof(ConsultationService), typeof(ContactService), typeof(MediaService), typeof(AuthService), typeof(UserAdminService), typeof(DashboardService), typeof(SeoSiteService), typeof(DatabaseSeeder) })
            s.AddScoped(t);

        s.AddValidatorsFromAssemblyContaining<SeoInputValidator>(ServiceLifetime.Singleton);
        s.AddHostedService<EmailDispatchWorker>();
        s.AddHostedService<ScheduledPublishWorker>();
        return s;
    }
}

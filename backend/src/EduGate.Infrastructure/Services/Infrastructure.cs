using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using EduGate.Application.Abstractions;
using EduGate.Domain.Entities;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using SkiaSharp;

namespace EduGate.Infrastructure.Services;

public sealed class SystemClock : IClock { public DateTime UtcNow => DateTime.UtcNow; }

public sealed class StorageOptions { public string RootPath { get; set; } = "storage"; }

/// <summary>Local-disk storage. Keys are server-generated relative paths; path traversal is rejected.</summary>
public sealed class LocalFileStorage(IOptions<StorageOptions> opts) : IFileStorage
{
    private string Root => Path.GetFullPath(opts.Value.RootPath);

    private string Resolve(string key)
    {
        var full = Path.GetFullPath(Path.Combine(Root, key.Replace('\\', '/')));
        if (!full.StartsWith(Root + Path.DirectorySeparatorChar, StringComparison.Ordinal)) throw new InvalidOperationException("Invalid storage key.");
        return full;
    }

    public async Task SaveAsync(string key, Stream content, CancellationToken ct = default)
    {
        var path = Resolve(key); Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        await using var fs = new FileStream(path, FileMode.Create, FileAccess.Write, FileShare.None);
        await content.CopyToAsync(fs, ct);
    }

    public Task<Stream?> OpenReadAsync(string key, CancellationToken ct = default)
    { var p = Resolve(key); return Task.FromResult<Stream?>(File.Exists(p) ? new FileStream(p, FileMode.Open, FileAccess.Read, FileShare.Read) : null); }

    public Task DeleteAsync(string key, CancellationToken ct = default) { var p = Resolve(key); if (File.Exists(p)) File.Delete(p); return Task.CompletedTask; }
    public Task<bool> ExistsAsync(string key, CancellationToken ct = default) => Task.FromResult(File.Exists(Resolve(key)));
}

public sealed class SkiaImageProcessor : IImageProcessor
{
    private const long MaxPixels = 40_000_000;

    public ProcessedImage? Process(Stream input, int maxDimension)
    {
        try
        {
            using var codec = SKCodec.Create(input);
            if (codec is null) return null;
            var fmt = codec.EncodedFormat;
            if (fmt is not (SKEncodedImageFormat.Jpeg or SKEncodedImageFormat.Png or SKEncodedImageFormat.Webp or SKEncodedImageFormat.Gif)) return null;
            var info = codec.Info;
            if (info.Width <= 0 || info.Height <= 0 || (long)info.Width * info.Height > MaxPixels) return null;
            using var bmp = SKBitmap.Decode(codec);
            if (bmp is null) return null;
            using var oriented = ApplyOrigin(bmp, codec.EncodedOrigin);
            var (w, h) = Fit(oriented.Width, oriented.Height, maxDimension);
            using var resized = (w == oriented.Width && h == oriented.Height) ? oriented.Copy() : oriented.Resize(new SKImageInfo(w, h), new SKSamplingOptions(SKFilterMode.Linear, SKMipmapMode.Linear));
            if (resized is null) return null;
            using var image = SKImage.FromBitmap(resized);
            // Re-encoding drops EXIF/XMP metadata (GPS etc.) and neutralises polyglot payloads.
            return fmt switch
            {
                SKEncodedImageFormat.Jpeg => Encode(image, SKEncodedImageFormat.Jpeg, 85, ".jpg", "image/jpeg", w, h),
                SKEncodedImageFormat.Webp => Encode(image, SKEncodedImageFormat.Webp, 85, ".webp", "image/webp", w, h),
                _ => Encode(image, SKEncodedImageFormat.Png, 100, ".png", "image/png", w, h),   // PNG, and GIF (first frame) -> PNG
            };
        }
        catch { return null; }
    }

    public ProcessedImage? CreateThumbnail(byte[] processed, int size)
    {
        try
        {
            using var bmp = SKBitmap.Decode(processed); if (bmp is null) return null;
            var (w, h) = Fit(bmp.Width, bmp.Height, size);
            using var resized = bmp.Resize(new SKImageInfo(w, h), new SKSamplingOptions(SKFilterMode.Linear, SKMipmapMode.Linear)); if (resized is null) return null;
            using var image = SKImage.FromBitmap(resized);
            return Encode(image, SKEncodedImageFormat.Webp, 80, ".webp", "image/webp", w, h);
        }
        catch { return null; }
    }

    private static ProcessedImage? Encode(SKImage image, SKEncodedImageFormat f, int q, string ext, string ct, int w, int h)
    { using var data = image.Encode(f, q); return data is null ? null : new ProcessedImage(data.ToArray(), ext, ct, w, h); }

    private static (int, int) Fit(int w, int h, int max)
    { if (w <= max && h <= max) return (w, h); var s = (double)max / Math.Max(w, h); return (Math.Max(1, (int)(w * s)), Math.Max(1, (int)(h * s))); }

    private static SKBitmap ApplyOrigin(SKBitmap src, SKEncodedOrigin o)
    {
        if (o is SKEncodedOrigin.TopLeft or SKEncodedOrigin.Default) return src.Copy();
        var swap = o is SKEncodedOrigin.LeftTop or SKEncodedOrigin.RightTop or SKEncodedOrigin.RightBottom or SKEncodedOrigin.LeftBottom;
        var dst = new SKBitmap(swap ? src.Height : src.Width, swap ? src.Width : src.Height);
        using var c = new SKCanvas(dst);
        switch (o)
        {
            case SKEncodedOrigin.TopRight: c.Translate(src.Width, 0); c.Scale(-1, 1); break;
            case SKEncodedOrigin.BottomRight: c.Translate(src.Width, src.Height); c.RotateDegrees(180); break;
            case SKEncodedOrigin.BottomLeft: c.Translate(0, src.Height); c.Scale(1, -1); break;
            case SKEncodedOrigin.LeftTop: c.Translate(0, 0); c.RotateDegrees(90); c.Scale(1, -1); break;
            case SKEncodedOrigin.RightTop: c.Translate(src.Height, 0); c.RotateDegrees(90); break;
            case SKEncodedOrigin.RightBottom: c.Translate(src.Height, src.Width); c.RotateDegrees(90); c.Scale(-1, 1); c.Translate(-src.Width, 0); c.Scale(1, 1); break;
            case SKEncodedOrigin.LeftBottom: c.Translate(0, src.Width); c.RotateDegrees(270); break;
        }
        c.DrawBitmap(src, 0, 0);
        return dst;
    }
}

public sealed class JwtOptions
{
    public string Issuer { get; set; } = "edugate-api";
    public string Audience { get; set; } = "edugate-admin";
    public string Secret { get; set; } = string.Empty;
    public int AccessTokenMinutes { get; set; } = 15;
}

public sealed class TokenService(IOptions<JwtOptions> opts, IClock clock) : ITokenService
{
    public (string Token, DateTime ExpiresAt) CreateAccessToken(ApplicationUser user, IEnumerable<string> roles)
    {
        var o = opts.Value;
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(o.Secret));
        var expires = clock.UtcNow.AddMinutes(o.AccessTokenMinutes);
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()), new(JwtRegisteredClaimNames.Email, user.Email ?? ""), new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString("N")),
            new("name", user.FullName), new("sec", user.SecurityStamp ?? ""),
        };
        claims.AddRange(roles.Select(r => new Claim(ClaimTypes.Role, r)));
        var token = new JwtSecurityToken(o.Issuer, o.Audience, claims, notBefore: clock.UtcNow, expires: expires, signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));
        return (new JwtSecurityTokenHandler().WriteToken(token), expires);
    }

    public string GenerateRefreshToken() => Convert.ToBase64String(RandomNumberGenerator.GetBytes(48)).Replace('+', '-').Replace('/', '_').TrimEnd('=');
    public string Hash(string value) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value))).ToLowerInvariant();
}

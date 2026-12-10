using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using Ganss.Xss;

namespace EduGate.Application.Common;

public static partial class Slugger
{
    public static string From(string? text, string fallback = "item")
    {
        if (string.IsNullOrWhiteSpace(text)) return fallback;
        var normalized = text.Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder();
        foreach (var ch in normalized)
        {
            var cat = CharUnicodeInfo.GetUnicodeCategory(ch);
            if (cat == UnicodeCategory.NonSpacingMark) continue;
            if (ch < 128 && char.IsLetterOrDigit(ch)) sb.Append(char.ToLowerInvariant(ch));
            else if (ch is ' ' or '-' or '_' or '&' or '/' or '.') sb.Append('-');
        }
        var s = Dashes().Replace(sb.ToString(), "-").Trim('-');
        if (s.Length == 0) s = fallback;
        return s.Length > 120 ? s[..120].Trim('-') : s;
    }
    [GeneratedRegex("-{2,}")] private static partial Regex Dashes();
}

public static class Hashing
{
    public static string Sha256Hex(string value) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value))).ToLowerInvariant();
    public static string Sha256Hex(byte[] data) => Convert.ToHexString(SHA256.HashData(data)).ToLowerInvariant();
    public static string Normalize(string? v) => (v ?? string.Empty).Trim().ToLowerInvariant();
    public static string NormalizePhone(string? v) => new string((v ?? string.Empty).Where(char.IsDigit).ToArray());
}

/// <summary>Allow-list HTML sanitiser applied to every rich-text field before it is stored.</summary>
public static class Html
{
    private static readonly HtmlSanitizer Sanitizer = Build();

    private static HtmlSanitizer Build()
    {
        var s = new HtmlSanitizer();
        s.AllowedTags.Clear();
        foreach (var t in new[] { "p", "br", "h2", "h3", "h4", "ul", "ol", "li", "strong", "b", "em", "i", "u", "a", "blockquote", "img",
                                  "table", "thead", "tbody", "tr", "th", "td", "hr", "figure", "figcaption", "code", "pre", "span" })
            s.AllowedTags.Add(t);
        s.AllowedAttributes.Clear();
        foreach (var a in new[] { "href", "title", "alt", "src", "width", "height", "colspan", "rowspan", "target", "rel" }) s.AllowedAttributes.Add(a);
        s.AllowedSchemes.Clear();
        s.AllowedSchemes.Add("http"); s.AllowedSchemes.Add("https"); s.AllowedSchemes.Add("mailto"); s.AllowedSchemes.Add("tel");
        s.AllowDataAttributes = false;
        s.PostProcessNode += (_, e) =>
        {
            if (e.Node is AngleSharp.Html.Dom.IHtmlAnchorElement a)
            {
                a.SetAttribute("rel", "noopener noreferrer nofollow");
                if (a.GetAttribute("target") is not null) a.SetAttribute("target", "_blank");
            }
        };
        return s;
    }

    public static string? Sanitize(string? html) => string.IsNullOrWhiteSpace(html) ? html : Sanitizer.Sanitize(html);

    public static string StripTags(string? html, int maxLength = 200)
    {
        if (string.IsNullOrWhiteSpace(html)) return string.Empty;
        var text = Regex.Replace(html, "<[^>]+>", " ");
        text = System.Net.WebUtility.HtmlDecode(Regex.Replace(text, @"\s+", " ").Trim());
        return text.Length <= maxLength ? text : text[..maxLength].TrimEnd() + "…";
    }
}

public static class RefNumber
{
    public static string New(string prefix, DateTime utcNow)
    {
        Span<byte> b = stackalloc byte[4];
        RandomNumberGenerator.Fill(b);
        return $"{prefix}-{utcNow:yyyyMMdd}-{Convert.ToHexString(b)[..6]}";
    }
}

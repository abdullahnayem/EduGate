using System.Text.Json.Serialization;

namespace EduGate.Application.Common;

public sealed class PageMeta
{
    public int Page { get; init; }
    public int PageSize { get; init; }
    public int TotalCount { get; init; }
    public int TotalPages { get; init; }
}

public sealed class ApiError
{
    public string Code { get; init; } = "error";
    public string Message { get; init; } = string.Empty;
    public Dictionary<string, string[]>? Details { get; init; }
}

/// <summary>The single response envelope used by every endpoint.</summary>
public sealed class ApiResponse<T>
{
    public bool Success { get; init; }
    public T? Data { get; init; }
    public PageMeta? Meta { get; init; }
    public ApiError? Error { get; init; }
    public string? TraceId { get; set; }
}

public interface IPagedResult { object ItemsObject { get; } PageMeta ToMeta(); }

public sealed class PagedResult<T> : IPagedResult
{
    public object ItemsObject => Items;
    public IReadOnlyList<T> Items { get; init; } = [];
    public int Page { get; init; }
    public int PageSize { get; init; }
    public int TotalCount { get; init; }
    public int TotalPages => PageSize == 0 ? 0 : (int)Math.Ceiling(TotalCount / (double)PageSize);
    public PageMeta ToMeta() => new() { Page = Page, PageSize = PageSize, TotalCount = TotalCount, TotalPages = TotalPages };
}

public class PagedQuery
{
    private int _page = 1, _size = 20;
    public int Page { get => _page; set => _page = Math.Max(1, value); }
    public int PageSize { get => _size; set => _size = Math.Clamp(value, 1, 100); }
    public string? Search { get; set; }
    public string? Sort { get; set; }
    public bool Desc { get; set; }
}

public static class QueryableExtensions
{
    public static async Task<PagedResult<T>> ToPagedAsync<T>(this IQueryable<T> q, int page, int pageSize, CancellationToken ct = default)
    {
        var total = await Microsoft.EntityFrameworkCore.EntityFrameworkQueryableExtensions.CountAsync(q, ct);
        var items = await Microsoft.EntityFrameworkCore.EntityFrameworkQueryableExtensions.ToListAsync(
            q.Skip((page - 1) * pageSize).Take(pageSize), ct);
        return new PagedResult<T> { Items = items, Page = page, PageSize = pageSize, TotalCount = total };
    }
}

public class AppException(string code, string message, int status = 400) : Exception(message)
{
    public string Code { get; } = code;
    public int Status { get; } = status;
    public Dictionary<string, string[]>? Details { get; init; }
}
public sealed class NotFoundException(string what) : AppException("not_found", $"{what} was not found.", 404);
public sealed class ConflictException(string message) : AppException("conflict", message, 409);
public sealed class ForbiddenException(string message = "You do not have permission to perform this action.") : AppException("forbidden", message, 403);
public sealed class UnauthorizedAppException(string message = "Authentication is required.") : AppException("unauthorized", message, 401);

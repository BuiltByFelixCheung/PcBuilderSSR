using PcBuilderBackend.Application.Auth;
using PcBuilderBackend.Application.Common.Options;

namespace PcBuilderBackend.Api.Auth;

internal static class RefreshTokenCookies
{
    public const string Name = "refreshToken";

    // The cookie must be sent on page requests too: SSR route loaders restore the
    // session by forwarding it to /api/auth/refresh. A narrower path (previously
    // /api/auth) is never sent to /account etc., so every full page load looked
    // anonymous and private routes redirected to /login.
    private const string CookiePath = "/";

    // Older builds scoped the cookie to /api/auth. Delete it so a stale token
    // cannot shadow the new cookie on refresh calls.
    private const string LegacyCookiePath = "/api/auth";

    public static void Set(HttpRequest request, HttpResponse response, string token, JwtOptions jwt)
    {
        response.Cookies.Delete(Name, CreateOptions(request, jwt, LegacyCookiePath));
        response.Cookies.Append(Name, token, CreateOptions(request, jwt, CookiePath));
    }

    public static void Delete(HttpRequest request, HttpResponse response, JwtOptions jwt)
    {
        response.Cookies.Delete(Name, CreateOptions(request, jwt, CookiePath));
        response.Cookies.Delete(Name, CreateOptions(request, jwt, LegacyCookiePath));
    }

    public static string? Read(HttpRequest request) => request.Cookies[Name];

    private static CookieOptions CreateOptions(HttpRequest request, JwtOptions jwt, string path) =>
        RefreshCookieSecurity.RequiresSecure(request.IsHttps)
            ? CreateSecureOptions(jwt, path)
            : CreateClearTextPreviewOptions(jwt, path);

    private static CookieOptions CreateSecureOptions(JwtOptions jwt, string path) => new()
    {
        HttpOnly = true,
        Secure = true,
        SameSite = SameSiteMode.Strict,
        Path = path,
        Expires = DateTimeOffset.UtcNow.AddDays(jwt.RefreshTokenDays)
    };

    // Clear-text local / Dokploy http preview cannot store a Secure cookie, so a full
    // page load would fail to restore the session. Production HTTPS (including hosts
    // behind UseForwardedHeaders) always uses CreateSecureOptions above.
    private static CookieOptions CreateClearTextPreviewOptions(JwtOptions jwt, string path) => new() // NOSONAR S2092
    {
        HttpOnly = true,
        SameSite = SameSiteMode.Strict,
        Path = path,
        Expires = DateTimeOffset.UtcNow.AddDays(jwt.RefreshTokenDays)
    };
}

using System.Text;
using MediatR;
using PcBuilderBackend.Application.Seo.Queries.GetSitemap;

namespace PcBuilderBackend.Api.Endpoints.Seo;

public static class SeoEndpoints
{
    public static void MapSeoEndpoints(this WebApplication app)
    {
        app.MapGet("/robots.txt", (string publicBaseUrl) =>
            Results.Text(BuildRobotsTxt(publicBaseUrl), "text/plain", Encoding.UTF8))
            .AllowAnonymous()
            .ExcludeFromDescription();

        app.MapGet("/sitemap.xml", async (IMediator mediator, CancellationToken cancellationToken) =>
        {
            var xml = await mediator.Send(new GetSitemapQuery(), cancellationToken);
            return Results.Text(xml, "application/xml", Encoding.UTF8);
        })
        .AllowAnonymous()
        .ExcludeFromDescription();
    }

    private static string BuildRobotsTxt(string publicBaseUrl)
    {
        var baseUrl = publicBaseUrl.TrimEnd('/');
        var sb = new StringBuilder();
        sb.AppendLine("User-agent: *");
        sb.AppendLine("Allow: /");
        sb.AppendLine("Disallow: /api/");
        sb.AppendLine("Disallow: /master-data/");
        sb.AppendLine("Disallow: /account");
        sb.AppendLine("Disallow: /change-password");
        sb.AppendLine("Disallow: /login");
        sb.AppendLine("Disallow: /register");
        sb.AppendLine("Disallow: /forgot-password");
        sb.AppendLine("Disallow: /reset-password");
        sb.AppendLine("Disallow: /builds/me");
        sb.AppendLine("Disallow: /builds/current");
        sb.AppendLine();
        sb.AppendFormat("Sitemap: {0}/sitemap.xml", baseUrl);
        sb.AppendLine();
        return sb.ToString();
    }
}

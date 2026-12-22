namespace PcBuilderBackend.Application.Common.Options;

public sealed class OpenRouterOptions
{
    public const string SectionName = "OpenRouter";

    public string ApiKey { get; set; } = string.Empty;
    public string BaseUrl { get; set; } = "https://openrouter.ai/api/v1";
    public string Model { get; set; } = string.Empty;
    public int TimeoutSeconds { get; set; } = 30;

    public void Validate()
    {
        if (string.IsNullOrWhiteSpace(ApiKey))
            throw new InvalidOperationException("OpenRouter:ApiKey is required.");
        if (string.IsNullOrWhiteSpace(BaseUrl) || !Uri.TryCreate(BaseUrl, UriKind.Absolute, out _))
            throw new InvalidOperationException("OpenRouter:BaseUrl must be an absolute URL.");
        if (string.IsNullOrWhiteSpace(Model))
            throw new InvalidOperationException("OpenRouter:Model is required.");
        if (TimeoutSeconds <= 0)
            throw new InvalidOperationException("OpenRouter:TimeoutSeconds must be greater than 0.");
    }
}

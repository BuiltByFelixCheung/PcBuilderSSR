using FluentAssertions;
using PcBuilderBackend.Application.Common.Options;

namespace PcBuilderBackend.Application.UnitTests.Common;

public class OpenRouterOptionsTests
{
    [Fact]
    public void Validate_accepts_a_complete_configuration()
    {
        var options = ValidOptions();

        options.Invoking(o => o.Validate()).Should().NotThrow();
    }

    [Theory]
    [InlineData("", "https://openrouter.ai/api/v1", "deepseek/deepseek-flash-latest", 30, "OpenRouter:ApiKey is required.")]
    [InlineData("sk-test", "not-a-url", "deepseek/deepseek-flash-latest", 30, "OpenRouter:BaseUrl must be an absolute URL.")]
    [InlineData("sk-test", "https://openrouter.ai/api/v1", "", 30, "OpenRouter:Model is required.")]
    [InlineData("sk-test", "https://openrouter.ai/api/v1", "deepseek/deepseek-flash-latest", 0, "OpenRouter:TimeoutSeconds must be greater than 0.")]
    public void Validate_rejects_invalid_configuration(
        string apiKey,
        string baseUrl,
        string model,
        int timeoutSeconds,
        string expected)
    {
        var options = new OpenRouterOptions
        {
            ApiKey = apiKey,
            BaseUrl = baseUrl,
            Model = model,
            TimeoutSeconds = timeoutSeconds
        };

        options.Invoking(o => o.Validate())
            .Should()
            .Throw<InvalidOperationException>()
            .WithMessage(expected);
    }

    private static OpenRouterOptions ValidOptions() => new()
    {
        ApiKey = "sk-test",
        BaseUrl = "https://openrouter.ai/api/v1",
        Model = "deepseek/deepseek-flash-latest",
        TimeoutSeconds = 30
    };
}

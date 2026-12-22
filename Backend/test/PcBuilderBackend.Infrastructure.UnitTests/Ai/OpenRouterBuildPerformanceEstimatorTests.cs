using FluentAssertions;
using Microsoft.Extensions.AI;
using NSubstitute;
using PcBuilderBackend.Application.Build.Dto;
using PcBuilderBackend.Application.Common.Options;
using PcBuilderBackend.Domain.Enums;
using PcBuilderBackend.Infrastructure.Ai;

namespace PcBuilderBackend.Infrastructure.UnitTests.Ai;

public class OpenRouterBuildPerformanceEstimatorTests
{
    private const string JsonPayload =
        """{"categories":[{"category":"Gaming","score":82,"summary":"Solid"},{"category":"LocalAi","score":45,"summary":"VRAM limited"},{"category":"ThreeDRendering","score":50,"summary":"Fine"}]}""";

    [Fact]
    public async Task EstimateAsync_returns_deserialized_estimate()
    {
        var chatClient = Substitute.For<IChatClient>();
        chatClient.GetResponseAsync(
                Arg.Any<IEnumerable<ChatMessage>>(),
                Arg.Any<ChatOptions?>(),
                Arg.Any<CancellationToken>())
            .Returns(new ChatResponse(new ChatMessage(ChatRole.Assistant, JsonPayload)));

        var estimator = new OpenRouterBuildPerformanceEstimator(chatClient, Options());

        var result = await estimator.EstimateAsync("system", "user", CancellationToken.None);

        result.Categories.Should().HaveCount(3);
        result.Categories[0].Category.Should().Be(PerformanceCategory.Gaming);
        result.Categories[0].Score.Should().Be(82);
        result.Categories[1].Category.Should().Be(PerformanceCategory.LocalAi);
        result.Categories[2].Category.Should().Be(PerformanceCategory.ThreeDRendering);
    }

    [Fact]
    public async Task EstimateAsync_sends_system_and_user_messages()
    {
        var chatClient = Substitute.For<IChatClient>();
        IReadOnlyList<ChatMessage>? captured = null;
        chatClient.GetResponseAsync(
                Arg.Do<IEnumerable<ChatMessage>>(messages => captured = messages.ToList()),
                Arg.Any<ChatOptions?>(),
                Arg.Any<CancellationToken>())
            .Returns(new ChatResponse(new ChatMessage(ChatRole.Assistant, JsonPayload)));

        var estimator = new OpenRouterBuildPerformanceEstimator(chatClient, Options());

        await estimator.EstimateAsync("You are an analyst.", """{"cpu":"7700"}""", CancellationToken.None);

        captured.Should().NotBeNull();
        captured!.Should().ContainSingle(m => m.Role == ChatRole.System && m.Text == "You are an analyst.");
        captured.Should().ContainSingle(m => m.Role == ChatRole.User && m.Text == """{"cpu":"7700"}""");
    }

    private static OpenRouterOptions Options() => new()
    {
        ApiKey = "sk-test",
        BaseUrl = "https://openrouter.ai/api/v1",
        Model = "deepseek/deepseek-flash-latest",
        TimeoutSeconds = 30
    };
}

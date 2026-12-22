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
        """{"categories":[{"category":"Gaming","score":82,"summary":"Solid"},{"category":"LocalAi","score":45,"summary":"VRAM limited"},{"category":"SoftwareDevelopment","score":70,"summary":"Fine"},{"category":"ContentCreation","score":66,"summary":"Fine"},{"category":"CadModeling","score":71,"summary":"Fine"},{"category":"ThreeDRendering","score":50,"summary":"Fine"}]}""";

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

        result.Categories.Should().HaveCount(6);
        result.Categories[0].Category.Should().Be(PerformanceCategory.Gaming);
        result.Categories[0].Score.Should().Be(82);
        result.Categories[1].Category.Should().Be(PerformanceCategory.LocalAi);
        result.Categories[5].Category.Should().Be(PerformanceCategory.ThreeDRendering);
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

    [Fact]
    public async Task EstimateAsync_rejects_partial_response()
    {
        const string partial = """{"categories":[{"category":"Gaming","score":82,"summary":"Solid"}]}""";

        var chatClient = Substitute.For<IChatClient>();
        chatClient.GetResponseAsync(
                Arg.Any<IEnumerable<ChatMessage>>(),
                Arg.Any<ChatOptions?>(),
                Arg.Any<CancellationToken>())
            .Returns(new ChatResponse(new ChatMessage(ChatRole.Assistant, partial)));

        var estimator = new OpenRouterBuildPerformanceEstimator(chatClient, Options());

        var act = () => estimator.EstimateAsync("system", "user", CancellationToken.None);

        await act.Should().ThrowAsync<InvalidOperationException>();
    }

    private static OpenRouterOptions Options() => new()
    {
        ApiKey = "sk-test",
        BaseUrl = "https://openrouter.ai/api/v1",
        Model = "deepseek/deepseek-v4-pro",
        TimeoutSeconds = 30
    };
}

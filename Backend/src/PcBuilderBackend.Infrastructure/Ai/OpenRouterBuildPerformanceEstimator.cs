using Microsoft.Extensions.AI;
using PcBuilderBackend.Application.Build;
using PcBuilderBackend.Application.Build.Dto;
using PcBuilderBackend.Application.Common.Options;
using PcBuilderBackend.Domain.Enums;

namespace PcBuilderBackend.Infrastructure.Ai;

public sealed class OpenRouterBuildPerformanceEstimator(
    IChatClient chatClient,
    OpenRouterOptions options) : IBuildPerformanceEstimator
{
    public async Task<BuildPerformanceEstimateDto> EstimateAsync(
        string system,
        string user,
        CancellationToken cancellationToken = default)
    {
        var response = await chatClient.GetResponseAsync<BuildPerformanceEstimateDto>(
            [
                new ChatMessage(ChatRole.System, system),
                new ChatMessage(ChatRole.User, user),
            ],
            new ChatOptions
            {
                ModelId = options.Model,
                ResponseFormat = ChatResponseFormat.Json
            },
            useJsonSchemaResponseFormat: false,
            cancellationToken);

        var estimate = response.Result
            ?? throw new InvalidOperationException("The model returned no performance estimate.");
        Validate(estimate);
        return estimate;
    }

    private static void Validate(BuildPerformanceEstimateDto estimate)
    {
        var expectedCount = Enum.GetValues<PerformanceCategory>().Length;
        if (estimate.Categories.Count != expectedCount)
            throw new InvalidOperationException(
                $"Expected {expectedCount} performance categories but received {estimate.Categories.Count}.");

        var seen = new HashSet<PerformanceCategory>();
        foreach (var category in estimate.Categories)
        {
            if (!seen.Add(category.Category))
                throw new InvalidOperationException($"Duplicate performance category '{category.Category}'.");

            if (category.Score is < 0 or > 100)
                throw new InvalidOperationException(
                    $"Score {category.Score} for '{category.Category}' is outside the 0-100 range.");
        }
    }
}

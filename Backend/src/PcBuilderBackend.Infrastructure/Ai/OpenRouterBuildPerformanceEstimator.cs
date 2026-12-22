using Microsoft.Extensions.AI;
using PcBuilderBackend.Application.Build;
using PcBuilderBackend.Application.Build.Dto;
using PcBuilderBackend.Application.Common.Options;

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

        return response.Result;
    }
}

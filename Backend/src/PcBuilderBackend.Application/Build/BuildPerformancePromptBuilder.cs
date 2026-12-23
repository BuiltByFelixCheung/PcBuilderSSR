using System.IO;
using System.Text.Json;
using PcBuilderBackend.Application.Build.Dto;

namespace PcBuilderBackend.Application.Build;

public interface IBuildPerformancePromptBuilder
{
    (string System, string User) Build(BuildPerformanceSpecDto spec);
}

public sealed class BuildPerformancePromptBuilder : IBuildPerformancePromptBuilder
{
    private static readonly string SystemPrompt = LoadPrompt();

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    public (string System, string User) Build(BuildPerformanceSpecDto spec)
    {
        var user = JsonSerializer.Serialize(spec, JsonOptions);
        return (SystemPrompt, user);
    }

    private static string LoadPrompt()
    {
        using var stream = typeof(BuildPerformancePromptBuilder).Assembly
            .GetManifestResourceStream("PcBuilderBackend.Application.Build.Prompts.estimate-build-performance.md")
            ?? throw new InvalidOperationException(
                "Embedded resource 'PcBuilderBackend.Application.Build.Prompts.estimate-build-performance.md' was not found.");

        using var reader = new StreamReader(stream);
        return reader.ReadToEnd();
    }
}

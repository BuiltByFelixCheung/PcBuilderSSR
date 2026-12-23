using System.Text.Json;
using FluentAssertions;
using PcBuilderBackend.Application.Build;
using PcBuilderBackend.Application.Build.Dto;

namespace PcBuilderBackend.Application.UnitTests.Build;

public class BuildPerformancePromptBuilderTests
{
    [Fact]
    public void Build_returns_system_prompt_covering_all_categories()
    {
        var builder = new BuildPerformancePromptBuilder();

        var (system, _) = builder.Build(new BuildPerformanceSpecDto("cpu", "ram", "gpu", "ssd"));

        system.Should().Contain("Gaming");
        system.Should().Contain("LocalAi");
        system.Should().Contain("SoftwareDevelopment");
        system.Should().Contain("ContentCreation");
        system.Should().Contain("CadModeling");
        system.Should().Contain("ThreeDRendering");
    }

    [Fact]
    public void Build_serializes_parts_as_camel_case_json()
    {
        var builder = new BuildPerformancePromptBuilder();

        var (_, user) = builder.Build(new BuildPerformanceSpecDto(
            "Ryzen 7 7700", "32 GB DDR5", "RTX 4070", "1 TB NVMe"));

        using var doc = JsonDocument.Parse(user);
        doc.RootElement.GetProperty("cpu").GetString().Should().Be("Ryzen 7 7700");
        doc.RootElement.GetProperty("ram").GetString().Should().Be("32 GB DDR5");
        doc.RootElement.GetProperty("gpu").GetString().Should().Be("RTX 4070");
        doc.RootElement.GetProperty("ssd").GetString().Should().Be("1 TB NVMe");
    }

    [Fact]
    public void Build_escapes_quotes_in_part_names()
    {
        var builder = new BuildPerformancePromptBuilder();

        var (_, user) = builder.Build(new BuildPerformanceSpecDto("Ryzen \"X\"", "ram", "gpu", "ssd"));

        using var doc = JsonDocument.Parse(user);
        doc.RootElement.GetProperty("cpu").GetString().Should().Be("Ryzen \"X\"");
    }
}

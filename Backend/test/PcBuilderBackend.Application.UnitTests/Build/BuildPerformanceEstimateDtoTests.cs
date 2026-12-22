using System.Text.Json;
using FluentAssertions;
using PcBuilderBackend.Application.Build.Dto;
using PcBuilderBackend.Domain.Enums;

namespace PcBuilderBackend.Application.UnitTests.Build;

public class BuildPerformanceEstimateDtoTests
{
    [Fact]
    public void Deserializes_model_output_with_string_category()
    {
        const string json = """
        {
          "categories": [
            { "category": "Gaming", "score": 82, "summary": "Solid" },
            { "category": "LocalAi", "score": 45, "summary": "VRAM limited" },
            { "category": "SoftwareDevelopment", "score": 70, "summary": "Fine" },
            { "category": "ContentCreation", "score": 66, "summary": "Fine" },
            { "category": "CadModeling", "score": 71, "summary": "Fine" },
            { "category": "ThreeDRendering", "score": 50, "summary": "Fine" }
          ]
        }
        """;

        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);

        var dto = JsonSerializer.Deserialize<BuildPerformanceEstimateDto>(json, options);

        dto.Should().NotBeNull();
        dto!.Categories.Should().HaveCount(6);
        dto.Categories[0].Category.Should().Be(PerformanceCategory.Gaming);
        dto.Categories[1].Category.Should().Be(PerformanceCategory.LocalAi);
        dto.Categories[1].Score.Should().Be(45);
        dto.Categories[5].Category.Should().Be(PerformanceCategory.ThreeDRendering);
    }
}

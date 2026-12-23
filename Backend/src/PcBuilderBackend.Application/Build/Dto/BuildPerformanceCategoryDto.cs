using System.Text.Json.Serialization;
using PcBuilderBackend.Domain.Enums;

namespace PcBuilderBackend.Application.Build.Dto;

public sealed record BuildPerformanceCategoryDto(
    [property: JsonConverter(typeof(JsonStringEnumConverter<PerformanceCategory>))]
    PerformanceCategory Category,
    int Score,
    string Summary);

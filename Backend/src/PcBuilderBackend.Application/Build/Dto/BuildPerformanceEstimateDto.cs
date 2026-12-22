namespace PcBuilderBackend.Application.Build.Dto;

public sealed record BuildPerformanceEstimateDto(
    IReadOnlyList<BuildPerformanceCategoryDto> Categories);

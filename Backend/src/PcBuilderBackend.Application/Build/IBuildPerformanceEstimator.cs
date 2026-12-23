using PcBuilderBackend.Application.Build.Dto;

namespace PcBuilderBackend.Application.Build;

public interface IBuildPerformanceEstimator
{
    Task<BuildPerformanceEstimateDto> EstimateAsync(
        string system,
        string user,
        CancellationToken cancellationToken = default);
}

using MediatR;
using PcBuilderBackend.Application.Build.Dto;

namespace PcBuilderBackend.Application.Build.Queries;

public record EstimateBuildPerformanceQuery(
    Guid? CpuId,
    Guid? RamKitId,
    Guid? GraphicsCardId,
    List<PcBuildPartDto>? StorageDevices) : IRequest<BuildPerformanceEstimateDto>;

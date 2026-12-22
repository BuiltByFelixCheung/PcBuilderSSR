using MediatR;
using PcBuilderBackend.Application.Build.Dto;
using PcBuilderBackend.Application.Common.Interfaces;
using PcBuilderBackend.Domain.Entities;

namespace PcBuilderBackend.Application.Build.Queries;

public class EstimateBuildPerformanceHandler(
    ICatalogRepository catalog,
    IBuildPerformancePromptBuilder promptBuilder,
    IBuildPerformanceEstimator estimator,
    ICacheService cache) : IRequestHandler<EstimateBuildPerformanceQuery, BuildPerformanceEstimateDto>
{
    private static readonly TimeSpan CacheTtl = TimeSpan.FromHours(24);

    public async Task<BuildPerformanceEstimateDto> Handle(
        EstimateBuildPerformanceQuery query,
        CancellationToken cancellationToken)
    {
        var key = BuildCacheKey(query);

        return await cache.GetOrSetAsync(
            key,
            async token =>
            {
                var cpu = query.CpuId is { } cpuId ? await catalog.GetCpuByIdAsync(cpuId) : null;
                var ram = query.RamKitId is { } ramId ? await catalog.GetRamByIdAsync(ramId) : null;
                var gpu = query.GraphicsCardId is { } gpuId ? await catalog.GetGraphicsCardByIdAsync(gpuId) : null;
                var drives = await LoadDrivesAsync(query.StorageDevices);

                var spec = new BuildPerformanceSpecDto(
                    DescribeCpu(cpu),
                    DescribeRam(ram),
                    DescribeGpu(gpu),
                    DescribeStorage(drives));

                var (system, user) = promptBuilder.Build(spec);
                return await estimator.EstimateAsync(system, user, token);
            },
            CacheTtl,
            cancellationToken);
    }

    private async Task<List<StorageDrive>> LoadDrivesAsync(List<PcBuildPartDto>? rows)
    {
        if (rows is null || rows.Count == 0)
            return [];

        var ids = rows.Select(row => row.PartId).Distinct().ToList();
        return await catalog.GetStorageDevicesByIdsAsync(ids);
    }

    private static string BuildCacheKey(EstimateBuildPerformanceQuery query)
    {
        var storage = (query.StorageDevices ?? [])
            .Select(row => row.PartId)
            .OrderBy(id => id)
            .Select(id => id.ToString());

        return $"build-performance:{query.CpuId}:{query.RamKitId}:{query.GraphicsCardId}:{string.Join(",", storage)}";
    }

    private static string DescribeCpu(Cpu? cpu) => cpu?.Name ?? "Not specified";

    private static string DescribeRam(Ram? ram) => ram is null
        ? "Not specified"
        : $"{ram.Name} ({ram.TotalMemorySizeGb} GB, {ram.MaxMemorySpeedMts} MT/s)";

    private static string DescribeGpu(GraphicsCard? gpu) => gpu is null
        ? "None (integrated graphics)"
        : $"{gpu.Name} ({gpu.VideoMemoryGb} GB VRAM)";

    private static string DescribeStorage(IReadOnlyList<StorageDrive> drives) => drives.Count == 0
        ? "None"
        : string.Join(", ", drives.Select(d => $"{d.Name} ({d.CapacityGb} GB)"));
}

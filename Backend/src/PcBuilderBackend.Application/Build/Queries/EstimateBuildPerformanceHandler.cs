using System.Collections.Concurrent;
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

    // In-process per-key gate so concurrent cache misses for the same build compute
    // the paid estimate exactly once (avoids a cache-stampede on the upstream API).
    private static readonly ConcurrentDictionary<string, SemaphoreSlim> Gates = new();

    public async Task<BuildPerformanceEstimateDto> Handle(
        EstimateBuildPerformanceQuery query,
        CancellationToken cancellationToken)
    {
        var key = BuildCacheKey(query);
        var gate = Gates.GetOrAdd(key, _ => new SemaphoreSlim(1, 1));

        await gate.WaitAsync(cancellationToken);
        try
        {
            return await cache.GetOrSetAsync(
                key,
                token => ComputeAsync(query, token),
                CacheTtl,
                cancellationToken);
        }
        finally
        {
            gate.Release();
        }
    }

    private async Task<BuildPerformanceEstimateDto> ComputeAsync(
        EstimateBuildPerformanceQuery query,
        CancellationToken cancellationToken)
    {
        var cpu = query.CpuId is { } cpuId
            ? await catalog.GetCpuByIdAsync(cpuId) ?? throw new ArgumentException($"Part {cpuId} was not found.")
            : null;
        var ram = query.RamKitId is { } ramId
            ? await catalog.GetRamByIdAsync(ramId) ?? throw new ArgumentException($"Part {ramId} was not found.")
            : null;
        var gpu = query.GraphicsCardId is { } gpuId
            ? await catalog.GetGraphicsCardByIdAsync(gpuId) ?? throw new ArgumentException($"Part {gpuId} was not found.")
            : null;
        var drives = await LoadDrivesAsync(query.StorageDevices);

        var spec = new BuildPerformanceSpecDto(
            DescribeCpu(cpu),
            DescribeRam(ram),
            DescribeGpu(gpu),
            DescribeStorage(drives));

        var (system, user) = promptBuilder.Build(spec);
        return await estimator.EstimateAsync(system, user, cancellationToken);
    }

    private async Task<List<StorageDrive>> LoadDrivesAsync(List<PcBuildPartDto>? rows)
    {
        if (rows is null || rows.Count == 0)
            return [];

        var ids = rows.Select(row => row.PartId).Distinct().ToList();
        var byId = (await catalog.GetStorageDevicesByIdsAsync(ids)).ToDictionary(drive => drive.Id);

        var drives = new List<StorageDrive>();
        foreach (var row in rows)
        {
            if (!byId.TryGetValue(row.PartId, out var drive))
                throw new ArgumentException($"Part {row.PartId} was not found.");

            ArgumentOutOfRangeException.ThrowIfNegativeOrZero(row.Quantity);
            if (row.Quantity > 64)
                throw new ArgumentOutOfRangeException(nameof(row), "Quantity exceeds the supported maximum.");

            for (var i = 0; i < row.Quantity; i++)
                drives.Add(drive);
        }

        return drives;
    }

    private static string BuildCacheKey(EstimateBuildPerformanceQuery query)
    {
        var storage = (query.StorageDevices ?? [])
            .Select(row => $"{row.PartId}x{row.Quantity}")
            .OrderBy(entry => entry);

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
        : string.Join(", ", drives
            .GroupBy(drive => drive.Id)
            .Select(group => $"{group.Count()}x {group.First().Name} ({group.First().CapacityGb} GB)"));
}

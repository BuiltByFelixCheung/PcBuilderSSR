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
    private const int MaxStorageQuantity = 64;
    private static readonly TimeSpan CacheTtl = TimeSpan.FromHours(24);

    // Reference-counted per-key gate so concurrent cache misses for the same build
    // compute the paid estimate exactly once, while entries are reclaimed after use.
    private static readonly ConcurrentDictionary<string, Gate> Gates = new();

    public async Task<BuildPerformanceEstimateDto> Handle(
        EstimateBuildPerformanceQuery query,
        CancellationToken cancellationToken)
    {
        var key = BuildCacheKey(query);
        var gate = AcquireGate(key);
        var acquired = false;

        try
        {
            await gate.Semaphore.WaitAsync(cancellationToken);
            acquired = true;

            return await cache.GetOrSetAsync(
                key,
                token => ComputeAsync(query, token),
                CacheTtl,
                cancellationToken);
        }
        finally
        {
            if (acquired)
                gate.Semaphore.Release();

            ReleaseGate(key, gate);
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

    private async Task<List<(StorageDrive Drive, int Quantity)>> LoadDrivesAsync(List<PcBuildPartDto>? rows)
    {
        if (rows is null || rows.Count == 0)
            return [];

        var ids = rows.Select(row => row.PartId).Distinct().ToList();
        var byId = (await catalog.GetStorageDevicesByIdsAsync(ids)).ToDictionary(drive => drive.Id);

        var drives = new List<(StorageDrive Drive, int Quantity)>();
        foreach (var row in rows)
        {
            if (!byId.TryGetValue(row.PartId, out var drive))
                throw new ArgumentException($"Part {row.PartId} was not found.");

            ArgumentOutOfRangeException.ThrowIfNegativeOrZero(row.Quantity);
            if (row.Quantity > MaxStorageQuantity)
                throw new ArgumentOutOfRangeException(
                    nameof(row.Quantity), $"Storage quantity exceeds the supported maximum of {MaxStorageQuantity}.");

            drives.Add((drive, row.Quantity));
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

    private static string DescribeStorage(IReadOnlyList<(StorageDrive Drive, int Quantity)> drives) =>
        drives.Count == 0
            ? "None"
            : string.Join(", ", drives
                .GroupBy(item => item.Drive.Id)
                .Select(group => $"{group.Sum(item => item.Quantity)}x {group.First().Drive.Name} ({group.First().Drive.CapacityGb} GB)"));

    private static Gate AcquireGate(string key)
    {
        lock (Gates)
        {
            if (Gates.TryGetValue(key, out var gate))
            {
                Interlocked.Increment(ref gate.Users);
                return gate;
            }

            var created = new Gate { Semaphore = new SemaphoreSlim(1, 1), Users = 1 };
            Gates.TryAdd(key, created);
            return created;
        }
    }

    private static void ReleaseGate(string key, Gate gate)
    {
        lock (Gates)
        {
            if (Interlocked.Decrement(ref gate.Users) == 0)
                Gates.TryRemove(key, out _);
        }
    }

    private sealed class Gate
    {
        public required SemaphoreSlim Semaphore { get; init; }
        public int Users;
    }
}

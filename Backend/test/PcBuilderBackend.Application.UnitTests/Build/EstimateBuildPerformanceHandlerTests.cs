using FluentAssertions;
using NSubstitute;
using PcBuilderBackend.Application.Build;
using PcBuilderBackend.Application.Build.Dto;
using PcBuilderBackend.Application.Build.Queries;
using PcBuilderBackend.Application.Common.Interfaces;
using PcBuilderBackend.Domain.Entities;
using PcBuilderBackend.Domain.Enums;
using PcBuilderBackend.Domain.ValueObjects;

namespace PcBuilderBackend.Application.UnitTests.Build;

public class EstimateBuildPerformanceHandlerTests
{
    private static readonly Guid ManufacturerId = Guid.NewGuid();

    [Fact]
    public async Task Cache_miss_resolves_parts_builds_prompt_and_estimates()
    {
        var catalog = Substitute.For<ICatalogRepository>();
        var cpu = CreateCpu("Ryzen 7 7700");
        var ram = CreateRam("Vengeance", 32, 6000);
        var gpu = CreateGpu("RTX 4070", 12);
        var drive = CreateDrive("980 Pro", 1000);
        catalog.GetCpuByIdAsync(cpu.Id).Returns(cpu);
        catalog.GetRamByIdAsync(ram.Id).Returns(ram);
        catalog.GetGraphicsCardByIdAsync(gpu.Id).Returns(gpu);
        catalog.GetStorageDevicesByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>()).Returns(new List<StorageDrive> { drive });

        var promptBuilder = Substitute.For<IBuildPerformancePromptBuilder>();
        promptBuilder.Build(Arg.Any<BuildPerformanceSpecDto>()).Returns(("system-prompt", "user-prompt"));

        var estimator = Substitute.For<IBuildPerformanceEstimator>();
        var estimate = Estimate(PerformanceCategory.Gaming, 90);
        estimator.EstimateAsync("system-prompt", "user-prompt", Arg.Any<CancellationToken>()).Returns(estimate);

        var handler = new EstimateBuildPerformanceHandler(catalog, promptBuilder, estimator, new RecordingCacheService());

        var query = new EstimateBuildPerformanceQuery(
            cpu.Id, ram.Id, gpu.Id,
            [new PcBuildPartDto(PcBuildPartType.StorageDrive, drive.Id, 1)]);

        var result = await handler.Handle(query, CancellationToken.None);

        result.Should().BeSameAs(estimate);

        await catalog.Received(1).GetCpuByIdAsync(cpu.Id);
        await catalog.Received(1).GetRamByIdAsync(ram.Id);
        await catalog.Received(1).GetGraphicsCardByIdAsync(gpu.Id);
        await catalog.Received(1).GetStorageDevicesByIdsAsync(
            Arg.Is<IReadOnlyCollection<Guid>>(ids => ids.Contains(drive.Id)));

        promptBuilder.Received(1).Build(Arg.Is<BuildPerformanceSpecDto>(s =>
            s.Cpu == "Ryzen 7 7700"
            && s.Ram.Contains("32 GB")
            && s.Gpu.Contains("12 GB")
            && s.Ssd.Contains("1000 GB")));

        await estimator.Received(1).EstimateAsync("system-prompt", "user-prompt", Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Repeated_query_serves_cached_result_without_reestimating()
    {
        var catalog = Substitute.For<ICatalogRepository>();
        var promptBuilder = Substitute.For<IBuildPerformancePromptBuilder>();
        var estimator = Substitute.For<IBuildPerformanceEstimator>();
        var estimate = Estimate(PerformanceCategory.Gaming, 90);
        estimator.EstimateAsync(Arg.Any<string>(), Arg.Any<string>(), Arg.Any<CancellationToken>()).Returns(estimate);

        var handler = new EstimateBuildPerformanceHandler(catalog, promptBuilder, estimator, new RecordingCacheService());
        var query = new EstimateBuildPerformanceQuery(null, null, null, []);

        var first = await handler.Handle(query, CancellationToken.None);
        var second = await handler.Handle(query, CancellationToken.None);

        second.Should().BeSameAs(first);
        await estimator.Received(1).EstimateAsync(Arg.Any<string>(), Arg.Any<string>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Storage_order_does_not_affect_cache_key()
    {
        var drive1 = CreateDrive("D1", 1000);
        var drive2 = CreateDrive("D2", 2000);
        var catalog = Substitute.For<ICatalogRepository>();
        catalog.GetStorageDevicesByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>())
            .Returns(new List<StorageDrive> { drive1, drive2 });
        var promptBuilder = Substitute.For<IBuildPerformancePromptBuilder>();
        var estimator = Substitute.For<IBuildPerformanceEstimator>();
        var estimate = Estimate(PerformanceCategory.Gaming, 90);
        estimator.EstimateAsync(Arg.Any<string>(), Arg.Any<string>(), Arg.Any<CancellationToken>()).Returns(estimate);

        var handler = new EstimateBuildPerformanceHandler(catalog, promptBuilder, estimator, new RecordingCacheService());

        var q1 = new EstimateBuildPerformanceQuery(null, null, null,
            [new PcBuildPartDto(PcBuildPartType.StorageDrive, drive1.Id, 1), new PcBuildPartDto(PcBuildPartType.StorageDrive, drive2.Id, 1)]);
        var q2 = new EstimateBuildPerformanceQuery(null, null, null,
            [new PcBuildPartDto(PcBuildPartType.StorageDrive, drive2.Id, 1), new PcBuildPartDto(PcBuildPartType.StorageDrive, drive1.Id, 1)]);

        await handler.Handle(q1, CancellationToken.None);
        await handler.Handle(q2, CancellationToken.None);

        await estimator.Received(1).EstimateAsync(Arg.Any<string>(), Arg.Any<string>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Storage_quantity_affects_cache_key()
    {
        var drive = CreateDrive("D1", 1000);
        var catalog = Substitute.For<ICatalogRepository>();
        catalog.GetStorageDevicesByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>())
            .Returns(new List<StorageDrive> { drive });
        var promptBuilder = Substitute.For<IBuildPerformancePromptBuilder>();
        var estimator = Substitute.For<IBuildPerformanceEstimator>();
        var estimate = Estimate(PerformanceCategory.Gaming, 90);
        estimator.EstimateAsync(Arg.Any<string>(), Arg.Any<string>(), Arg.Any<CancellationToken>()).Returns(estimate);

        var handler = new EstimateBuildPerformanceHandler(catalog, promptBuilder, estimator, new RecordingCacheService());

        var q1 = new EstimateBuildPerformanceQuery(null, null, null,
            [new PcBuildPartDto(PcBuildPartType.StorageDrive, drive.Id, 1)]);
        var q2 = new EstimateBuildPerformanceQuery(null, null, null,
            [new PcBuildPartDto(PcBuildPartType.StorageDrive, drive.Id, 2)]);

        await handler.Handle(q1, CancellationToken.None);
        await handler.Handle(q2, CancellationToken.None);

        await estimator.Received(2).EstimateAsync(Arg.Any<string>(), Arg.Any<string>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Excessive_storage_quantity_throws()
    {
        var drive = CreateDrive("D1", 1000);
        var catalog = Substitute.For<ICatalogRepository>();
        catalog.GetStorageDevicesByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>())
            .Returns(new List<StorageDrive> { drive });

        var handler = new EstimateBuildPerformanceHandler(
            catalog,
            Substitute.For<IBuildPerformancePromptBuilder>(),
            Substitute.For<IBuildPerformanceEstimator>(),
            new RecordingCacheService());

        var query = new EstimateBuildPerformanceQuery(null, null, null,
            [new PcBuildPartDto(PcBuildPartType.StorageDrive, drive.Id, 65)]);

        var act = () => handler.Handle(query, CancellationToken.None);

        await act.Should().ThrowAsync<ArgumentException>();
    }

    [Fact]
    public async Task Unknown_part_id_throws()
    {
        var catalog = Substitute.For<ICatalogRepository>();
        catalog.GetCpuByIdAsync(Arg.Any<Guid>()).Returns(Task.FromResult<Cpu?>(null));

        var handler = new EstimateBuildPerformanceHandler(
            catalog,
            Substitute.For<IBuildPerformancePromptBuilder>(),
            Substitute.For<IBuildPerformanceEstimator>(),
            new RecordingCacheService());

        var query = new EstimateBuildPerformanceQuery(Guid.NewGuid(), null, null, []);

        var act = () => handler.Handle(query, CancellationToken.None);

        await act.Should().ThrowAsync<ArgumentException>();
    }

    [Fact]
    public async Task Concurrent_identical_requests_estimate_once()
    {
        var catalog = Substitute.For<ICatalogRepository>();
        var promptBuilder = Substitute.For<IBuildPerformancePromptBuilder>();
        var estimator = Substitute.For<IBuildPerformanceEstimator>();
        var estimate = Estimate(PerformanceCategory.Gaming, 90);
        estimator.EstimateAsync(Arg.Any<string>(), Arg.Any<string>(), Arg.Any<CancellationToken>())
            .Returns(_ => Delayed(estimate));

        var handler = new EstimateBuildPerformanceHandler(catalog, promptBuilder, estimator, new RecordingCacheService());
        var query = new EstimateBuildPerformanceQuery(null, null, null, []);

        var first = handler.Handle(query, CancellationToken.None);
        var second = handler.Handle(query, CancellationToken.None);

        await Task.WhenAll(first, second);

        await estimator.Received(1).EstimateAsync(Arg.Any<string>(), Arg.Any<string>(), Arg.Any<CancellationToken>());
    }

    private static async Task<BuildPerformanceEstimateDto> Delayed(BuildPerformanceEstimateDto estimate)
    {
        await Task.Delay(100);
        return estimate;
    }

    private static BuildPerformanceEstimateDto Estimate(PerformanceCategory category, int score) =>
        new([new BuildPerformanceCategoryDto(category, score, "summary")]);

    private static Cpu CreateCpu(string name) => new(name, ManufacturerId, new CpuSpecs
    {
        SocketId = Guid.NewGuid(),
        SeriesId = Guid.NewGuid(),
        MaxMemoryGb = 128,
        IntegratedGraphics = true,
        IncludedStockCooler = true,
        ThermalDesignPower = 65,
        PowerConsumptionWatts = 88
    });

    private static Ram CreateRam(string name, int totalGb, int speedMts) => new(name, ManufacturerId, new RamSpecs
    {
        Color = "Black",
        DdrGeneration = DdrGeneration.Ddr5,
        RamFormFactor = RamFormFactor.UDimm,
        RamRank = RamRank.DualRank,
        MemorySizePerStickGb = totalGb / 2,
        TotalMemorySizeGb = totalGb,
        ModulesCount = 2,
        MaxMemorySpeedMts = speedMts,
        HeightMm = 35
    });

    private static GraphicsCard CreateGpu(string name, int vramGb) => new(name, ManufacturerId, new GraphicsCardSpecs
    {
        GpuId = Guid.NewGuid(),
        VideoMemoryGb = vramGb,
        PcieSlotsUsed = 2,
        PcieGeneration = PcieGeneration.Gen4,
        IsLowProfile = false,
        LengthMm = 300,
        WidthMm = 120,
        HeightMm = 50,
        PowerConsumptionWatts = 200,
        PowerConnectorType = PsuCableType.Pcie6Plus2Pin,
        PowerConnectorCount = 2
    });

    private static StorageDrive CreateDrive(string name, int capacityGb) => new(name, ManufacturerId, new StorageDriveSpecs
    {
        Media = StorageMedia.Ssd,
        Interface = StorageInterface.Sata,
        FormFactor = StorageFormFactor.Sata25,
        CapacityGb = capacityGb
    });

    private sealed class RecordingCacheService : ICacheService
    {
        private readonly Dictionary<string, object?> _store = [];

        public Task<T?> GetAsync<T>(string key, CancellationToken cancellationToken = default) =>
            Task.FromResult(_store.TryGetValue(key, out var value) ? (T?)value : default);

        public Task SetAsync<T>(
            string key,
            T value,
            TimeSpan? absoluteExpiration = null,
            CancellationToken cancellationToken = default)
        {
            _store[key] = value;
            return Task.CompletedTask;
        }

        public Task RemoveAsync(string key, CancellationToken cancellationToken = default)
        {
            _store.Remove(key);
            return Task.CompletedTask;
        }

        public Task RemoveByPrefixAsync(string prefix, CancellationToken cancellationToken = default) =>
            Task.CompletedTask;

        public async Task<T> GetOrSetAsync<T>(
            string key,
            Func<CancellationToken, Task<T>> factory,
            TimeSpan? absoluteExpiration = null,
            CancellationToken cancellationToken = default)
        {
            if (_store.TryGetValue(key, out var value))
                return (T)value!;

            var result = await factory(cancellationToken);
            _store[key] = result;
            return result;
        }
    }
}

namespace PcBuilderBackend.Application.Build.Dto;

public sealed record BuildPerformanceSpecDto(
    string Cpu,
    string Ram,
    string Gpu,
    string Ssd);

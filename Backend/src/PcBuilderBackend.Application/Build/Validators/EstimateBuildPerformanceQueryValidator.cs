using FluentValidation;
using PcBuilderBackend.Application.Build.Queries;
using PcBuilderBackend.Domain.Enums;

namespace PcBuilderBackend.Application.Build.Validators;

public sealed class EstimateBuildPerformanceQueryValidator
    : AbstractValidator<EstimateBuildPerformanceQuery>
{
    public EstimateBuildPerformanceQueryValidator()
    {
        RuleFor(x => x.StorageDevices).NotNull();
        PcBuildPartRules.Parts(
            RuleForEach(x => x.StorageDevices),
            PcBuildPartType.StorageDrive);
    }
}

# Microsoft publishes sdk:11.0. The patch tag sdk:11.0.0 is not on MCR.
FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build
WORKDIR /src

COPY src/PcBuilderBackend.Domain/PcBuilderBackend.Domain.csproj src/PcBuilderBackend.Domain/
COPY src/PcBuilderBackend.Application/PcBuilderBackend.Application.csproj src/PcBuilderBackend.Application/
COPY src/PcBuilderBackend.Infrastructure/PcBuilderBackend.Infrastructure.csproj src/PcBuilderBackend.Infrastructure/
COPY src/PcBuilderBackend.Api/PcBuilderBackend.Api.csproj src/PcBuilderBackend.Api/
RUN dotnet restore src/PcBuilderBackend.Api/PcBuilderBackend.Api.csproj

COPY src/ src/
RUN dotnet publish src/PcBuilderBackend.Api/PcBuilderBackend.Api.csproj \
    -c Release \
    -o /app/publish \
    --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:11.0.0 AS final
# 11.0.0 is the November 2026 runtime. Upgrade the Ubuntu packages at build
# time so later base-image fixes are included even when the tag is unchanged.
RUN apt-get update \
    && DEBIAN_FRONTEND=noninteractive apt-get upgrade -y --no-install-recommends \
    && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY --from=build --chown=$APP_UID:$APP_UID /app/publish .
USER $APP_UID

ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "PcBuilderBackend.Api.dll"]

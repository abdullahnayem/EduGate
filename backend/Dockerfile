# syntax=docker/dockerfile:1.7
# Build context MUST be the repository root (the API image bundles /database/seed):
#   docker build -f backend/Dockerfile -t edugate-api .
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY backend/EduGate.sln backend/
COPY backend/src/EduGate.Domain/EduGate.Domain.csproj backend/src/EduGate.Domain/
COPY backend/src/EduGate.Application/EduGate.Application.csproj backend/src/EduGate.Application/
COPY backend/src/EduGate.Infrastructure/EduGate.Infrastructure.csproj backend/src/EduGate.Infrastructure/
COPY backend/src/EduGate.API/EduGate.API.csproj backend/src/EduGate.API/
RUN dotnet restore backend/src/EduGate.API/EduGate.API.csproj
COPY backend/src backend/src
COPY database/seed database/seed
RUN dotnet publish backend/src/EduGate.API/EduGate.API.csproj -c Release -o /out --no-restore /p:UseAppHost=false

# Debian-based runtime (SkiaSharp native assets need glibc); runs as the non-root `app` user.
FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS runtime
WORKDIR /app
ENV ASPNETCORE_URLS=http://+:8080 \
    ASPNETCORE_ENVIRONMENT=Production \
    DOTNET_gcServer=0 \
    DOTNET_EnableDiagnostics=0
RUN apt-get update && apt-get install -y --no-install-recommends libfontconfig1 && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /app/storage /app/keys /var/log/edugate && chown -R app:app /app /var/log/edugate
COPY --from=build --chown=app:app /out .
USER app
EXPOSE 8080
ENTRYPOINT ["dotnet", "EduGate.API.dll"]

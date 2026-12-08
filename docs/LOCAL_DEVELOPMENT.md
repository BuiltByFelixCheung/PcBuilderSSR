# Local development

This guide covers running PcBuilderSSR on a developer machine.

## Prerequisites

- .NET SDK 11
- Node.js 20+ and npm (tested locally with Node 24)
- PostgreSQL
- Redis
- Optional: SMTP server, S3-compatible object storage
- `dotnet-ef` via the local tool manifest (`dotnet tool restore`)

## 1. Start dependencies

Local development uses its own PostgreSQL and Redis. `docker-compose.yml` is the production-like stack: it starts the API, the SSR frontend, and nginx, and expects PcBuilder's existing PostgreSQL, Redis, and MinIO. Do not use that file to start the databases below.

Docker example:

```bash
docker run --rm --name pcbuilder-postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=pcbuilder \
  -p 5432:5432 -d postgres:17

docker run --rm --name pcbuilder-redis \
  -p 6379:6379 -d redis:7
```

## 2. Configure the backend

From `Backend/src/PcBuilderBackend.Api`:

```bash
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5432;Database=pcbuilder;Username=postgres;Password=postgres"
dotnet user-secrets set "ConnectionStrings:IdentityConnection" "Host=localhost;Port=5432;Database=pcbuilder;Username=postgres;Password=postgres"
dotnet user-secrets set "Jwt:Key" "replace-with-at-least-32-random-characters"
dotnet user-secrets set "Smtp:Host" "localhost"
dotnet user-secrets set "Smtp:Port" "1025"
dotnet user-secrets set "Smtp:From" "noreply@localhost"
dotnet user-secrets set "Smtp:UseStartTls" "false"
dotnet user-secrets set "Admin:Email" "admin@localhost"
dotnet user-secrets set "Admin:Password" "ChangeMe!Admin1"
```

`appsettings.Development.json` ships placeholder Infisical values. Because the four values are non-empty, the app treats Infisical as configured and tries to load configuration from it. For a local-only run, blank all four through user secrets or environment variables:

```bash
dotnet user-secrets set "Infisical:Url" ""
dotnet user-secrets set "Infisical:ProjectId" ""
dotnet user-secrets set "Infisical:ClientId" ""
dotnet user-secrets set "Infisical:ClientSecret" ""
```

Configuration notes:

- `Jwt:Key` is required and must be at least 32 characters.
- `Smtp:Host` and `Smtp:From` are required even if mail is not used during development.
- `Admin:Email` + `Admin:Password` create the initial admin. If either is missing, admin seeding is skipped.
- `ConnectionStrings:Redis` defaults to `localhost:6379`.
- Picture uploads require `S3:BucketName`, `S3:AccessKey`, `S3:SecretKey`, and `S3:ServiceUrl`.
- Environment-variable form uses double underscores, for example `ConnectionStrings__DefaultConnection`, `Jwt__Key`, `Smtp__Host`, and `Admin__Email`.

## 3. Apply database migrations

```bash
cd Backend
dotnet tool restore

dotnet ef database update \
  --project src/PcBuilderBackend.Infrastructure \
  --startup-project src/PcBuilderBackend.Api \
  --context PcBuilderDbContext
```

The API applies identity migrations automatically through `IdentitySeeder` at startup. The core `PcBuilderDbContext` migrations are applied by the command above.

See also [DATABASE_SETUP.md](DATABASE_SETUP.md).

## 4. Run the API

```bash
cd Backend
dotnet run --project src/PcBuilderBackend.Api
```

- HTTP: `http://localhost:5155`
- HTTPS profile: `https://localhost:7062` with `--launch-profile https`
- OpenAPI JSON: `http://localhost:5155/openapi/v1.json`
- Scalar UI: mapped in Development only; usually `/scalar/v1` (check the startup output for the exact route)
- Sample requests: `Backend/src/PcBuilderBackend.Api/PcBuilderBackend.Api.http`

## 5. Run the frontend

```bash
cd Frontend
npm ci
npm run dev
```

- App: `http://localhost:5173`
- In development, `/api/*` is proxied to `http://localhost:5155` by `vite.config.ts`.
- SSR calls use `API_INTERNAL_URL` directly and default to `http://localhost:5155`. It must be an origin without `/api`.

Optional overrides:

```bash
API_INTERNAL_URL=http://localhost:5155 \
PUBLIC_APP_URL=http://localhost:5173 \
npm run dev
```

## Debugging

### Backend

Use `dotnet watch` to rebuild on change:

```bash
cd Backend
dotnet watch --project src/PcBuilderBackend.Api run
```

Useful breakpoint locations:

- Minimal API routes: `Backend/src/PcBuilderBackend.Api/Endpoints/**`
- Startup and request pipeline: `Backend/src/PcBuilderBackend.Api/Program.cs`
- Business logic: `Backend/src/PcBuilderBackend.Application/**/Commands|Queries/*Handler.cs`
- EF queries/repositories: `Backend/src/PcBuilderBackend.Infrastructure/Persistence/**`
- Compatibility rules: `Backend/src/PcBuilderBackend.Domain/Compatibility/**`
- Validation and error responses: `Backend/src/PcBuilderBackend.Api/ExceptionHandling/GlobalExceptionHandler.cs`

VS Code / C# Dev Kit launch configuration:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Backend API",
      "type": "coreclr",
      "request": "launch",
      "program": "${workspaceFolder}/Backend/src/PcBuilderBackend.Api/bin/Debug/net11.0/PcBuilderBackend.Api.dll",
      "cwd": "${workspaceFolder}/Backend/src/PcBuilderBackend.Api",
      "env": {
        "ASPNETCORE_ENVIRONMENT": "Development",
        "ASPNETCORE_URLS": "http://localhost:5155"
      },
      "console": "integratedTerminal"
    }
  ]
}
```

Build first with `dotnet build Backend/PcBuilderBackend.sln`, or add a pre-launch task.

Useful diagnostics:

- `appsettings.Development.json` sets `PcBuilderBackend.Application` logging to `Debug`.
- Enable EF SQL logging:

  ```bash
  Logging__LogLevel__Microsoft.EntityFrameworkCore.Database.Command=Information \
    dotnet run --project src/PcBuilderBackend.Api
  ```

- In Development, ProblemDetails responses include `detail`, `exception`, and `traceId`; correlate these with console logs.
- Use `PcBuilderBackend.Api.http` with the VS Code REST Client, Rider, or Visual Studio to exercise auth, catalog, and build endpoints.
- Authentication accepts either `Authorization: Bearer <jwt>` or `X-Api-Key: <key>`.

### Frontend

- Use browser DevTools (Sources, Network, Console) against `http://localhost:5173`.
- Vite and React Router show runtime and loader errors in the terminal and in the browser overlay.
- Route definitions: `Frontend/app/routes.ts`.
- SSR loaders: `Frontend/app/routes/**`, `Frontend/src/ssr/loaders.ts`, and the root loader in `Frontend/app/root.tsx`.
- Server-side API calls: `Frontend/app/server/api.ts`.
- Session and refresh-cookie bridge: `Frontend/app/server/auth.ts` and `Frontend/src/api/client.ts`.
- Debug SSR with Node's inspector:

  ```bash
  cd Frontend
  NODE_OPTIONS=--inspect=9229 npm run dev
  ```

  Then attach a Node debugger on port `9229`, or run `npm run dev` in VS Code's JavaScript Debug Terminal and set breakpoints in `app/**`.

- Inspect the server-rendered response:

  ```bash
  curl -i http://localhost:5173/
  ```

- Check the browser Network tab for `/api/...` responses. A page-level "The API is temporarily unavailable" usually means an SSR API request threw a 502 because the backend was down or `API_INTERNAL_URL` was wrong.
- Run `npm run typecheck` for React Router typegen plus TypeScript, and `npm run lint` for ESLint.
- Run one Vitest file:

  ```bash
  npm test -- test/pages/HomePage.test.tsx
  ```

- Debug a test with the Node inspector:

  ```bash
  npx vitest --inspect-brk --no-file-parallelism test/pages/HomePage.test.tsx
  ```

### End-to-end request flow

```text
Browser
  -> http://localhost:5173 (React Router SSR via Vite)
  -> browser /api/*  -> Vite proxy -> http://localhost:5155
  -> SSR server fetch -> API_INTERNAL_URL (default http://localhost:5155)
```

Refresh cookies are scoped to `/` (the SSR loaders must receive them on page requests to restore the session) and use `SameSite=Strict` + `HttpOnly`. Production should serve the frontend and `/api` from the same site through a reverse proxy and use HTTPS. The Compose proxy in [SELF_HOSTING.md](SELF_HOSTING.md) does that.

## Testing and checks

Backend:

```bash
dotnet test Backend/PcBuilderBackend.sln
dotnet test Backend/test/PcBuilderBackend.Application.UnitTests
dotnet test Backend/test/PcBuilderBackend.Application.UnitTests \
  --filter "FullyQualifiedName~CompatibilityCheckerTests"
```

Backend coverage:

```bash
dotnet test Backend/PcBuilderBackend.sln \
  --collect:"XPlat Code Coverage" \
  --settings Backend/coverlet.runsettings
```

Results are written under `Backend/TestResults/`.

Frontend:

```bash
cd Frontend
npm test
npm run test:coverage
npm run typecheck
npm run lint
```

Coverage is written to `Frontend/coverage/`.

## Adding a migration

Core context:

```bash
cd Backend
dotnet ef migrations add <MigrationName> \
  --project src/PcBuilderBackend.Infrastructure \
  --startup-project src/PcBuilderBackend.Api \
  --context PcBuilderDbContext
```

Identity context:

```bash
dotnet ef migrations add <MigrationName> \
  --project src/PcBuilderBackend.Infrastructure \
  --startup-project src/PcBuilderBackend.Api \
  --context ApplicationIdentityDbContext
```

## Troubleshooting

| Symptom | Likely cause / fix |
| --- | --- |
| `Connection string 'DefaultConnection' was not found` | Set `ConnectionStrings:DefaultConnection` and `ConnectionStrings:IdentityConnection`. |
| `Jwt:Key must be at least 32 characters` | Set a sufficiently long `Jwt:Key`. |
| `Smtp:Host is required` or `Smtp:From must be an email address` | Configure SMTP even for local development. |
| Startup fails while contacting Infisical | Blank the four `Infisical:*` keys for local-only runs, or provide real credentials. |
| Redis connection error | Start Redis or point `ConnectionStrings:Redis` at a running instance. |
| API starts but catalog tables are missing | Apply `PcBuilderDbContext` migrations with `dotnet ef database update`. |
| Frontend shows "The API is temporarily unavailable" | Backend not running, wrong `API_INTERNAL_URL`, or the API is unreachable from the SSR process. |
| Browser `/api` calls fail but SSR works | Vite proxy is dev-only; in production route `/api` through a reverse proxy. |
| Login succeeds but refresh fails | The refresh cookie is Secure on HTTPS; keep frontend/API same-origin and avoid mixing HTTP/HTTPS. |
| Picture upload/download fails | Configure S3 settings and a reachable bucket. |
| Password-reset mail is not sent | Configure a working SMTP host and check API logs. |

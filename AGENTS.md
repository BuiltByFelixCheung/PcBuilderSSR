# AGENTS.md

Guidance for coding agents working in this repository. User instructions in chat override this file.

Cursor loads scoped rules from `.cursor/rules/` and review checks from `.cursor/BUGBOT.md`. OpenCode reads this file, then the same rules through `opencode.json`. Skills live in `.cursor/skills/`; `.opencode/skills` is a symlink to that directory so OpenCode can load them.

## Project

PcBuilderSSR is the PC parts catalog and compatibility builder. It reuses PcBuilder's PostgreSQL, Redis, and MinIO. The difference from PcBuilder is the UI: a separate React Router 7 server-rendered app, not a compiled script served by the API.

- Backend: ASP.NET Core on .NET 11, minimal APIs, MediatR, FluentValidation, AutoMapper, EF Core, PostgreSQL (Npgsql).
- Frontend: React 19, TypeScript, React Router 7 framework mode with SSR, Vite, Tailwind CSS 4, shadcn/ui, TanStack Query, react-hook-form, Zod, Vitest.
- Secrets and connection strings come from gitignored user secrets, `.env`, environment variables, and optionally Infisical. Do not commit them. `.env.example` is the committed template.

## Layout

```
Backend/PcBuilderBackend.sln
Backend/src/PcBuilderBackend.Domain          entities, enums, value objects
Backend/src/PcBuilderBackend.Application     commands, queries, validators, DTOs, ports
Backend/src/PcBuilderBackend.Infrastructure  EF Core, Identity, Redis, S3, email, Excel
Backend/src/PcBuilderBackend.Api             minimal API endpoints, auth, filters
Backend/test/                                xUnit projects per layer
Frontend/app                                 React Router routes, root, SSR entry, server API/auth
Frontend/src                                 pages and client code (`@/` maps to this folder)
Frontend/test                                Vitest tests (not colocated with source)
docker-compose.yml                           API, SSR frontend, and nginx; no Postgres, Redis, or MinIO
```

Application features are folders, not a single services file. Catalog example: `Application/Catalog/Cpus/{Commands,Queries,Dto,Validators}`. Each command or query lives in its own folder with its handler.

## Commands

Backend, from the repo root:

```bash
dotnet build Backend/PcBuilderBackend.sln
dotnet test Backend/PcBuilderBackend.sln
```

Coverage:

```bash
dotnet test Backend/PcBuilderBackend.sln \
  --collect:"XPlat Code Coverage" \
  --results-directory coverage/dotnet \
  --settings Backend/coverlet.runsettings
```

Frontend, from `Frontend/`:

```bash
npm ci
npm run dev          # http://localhost:5173; Vite proxies /api to http://localhost:5155
npm test             # vitest run
npm run test:coverage
npm run lint
npm run typecheck    # react-router typegen && tsc -b
npm run build        # react-router typegen && react-router build
npm run start        # react-router-serve ./build/server/index.js
```

API, from `Backend/src/PcBuilderBackend.Api`:

```bash
dotnet run --launch-profile http   # http://localhost:5155
```

`./dev.sh` starts the API and `npm run dev` together. Development also maps OpenAPI and Scalar. The API does not host the UI. Startup requires `ASPNETCORE_ENVIRONMENT` of `Development`, `Staging`, or `Production` and both connection strings: `DefaultConnection` (catalog) and `IdentityConnection` (Identity schema). When Infisical is configured, those environment names map to Infisical slugs `dev`, `staging`, and `prod`.

Production-like Docker is `docker compose up -d --build` after copying `.env.example` to `.env`. That file does not start PostgreSQL, Redis, or MinIO.

EF tools are declared in `Backend/dotnet-tools.json`. Restore them with `dotnet tool restore` from `Backend/`, then:

```bash
dotnet ef migrations add <Name> \
  --project src/PcBuilderBackend.Infrastructure \
  --startup-project src/PcBuilderBackend.Api \
  --context PcBuilderDbContext \
  --output-dir Persistence/Migrations
```

Identity migrations use `ApplicationIdentityDbContext` and `Persistence/Identity/Migrations`. Generate migrations; do not hand-edit `*.Designer.cs` or `*ModelSnapshot.cs`.

## Architecture rules

- Commands are records implementing `IRequest<T>` and, when they carry writable fields, the feature's `I*Fields` interface. Validators live beside the feature and include the shared `*FieldsValidator`.
- `ValidationBehavior` runs FluentValidation before handlers. Do not validate only inside the handler.
- Handlers take repositories, `IUnitOfWork`, and `IMapper` via primary constructors, call `SaveChangesAsync`, then map to a DTO.
- Reads go through `I*ReadStore`. Writes go through `I*Repository`. Register both in `Infrastructure/DependencyInjection.cs`.
- Endpoints are static `Map*Endpoints` extensions under `Api/Endpoints`. Catalog is `api/catalog`, master data is `api/master-data`. Complex filters are `QUERY` on the collection with a JSON body, not GET with a large query string.
- `RequireMutationAuthorization` applies `CatalogWrite`, `MasterDataWrite`, or `BuildWrite` to non-GET routes. GET and `QUERY` stay anonymous. Do not put `[Authorize]` on a query route.
- Roles are `Admin` and `Member` (`AuthRoles`). JSON enums are strings (`JsonStringEnumConverter`).
- Domain enums stored in Postgres must be registered in both `MapDomainEnums` and `ConfigurePostgresEnums` in `NpgsqlEnumConfiguration.cs`.
- EF configurations are `internal sealed` `IEntityTypeConfiguration<T>` classes. Call `ConfigureGuidBaseEntity()`. Dimensions in millimetres are `decimal` with precision `(6, 2)`. Foreign keys to manufacturers and other shared master data use `DeleteBehavior.Restrict`.
- AutoMapper profiles live in `Application/Common/Mappings`. License keys for AutoMapper and MediatR come from configuration.
- Browser API calls stay relative (`/api`). SSR calls `API_INTERNAL_URL` and must not append an extra `/api` if the helper already adds it. Do not serve the React app from the API.

New catalog types: use skill `add-catalog-part` (CPU is the reference).

Entity encapsulation and soft-delete: `domain.mdc`.

## Frontend conventions

- Page components go under `src/pages/catalog`, `src/pages/master-data`, `src/pages/auth`, or `src/pages/build`.
- The running router is `Frontend/app/routes.ts`. Each URL gets a route module under `Frontend/app/routes/` that exports a loader and renders the page. `src/App.tsx` is not the SSR route table.

Catalog list, API, and admin-write conventions: `frontend-catalog.mdc`.

## Testing

- Backend: xUnit, FluentAssertions, NSubstitute. Add tests in the matching `Backend/test/*UnitTests` project.
- Frontend: Vitest and Testing Library. Add tests under `Frontend/test`, mirroring the feature (for example `test/pages/CpuListPage.test.tsx`).
- Run the backend suite, the frontend suite, or both, depending on what changed. Fix failures before finishing. `npm run typecheck` is the typecheck.
- After UI wiring changes, smoke list/detail/bulk with skill `verify-ui` (Composer 2.5 Fast; computer use when a browser pass is needed).

## Cursor Cloud specific instructions

The Cloud Agent image is `.cursor/Dockerfile` (Ubuntu 24.04, .NET SDK 11.0, Node.js 24.23.0). `.cursor/environment.json` restores the solution, restores `dotnet-ef`, and runs `npm ci` in `Frontend/` on every Build. Rerun those commands when a branch changes dependencies.

Unit tests do not need PostgreSQL, Redis, or MinIO. From the repo root, run `dotnet test Backend/PcBuilderBackend.sln`. From `Frontend/`, run `npm test` and `npm run typecheck`.

Do not add those services to `docker-compose.yml`. The API exits at startup unless `ConnectionStrings__DefaultConnection` and `ConnectionStrings__IdentityConnection` are set. Put connection strings and the other secrets in the Cloud Agents secrets tab, using the names in `.env.example`. Do not commit them.

When those secrets are present, the API listens on http://localhost:5155 (`dotnet run --project Backend/src/PcBuilderBackend.Api --launch-profile http`) and the SSR app on http://localhost:5173 (`npm run dev` from `Frontend/`). Vite proxies `/api` to port 5155.

## Boundaries

- Do not change compatibility rules in `Domain/Compatibility` or `Application/Build` without tests in `CompatibilityCheckerTests`. Use skill `compat-change` (Grok 4.7 High Fast).
- Do not add PostgreSQL, Redis, or MinIO services to `docker-compose.yml`.
- A push to a branch other than `main`, `master`, or `dev` runs `.github/workflows/cursor-automation.yml`, which calls the Cursor automation webhook so that automation can open the pull request. Set repository secrets `CURSOR_AUTOMATION_URL` and `CURSOR_AUTOMATION_KEY`.

Branching and ship: `git-workflow.mdc`. Model picker: `models.mdc`. Review flags (secrets, hard deletes, public setters, designer files, Restrict FKs, second admin table, PR-create, compatibility tests): `.cursor/BUGBOT.md`.

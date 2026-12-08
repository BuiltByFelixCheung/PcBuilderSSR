# PcBuilderSSR

Full-stack PC build planner and parts catalog. The backend is an ASP.NET Core minimal API organized with DDD/CQRS; the frontend is React 19 with React Router 7 framework mode and server-side rendering.

## Stack

- **Backend:** .NET 11, ASP.NET Core minimal APIs, MediatR, FluentValidation, AutoMapper, EF Core + PostgreSQL, Redis, ASP.NET Identity + JWT + API keys, OpenAPI/Scalar.
- **Frontend:** React 19, React Router 7 SSR, Vite 8, TypeScript, TanStack Query/Table, Tailwind CSS, shadcn/radix, i18next, Vitest + Testing Library.
- **Integrations:** SMTP for password-reset mail, S3-compatible storage for product/build pictures, ClosedXML for Excel imports.

## Documentation

- [Local development and debugging](docs/LOCAL_DEVELOPMENT.md) — prerequisites, configuration, running the API and frontend, debugging, troubleshooting.
- [Database setup](docs/DATABASE_SETUP.md) — PostgreSQL, migrations, admin seeding.
- [Self-hosting](docs/SELF_HOSTING.md) — Docker Compose, production process layout, reverse proxy, environment variables.
- [User manual](docs/USER_MANUAL.md) — guests, members, and admins.
- [AGENTS.md](AGENTS.md) — conventions for coding agents. Cursor loads `.cursor/rules` and `.cursor/skills`. OpenCode loads `AGENTS.md`, the same rules through `opencode.json`, and the skills through the `.opencode/skills` symlink.

## Prerequisites

- .NET SDK 11
- Node.js 20+ and npm (tested locally with Node 24)
- PostgreSQL
- Redis
- Optional: SMTP server, S3-compatible object storage
- `dotnet-ef` via the local tool manifest (`dotnet tool restore`)

## Quick start

1. Start PostgreSQL and Redis (see [docs/LOCAL_DEVELOPMENT.md](docs/LOCAL_DEVELOPMENT.md) for Docker examples).
2. Configure user secrets for connection strings, JWT, SMTP, and (optionally) admin credentials.
3. Apply the core EF migrations, then start the API (Identity migrations run automatically).
4. From `Frontend/`, run `npm ci` and `npm run dev`.

App: http://localhost:5173 · API: http://localhost:5155

## Production-like stack

`docker-compose.yml` builds the API, the SSR frontend, and an nginx proxy. It does not start PostgreSQL, Redis, or MinIO. Copy `.env.example` to `.env`, point those settings at the services already used by PcBuilder, then:

```bash
docker compose up -d --build
```

The proxy publishes `${HTTP_PORT:-8080}`. See [docs/SELF_HOSTING.md](docs/SELF_HOSTING.md).

## Repository layout

```text
Backend/
  PcBuilderBackend.sln
  src/
    PcBuilderBackend.Domain/          entities, enums, compatibility rules
    PcBuilderBackend.Application/     commands, queries, DTOs, validators, interfaces
    PcBuilderBackend.Infrastructure/  EF Core, migrations, repositories, Redis,
                                      Identity, SMTP, S3, Excel import
    PcBuilderBackend.Api/             minimal API endpoints, auth, Program.cs,
                                      OpenAPI/Scalar, exception handling
  test/
    PcBuilderBackend.Domain.UnitTests
    PcBuilderBackend.Application.UnitTests
    PcBuilderBackend.Infrastructure.UnitTests
Frontend/
  app/                                route modules, root, SSR entry, server API/auth helpers
  src/                                pages, components, hooks, API client, auth, build state, i18n
  test/                               Vitest tests
deploy/nginx/                         reverse proxy used by Docker Compose
docker-compose.yml                    API, SSR frontend, and nginx
.env.example                          Compose and API settings template
.github/workflows/cursor-automation.yml  push webhook that opens the pull request
AGENTS.md                             coding-agent conventions
.cursor/                              Cursor rules, skills, and Bugbot checks
opencode.json                         loads those rules for OpenCode
.opencode/skills                      symlink to .cursor/skills
docs/                                 this documentation
```

## Testing

Backend:

```bash
dotnet test Backend/PcBuilderBackend.sln
```

Frontend:

```bash
cd Frontend
npm test
npm run typecheck
npm run lint
```

See [docs/LOCAL_DEVELOPMENT.md](docs/LOCAL_DEVELOPMENT.md) for coverage commands and filters.

# Self-hosting PcBuilderSSR

This guide covers running the API and the React Router SSR frontend in a production-like environment. [`docker-compose.yml`](../docker-compose.yml) builds the API and the SSR frontend as separate images and publishes them through one reverse proxy. PostgreSQL, Redis, and MinIO are not part of that file; the API joins the existing PcBuilder Docker network and uses those services. The sections below also describe how to run the two processes yourself.

## 1. Dependencies

Provide:

- PostgreSQL reachable via the two connection strings (catalog and Identity). They may point at the same database.
- Redis for caching (defaults to `localhost:6379` if unset).
- Optional: SMTP server and S3-compatible object storage.

Apply catalog migrations before the first start (see [DATABASE_SETUP.md](DATABASE_SETUP.md)). Identity migrations run automatically on API startup.

## 2. Environment variables

ASP.NET Core maps nested settings with `__` (double underscore). The frontend reads `API_INTERNAL_URL` and `PUBLIC_APP_URL`.

### API (required or commonly needed)

| Variable | Purpose |
| --- | --- |
| `ASPNETCORE_ENVIRONMENT` | `Development`, `Staging`, or `Production` |
| `ConnectionStrings__DefaultConnection` | Catalog database |
| `ConnectionStrings__IdentityConnection` | Identity database |
| `Jwt__Key` | Signing key (at least 32 characters) |
| `Smtp__Host` | SMTP host |
| `Smtp__Port` | SMTP port |
| `Smtp__From` | From address |

### API (optional)

| Variable | Purpose |
| --- | --- |
| `ConnectionStrings__Redis` | Redis connection (default `localhost:6379`) |
| `Admin__Email` / `Admin__Password` | When both are set, startup seeds an Admin user |
| `S3__BucketName`, `S3__AccessKey`, `S3__SecretKey`, `S3__ServiceUrl` | Object storage for pictures |
| `Infisical__Url`, `Infisical__ProjectId`, `Infisical__ClientId`, `Infisical__ClientSecret` | Load secrets from Infisical when all four are set |

### Frontend

| Variable | Purpose |
| --- | --- |
| `API_INTERNAL_URL` | Origin the SSR process uses to call the API (no `/api` suffix). Example: `http://127.0.0.1:5155` |
| `PUBLIC_APP_URL` | External HTTPS origin used for canonical URLs and JSON-LD |

## 3. Run the API

```bash
cd Backend
dotnet publish -c Release -o ./publish
ASPNETCORE_ENVIRONMENT=Production \
  ASPNETCORE_URLS=http://+:5155 \
  dotnet ./publish/PcBuilderBackend.Api.dll
```

(Or use your preferred process manager / container runtime around the published output.)

## 4. Run the frontend

```bash
cd Frontend
npm ci
npm run build

API_INTERNAL_URL=http://127.0.0.1:5155 \
PUBLIC_APP_URL=https://pcbuilder.example.com \
npm run start
```

`npm run start` runs `react-router-serve build/server/index.js`. It does **not** provide the Vite `/api` proxy used in development.

## 5. Reverse proxy

Serve the frontend and `/api` from the same site (same origin) so refresh cookies work with `SameSite=Strict` + `HttpOnly` and `Secure` on HTTPS. The cookies are scoped to `/`.

Typical arrangement:

- Public HTTPS origin → reverse proxy
- `/api/*` → ASP.NET Core process (port 5155 in the example above)
- Everything else → React Router serve process (default port 3000 unless overridden)

Set `PUBLIC_APP_URL` to the external HTTPS origin. Set `API_INTERNAL_URL` to an address the SSR process can reach (often `http://127.0.0.1:5155` or an internal hostname). It must not include `/api`.

## 6. Docker Compose

From the repository root, copy [`.env.example`](../.env.example) to `.env` and set the connection strings, Redis hostname, and S3 URL to the PostgreSQL, Redis, and MinIO containers already used by PcBuilder. `PCBUILDER_NETWORK` must be a Docker network those containers are attached to (`dokploy-network` on Dokploy).

```bash
cp .env.example .env
docker compose up -d --build
```

The proxy listens on port 8080 (`HTTP_PORT` to change it). Browser calls to `/api` go to the API. Every other path, including the server-rendered pages, goes to the React Router process. Inside the stack the frontend calls the API at `http://api-internal:8080` (a stack-local alias; the bare `api` name collides on a shared `dokploy-network`). The images are pinned in the Dockerfiles: ASP.NET runtime `11.0.0`, SDK `11.0`, Node `24.23.0`, and nginx `1.30.8`. Rebuild after those tags change.

Point the public HTTPS proxy at the `proxy` service, container port **8080**. Set `PUBLIC_APP_URL` to that external origin. The API uses it for password-reset links, and the frontend uses it for canonical URLs.

Catalog migrations are still applied from a machine with the .NET SDK, as in [DATABASE_SETUP.md](DATABASE_SETUP.md). Identity migrations run when the API starts.

## 7. Notes

- Apply `PcBuilderDbContext` migrations before starting the API in a new environment.
- Picture uploads require the S3 settings and a reachable bucket.
- Password-reset mail requires a working SMTP configuration.
- The repository includes a `dev.sh` helper for local development; it is not intended as a production entrypoint.

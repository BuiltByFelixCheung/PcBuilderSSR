# Database setup and admin user

PcBuilderSSR uses PostgreSQL for both the catalog and ASP.NET Identity. The two connection strings may point at the same database (the usual local setup) or at separate databases.

`docker-compose.yml` does not start PostgreSQL. A production-like stack reuses the database already used by PcBuilder. The Docker example below is for a machine that does not already have that database.

- Catalog data: `ConnectionStrings:DefaultConnection` (`PcBuilderDbContext`)
- Identity data: `ConnectionStrings:IdentityConnection` (`ApplicationIdentityDbContext`)

## 1. Create the database

Example with Docker:

```bash
docker run --rm --name pcbuilder-postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=pcbuilder \
  -p 5432:5432 -d postgres:17
```

Or with a local PostgreSQL server:

```sql
CREATE DATABASE pcbuilder;
```

## 2. Connection strings

Local development typically uses the same database and a single privileged user (for example `postgres`) for both contexts. Configure via user secrets (from `Backend/src/PcBuilderBackend.Api`) or environment variables.

```bash
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5432;Database=pcbuilder;Username=postgres;Password=postgres"
dotnet user-secrets set "ConnectionStrings:IdentityConnection" "Host=localhost;Port=5432;Database=pcbuilder;Username=postgres;Password=postgres"
```

Environment-variable form:

```env
ConnectionStrings__DefaultConnection=Host=localhost;Port=5432;Database=pcbuilder;Username=postgres;Password=postgres
ConnectionStrings__IdentityConnection=Host=localhost;Port=5432;Database=pcbuilder;Username=postgres;Password=postgres
```

Separate roles or schemas are possible but not required by the current application code.

## 3. Apply migrations

### Catalog (`PcBuilderDbContext`)

Catalog migrations are **not** applied automatically. From `Backend/`:

```bash
dotnet tool restore
dotnet ef database update \
  --project src/PcBuilderBackend.Infrastructure \
  --startup-project src/PcBuilderBackend.Api \
  --context PcBuilderDbContext
```

### Identity (`ApplicationIdentityDbContext`)

Identity migrations run automatically at startup through `IdentitySeeder`. You can also apply them explicitly:

```bash
dotnet ef database update \
  --project src/PcBuilderBackend.Infrastructure \
  --startup-project src/PcBuilderBackend.Api \
  --context ApplicationIdentityDbContext
```

## 4. Seed an Admin user

On startup the API ensures the `Admin` and `Member` roles exist. If both `Admin:Email` and `Admin:Password` are set, it creates that user (when missing) and assigns the Admin role.

```bash
dotnet user-secrets set "Admin:Email" "admin@localhost"
dotnet user-secrets set "Admin:Password" "ChangeMe!Admin1"
```

Or via environment variables:

```env
Admin__Email=admin@example.com
Admin__Password=your-strong-password
```

Notes:

- If either setting is missing, admin seeding is skipped.
- Password rules follow ASP.NET Identity (minimum length 10 in this project).
- The seeded admin receives the Admin role only. Builder and My Builds are Member features; see [USER_MANUAL.md](USER_MANUAL.md).

## 5. Checklist

1. Database created
2. Both connection strings configured
3. Catalog migrations applied (`PcBuilderDbContext`)
4. Identity migrations applied (automatic on startup, or explicit `dotnet ef`)
5. `Admin:Email` and `Admin:Password` set if you want the initial admin
6. API started and admin can sign in

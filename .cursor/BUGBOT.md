# Bugbot — PcBuilderSSR

Flag these on PRs:

- Hard deletes of catalog or master-data rows in `*Handler` (must soft-deactivate).
- Public setters on domain entities, or bypassing private setters / `internal Set*`.
- Committed secrets, `appsettings.json`, `appsettings.*.json`, `.env` (`.env.example` is allowed), `.infisical.json`, or tokens.
- Hand-edited EF `*.Designer.cs` or `*ModelSnapshot.cs`.
- Foreign keys to manufacturers or other shared master data that do not use `DeleteBehavior.Restrict`.
- A new admin catalog UI that invents a second table or dialog instead of the shared bulk-edit, bulk-delete, and Excel-import components.
- An agent opening a PR with `gh pr create` or an equivalent, instead of push so Actions opens the PR.
- Compatibility rule changes in `Domain/Compatibility` or `Application/Build` without updates in `CompatibilityCheckerTests`.
- Serving the React UI from the API, or adding PostgreSQL, Redis, or MinIO to `docker-compose.yml`.

# Database Security And Roles

The ingestion and analytics processes must not use PostgreSQL's `postgres`
superuser during normal operation. Keep PostgreSQL bound to localhost or a
private network and use separate login roles for migrations, ingestion, and
read-only analytics.

## Recommended roles

Run the following as a database owner after replacing the example passwords.
Do not save real passwords in this repository or in shell history.

```sql
CREATE ROLE nhl_pk_migrator LOGIN PASSWORD 'REPLACE_INTERACTIVELY';
CREATE ROLE nhl_pk_ingest LOGIN PASSWORD 'REPLACE_INTERACTIVELY';
CREATE ROLE nhl_pk_analytics LOGIN PASSWORD 'REPLACE_INTERACTIVELY';

GRANT CONNECT ON DATABASE nhl_pk_analytics
    TO nhl_pk_migrator, nhl_pk_ingest, nhl_pk_analytics;

GRANT USAGE, CREATE ON SCHEMA public TO nhl_pk_migrator;
GRANT USAGE ON SCHEMA public TO nhl_pk_ingest, nhl_pk_analytics;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO nhl_pk_ingest;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO nhl_pk_ingest;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO nhl_pk_analytics;

ALTER DEFAULT PRIVILEGES FOR ROLE nhl_pk_migrator IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO nhl_pk_ingest;
ALTER DEFAULT PRIVILEGES FOR ROLE nhl_pk_migrator IN SCHEMA public
    GRANT USAGE, SELECT ON SEQUENCES TO nhl_pk_ingest;
ALTER DEFAULT PRIVILEGES FOR ROLE nhl_pk_migrator IN SCHEMA public
    GRANT SELECT ON TABLES TO nhl_pk_analytics;
```

Use `nhl_pk_migrator` only to run `NhlPkIngest/schema.sql`. Normal ingestion
should use `nhl_pk_ingest` with `Ingest:SkipSchemaInitialization` set to `true`.
Python diagnostics and models should use `nhl_pk_analytics` unless a documented
pipeline step needs a narrowly scoped write grant.

The MoneyPuck importer writes `mp_*` tables and should run as
`nhl_pk_ingest`. The legacy model runner writes `player_scouting`; either run it
as `nhl_pk_ingest` locally or grant a dedicated model role only `SELECT` plus
`INSERT`, `UPDATE`, and `DELETE` on that table. The v2 model runner is
read-only and should run as `nhl_pk_analytics`.

## Environment variables

Prefer environment variables or a local ignored `appsettings.json`. For .NET,
the connection string can be supplied as:

```powershell
$env:ConnectionStrings__DefaultConnection = "Host=localhost;Database=nhl_pk_analytics;Username=nhl_pk_ingest;Password=..."
```

For Python, use `NHL_DB_HOST`, `NHL_DB_NAME`, `NHL_DB_USER`,
`NHL_DB_PASSWORD`, and `NHL_DB_PORT`.

## Exposure checks

- Verify PostgreSQL `listen_addresses` is `localhost` unless remote access is
  intentionally configured.
- Restrict `pg_hba.conf` to the required hosts and authentication method.
- Rotate any password that was committed or reused, even if the database was
  intended to be local-only.
- Back up before schema migrations and test restore procedures periodically.

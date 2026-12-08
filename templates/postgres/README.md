# PostgreSQL

Deploy PostgreSQL 18 on Ployz with SSL enabled, a persistent volume, and exported connection variables (`PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`, and `DATABASE_URL`).

## What gets deployed

- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) with generated sealed password and healthcheck.
- **postgres-data** persistent volume mounted at `/var/lib/postgresql/data`.

## Install via CLI

```bash
ployz template install postgres
ployz deploy
```

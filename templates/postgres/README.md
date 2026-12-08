# PostgreSQL

PostgreSQL 18 is the open-source relational database most web apps run on. This template runs it with SSL on and your data on a persistent volume. Apps in the same project connect with `DATABASE_URL` or the `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD` and `PGDATABASE` variables.

## What gets deployed

- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) with a generated password and healthcheck.
- **postgres-data** persistent volume mounted at `/var/lib/postgresql/data`.

## Install via CLI

```bash
ployz template install postgres
ployz deploy
```

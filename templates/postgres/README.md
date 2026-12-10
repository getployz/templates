# PostgreSQL

PostgreSQL is the open-source relational database most web apps run on. This template runs it with SSL on and your data on a persistent volume. Apps in the same project connect with `DATABASE_URL` or the `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD` and `PGDATABASE` variables.

## Versions

Pick one under **Customize** when you install. Each runs that major version's newest patch release.

| Version | Image | Upstream fixes until |
| --- | --- | --- |
| 18 (default) | `ghcr.io/railwayapp-templates/postgres-ssl:18` | 14 November 2030 |
| 17 | `ghcr.io/railwayapp-templates/postgres-ssl:17` | 8 November 2029 |
| 16 | `ghcr.io/railwayapp-templates/postgres-ssl:16` | 9 November 2028 |
| 15 | `ghcr.io/railwayapp-templates/postgres-ssl:15` | 11 November 2027 |

Dates are from [PostgreSQL's versioning policy](https://www.postgresql.org/support/versioning/). A version leaves the template when upstream stops fixing it; installs already running it keep running.

Don't move an existing database to another major version by reinstalling over it. A newer PostgreSQL can't open the old data directory without `pg_upgrade`, and an older one can't open a newer one's at all. Dump the data, install the new version alongside, and restore it there.

## What gets deployed

- **postgres** with a generated password and a `pg_isready` health check.
- **postgres-data** persistent volume mounted at `/var/lib/postgresql/data`.

## Install via CLI

```bash
ployz template install postgres
ployz deploy
```

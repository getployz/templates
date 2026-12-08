# Grafana

Deploy Grafana OSS dashboards and observability backed by PostgreSQL, with persistent storage and a generated sealed admin password.

## What gets deployed

- **grafana** (`grafana/grafana-oss:11.6.0`) exposed on port `3000` with `/api/health` healthcheck.
- **grafana-postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) with persistent volume.

## Optional inputs

- `ADMIN_USER` — Admin username (defaults to `admin`).

## Install via CLI

```bash
ployz template install grafana
ployz deploy
```

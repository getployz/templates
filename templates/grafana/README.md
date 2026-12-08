# Grafana

Grafana turns your metrics, logs and traces into dashboards, and alerts you on your metrics and logs. This template runs Grafana OSS with PostgreSQL and generates a strong admin password for you.

## What gets deployed

- **grafana** (`grafana/grafana-oss:11.6.0`) exposed on port `3000` with `/api/health` healthcheck.
- **grafana-postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) wired over private networking.
- **grafana-data** and **grafana-postgres-data** persistent volumes.

## Optional inputs

- `ADMIN_USER` — Admin username (defaults to `admin`).

## Install via CLI

```bash
ployz template install grafana
ployz deploy
```

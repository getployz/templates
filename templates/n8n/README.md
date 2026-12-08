# n8n

Deploy n8n workflow automation backed by PostgreSQL with persistent storage, generated encryption key, and automatic webhook URL wiring via `${{ PLOYZ_PUBLIC_DOMAIN }}`.

## What gets deployed

- **n8n** (`docker.io/n8nio/n8n:1.123.32`) exposed on port `5678` with `/healthz` healthcheck.
- **n8n-postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) wired over private networking.
- **n8n-data** and **n8n-postgres-data** persistent volumes.

## Optional inputs

- `TIMEZONE` — IANA timezone for scheduled workflows (e.g. `America/New_York`).

## Install via CLI

```bash
ployz template install n8n
ployz deploy
```

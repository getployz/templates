# n8n

n8n connects your apps, APIs and AI models into automated workflows. This template runs it on your own server with PostgreSQL, and webhooks use your app's public URL out of the box.

## What gets deployed

- **n8n** (`docker.io/n8nio/n8n:2`) exposed on port `5678` with `/healthz` healthcheck.
- **n8n-postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) wired over private networking.
- **n8n-data** and **n8n-postgres-data** persistent volumes.

## Optional inputs

- `TIMEZONE` — IANA timezone for scheduled workflows (e.g. `America/New_York`).

## First sign-in

Open your n8n address from the service in the Ployz dashboard and create the owner account; the first person to sign up becomes the owner.

## Install via CLI

```bash
ployz template install n8n
ployz deploy
```

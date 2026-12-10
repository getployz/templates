# n8n

n8n connects your apps, APIs and AI models into automated workflows. This template runs it on your own server with PostgreSQL, and webhooks use your app's public URL out of the box.

## What gets deployed

- **n8n** (`docker.io/n8nio/n8n:2`) exposed on port `5678` with `/healthz` healthcheck.
- **n8n-postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) wired over private networking.
- **n8n-data** and **n8n-postgres-data** persistent volumes.

## Variants

Pick one under **Customize** when you add the template. Single is the default.

- **Single**: one n8n service runs the editor, webhooks and every execution.
- **Queue with workers**: n8n in [queue mode](https://docs.n8n.io/hosting/scaling/queue-mode/). The n8n service serves the editor and receives webhooks, and puts each execution on a Redis queue. The **n8n-worker** service (`n8n worker`, two replicas, no public address, no volume, n8n's `/healthz/readiness` health check) runs them, and **n8n-redis** (`redis:8`) holds the queue on the **n8n-redis-data** volume. Main and workers share one generated `N8N_ENCRYPTION_KEY`, so workers can decrypt the credentials you save in the editor, and manual runs from the editor go to the workers too. Raise the replica count on **n8n-worker** to add workers.

Queue mode keeps every service, variable and volume Single has, and only adds to them.

## Optional inputs

- `TIMEZONE` — IANA timezone for scheduled workflows (e.g. `America/New_York`).

## First sign-in

Open your n8n address from the service in the Ployz dashboard and create the owner account; the first person to sign up becomes the owner.

## Install via CLI

```bash
ployz template install n8n                    # Single
ployz template install n8n --variant queue    # Queue with workers
ployz deploy
```

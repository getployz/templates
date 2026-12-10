# n8n with workers

n8n in queue mode. The main n8n service serves the editor and receives webhooks, and puts every execution on a Redis queue. Worker services take executions off the queue and run them, so heavy workflows don't slow the editor and you scale by adding workers.

## What gets deployed

- **n8n** (`docker.io/n8nio/n8n:2`) exposed on port `5678` with the `/healthz` healthcheck. n8n's own owner login protects the editor.
- **n8n-worker** (`docker.io/n8nio/n8n:2`, `n8n worker`), 2 replicas with no public address and no volume, with n8n's `/healthz/readiness` healthcheck, which passes once the worker reaches PostgreSQL and Redis.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for workflows, credentials and run history.
- **redis** (`redis:8`) for the execution queue.
- **n8n-data**, **postgres-data** and **redis-data** persistent volumes.

Main and workers share one generated `N8N_ENCRYPTION_KEY`, so workers can decrypt the credentials you save in the editor. Manual runs from the editor go to the workers too.

## Optional inputs

- `TIMEZONE`: IANA timezone for scheduled workflows (e.g. `America/New_York`).

## First sign-in

Open your n8n address from the **n8n** service in the Ployz dashboard and create the n8n owner account; the first person to sign up becomes the owner. Set it up right after you deploy, since the address is public.

Webhooks, forms and MCP triggers (`/webhook/`, `/webhook-test/`, `/webhook-waiting/`, `/form/`, `/form-test/`, `/form-waiting/`, `/mcp/`, `/mcp-test/`) are public, so the services that call them work.

## More workers

Raise the replica count on the **n8n-worker** service and deploy. See n8n's [queue mode docs](https://docs.n8n.io/hosting/scaling/queue-mode/).

## Install via CLI

```bash
ployz template install n8n-workers
ployz deploy
```

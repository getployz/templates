# Prefect

Prefect turns Python functions into flows you can schedule, retry and watch. This template runs the open-source Prefect server with its UI, a process worker, PostgreSQL and Redis.

## What gets deployed

- **prefect** (`prefecthq/prefect:3.9-python3.13`, `prefect server start`): the public address on port `4200`, with the UI, the REST API and the background services (the scheduler, automations, late-run detection). Its health check is `/api/health`.
- **worker** (same image, `prefect worker start --type process`): polls the `default` work pool, which it creates on its first start, over the private network, and runs each flow run as a process in its own container. Raise its replicas to run more flows at once.
- **postgres** (`postgres()`): flows, deployments, runs, logs and events, on the **prefect-postgres-data** volume.
- **redis** (`redis()`): Prefect's event stream and the lock that keeps background services from scheduling a run twice, so you can raise the prefect service's replicas too.

The prefect and worker services keep nothing on disk, so both can run on any Server.

## Inputs

- `PASSWORD` (secret): at least 12 characters, with no colon. Prefect's open-source server has one shared login, the auth string `admin:<password>`.

## First sign-in

Open the address shown on the **prefect** service in the Ployz dashboard. Prefect asks for the auth string: type `admin:` followed by the password you chose. Your browser keeps it until you sign out.

To change the password, open the **prefect** service's **Variables** in the dashboard, delete `PREFECT_PASSWORD`, add it again with the new password and **Sealed** ticked, and deploy. The worker picks up the new auth string in the same deploy.

## Connecting your Prefect client

On your computer, with `prefect` installed:

```bash
prefect config set PREFECT_API_URL=https://<your prefect address>/api
prefect config set PREFECT_API_AUTH_STRING='admin:<password>'
```

Then deploy flows to the `default` work pool. The worker pulls each flow's code from where the deployment says, usually a Git repository, so the worker needs no volume.

## Email

Prefect's open-source server sends no email. Notifications go through automations you set up with a webhook or Slack block.

## Links

- [Prefect docs](https://docs.prefect.io)
- [Self-hosting Prefect](https://docs.prefect.io/v3/how-to-guides/self-hosted/server-cli)
- [Source](https://github.com/PrefectHQ/prefect)

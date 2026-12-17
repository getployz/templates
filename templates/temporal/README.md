# Temporal

Temporal is a durable execution engine: workflows written as ordinary code that survive crashes, deploys and restarts, with retries, timers and schedules built in. This template runs the Temporal server on PostgreSQL with the Temporal Web UI.

## What gets deployed

- **temporal** (`temporalio/server:1.32`): frontend, history, matching and the internal worker in one service. Its gRPC frontend listens on port `7233` on the private network only, and it exports `TEMPORAL_ADDRESS` for your workers. On its first start it registers the `default` namespace with seven days of retention.
- **temporal-admin** (`temporalio/admin-tools:1.32`): creates the `temporal` and `temporal_visibility` databases and creates or upgrades their schema before the server starts, then idles.
- **temporal-ui** (`temporalio/ui`): the Web UI on port `8080`, public behind the Ployz login. The Web UI has no accounts of its own.
- **temporal-postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) with its **temporal-postgres-data** volume.

## First run

Open the address on the temporal-ui service in the dashboard, choose **Continue with Ployz**, and the Web UI opens on the `default` namespace.

## Connect a worker

Add your worker to the same project, from a repository or an image, and set its Temporal address to the server's private address:

```
TEMPORAL_ADDRESS=${{ temporal.TEMPORAL_ADDRESS }}
```

Use namespace `default`, with no TLS or API key. Workflows your worker runs show up in the Web UI's **Workflows** list. Temporal's gRPC port has no TCP ingress on Ployz, so workers and the apps that start workflows run in the project, not on your laptop.

## Upgrades

Each deploy picks up the latest 1.32 patch release. To move to a newer line, set the temporal and temporal-admin images to the same new version and deploy; the admin service upgrades the schema first. Move one minor version at a time.

## Links

- [Temporal](https://temporal.io)
- [Self-hosted guide](https://docs.temporal.io/self-hosted-guide)
- [Source](https://github.com/temporalio/temporal)

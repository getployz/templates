# Kestra

Kestra is a workflow orchestrator: you write flows in YAML, in its browser editor or in Git, and Kestra runs them on a schedule, from a webhook or when an event arrives, with retries, logs and a live graph of every execution. This template runs the open-source edition on PostgreSQL, with task files in S3 storage and a worker you can scale.

## What gets deployed

- **kestra** (`kestra/kestra:v2.1`, `server standalone --worker-thread=0`): the public address on port `8080`, with the UI, the API, webhooks, the executor, the scheduler and the indexer. Its embedded Worker Controller listens for workers on the private address, port `50051`, and asks them for a password the template generates.
- **worker** (same image, `server worker`): runs every task. It connects to the kestra service over gRPC and reads and writes task files in S3. Raise its replicas to run more tasks at once.
- **postgres** (`postgres()`): flows, executions, logs, the key-value store and Kestra's queue, on the **kestra-postgres-data** volume.
- **s3** (`seaweedfs()`): Kestra's internal storage, the `kestra` bucket, holding task inputs and outputs, uploaded files and namespace files, on the **kestra-s3-data** volume.

Neither Kestra service keeps anything on disk, so both can run on any Server. Kestra's health check on each is its `/health` endpoint on the private management port `8081`.

## First sign-in

Open the address shown on the **kestra** service in the Ployz dashboard. Kestra opens on its **Setup** page, where you create the admin account with an email and a password (at least 8 characters, with an upper-case letter, a lower-case letter and a digit). The first person to open the page creates it, so do it right after the deploy. Change the password later under the **Kestra** menu at the bottom of the sidebar.

## Script tasks

The worker has no Docker, so script tasks (Python, Shell, Node.js and the rest) need `taskRunner: { type: io.kestra.plugin.core.runner.Process }` and run inside the worker's container, which has Python 3.12 with `pip` and `uv`. Kestra's open-source edition has no installation-wide default for it, so set it on each script task.

## Email

Kestra sends no email of its own and has no password-reset email. Flows send mail only through a mail task you configure with your SMTP server.

## Links

- [Kestra docs](https://kestra.io/docs)
- [Configuration reference](https://kestra.io/docs/configuration)
- [Source](https://github.com/kestra-io/kestra)

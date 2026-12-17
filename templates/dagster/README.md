# Dagster

Dagster orchestrates data pipelines built from assets: the tables, files and models your code produces. This template runs open-source Dagster 1.13 the way upstream's Docker deployment splits it, on PostgreSQL, with step logs and asset values in S3.

## What gets deployed

- **dagster** (`dagster/dagster-k8s:1.13.34`): the webserver, which serves the UI and GraphQL API on port `3000`, behind the Ployz login. Its pre-deploy step runs `dagster instance migrate`.
- **dagster-daemon**: runs schedules, sensors and the run queue (up to five runs at once).
- **dagster-code**: the `project` code location. It loads `definitions.py` from the project folder over gRPC and runs each run in a subprocess. It starts with a small example project and installs a `requirements.txt` from the folder when it starts.
- **dagster-files** (FileBrowser Quantum): a file manager for the project folder, behind the Ployz login.
- **dagster-project** volume: the project folder, shared by the code location and the file manager.
- **dagster-postgres** with its volume: runs, events, schedules and the asset catalog.
- **dagster-s3** (SeaweedFS) with its volume: the `dagster` bucket, with step logs under `compute-logs/` and the example's asset values under `assets/`.
- **dagster-settings** config: Dagster's `dagster.yaml` and `workspace.yaml`.

## Sign-in

Open-source Dagster has no accounts, so the webserver and the file manager both sit behind the Ployz login. Anyone in your Ployz organization can open them. Services on your Servers can still reach them on their private addresses without a login.

## First run

Open the address on the dagster service and choose **Continue with Ployz**. Under **Lineage**, choose **Materialize all** to run the example's `numbers` and `summary` assets, and open the run to read its logs.

## Change the project

Open the address on the dagster-files service, edit `definitions.py` or upload Python files next to it, then choose **Reload definitions** on the **Lineage** page in Dagster. For extra packages, add a `requirements.txt` and restart the dagster-code service.

## Email

Dagster sends no email and has no password resets. Use a run failure sensor that posts to Slack, Microsoft Teams or a webhook for alerts.

## Links

- [Dagster](https://dagster.io)
- [Deploying Dagster with Docker](https://docs.dagster.io/deployment/oss/deployment-options/docker)
- [Source](https://github.com/dagster-io/dagster)

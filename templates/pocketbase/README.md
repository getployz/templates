# PocketBase

[PocketBase](https://pocketbase.io) is an open-source backend in one file: an embedded SQLite database with realtime subscriptions, user auth (email and password, OAuth2, one-time codes), file storage, a REST API and an admin dashboard. This template runs it on your own server with its data on a volume.

## What gets deployed

- **pocketbase** (`ghcr.io/muchobien/pocketbase:0.40`) on port `8090`, public, with PocketBase's own `/api/health` health check. Its database, uploaded files and backups are on the **pocketbase-data** volume, mounted at `/pb_data`.

PocketBase has no official container image. [muchobien/pocketbase-docker](https://github.com/muchobien/pocketbase-docker) is the most used one: it downloads the official release binary, checks it against the release's checksums, and publishes a tag for every PocketBase minor release. The `0.40` tag follows PocketBase 0.40's patch releases.

The REST API is under `https://<your address>/api/` and the dashboard under `https://<your address>/_/`.

## Inputs

- **Superuser email** and **Superuser password** (at least 8 characters). On the first start the template creates PocketBase's first superuser with them and leaves a marker file on the volume, so later starts skip it: changing the inputs afterwards does nothing; change the email and password in the dashboard instead. If PocketBase refuses the email or password, the service stops before PocketBase serves anything, and its logs say why; fix the input variable on the pocketbase service and deploy again.

## First run

A fresh PocketBase normally prints a one-time install link in its logs for creating the first superuser. Ployz Cloud can read service logs, so the template creates the superuser from your inputs before PocketBase starts serving, and doesn't start PocketBase at all if that fails, so no install link is ever printed.

Open your PocketBase address with `/_/` at the end, sign in with the superuser email and password, and create your first collection under **New collection**. Apps then read and write its records through the REST API or the [JavaScript and Dart SDKs](https://pocketbase.io/docs/client-side-sdks/).

PocketBase keeps its own accounts: superusers for the dashboard, and the users your app signs up through its auth collections. So there's no Ployz login in front of it.

## Settings and secrets

Settings you change in the dashboard (application URL, SMTP, S3, backups, OAuth2 providers) are saved in the database on the volume, so they survive redeploys. The template starts PocketBase with `--encryptionEnv`, so those settings, including SMTP and S3 passwords, are encrypted with a generated `PB_ENCRYPTION_KEY`. Keep that variable: without it PocketBase can't read its settings.

## Email

No email is set up, so verification emails, password resets and one-time codes aren't sent. PocketBase doesn't write them to its logs either. Set up email under **Settings** → **Mail settings** with your SMTP server.

## Links

- [PocketBase documentation](https://pocketbase.io/docs/)
- [Going to production](https://pocketbase.io/docs/going-to-production/)
- [PocketBase on GitHub](https://github.com/pocketbase/pocketbase)

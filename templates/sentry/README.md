# Sentry

Self-hosted [Sentry](https://sentry.io) 26.11.0: the same release, images and commands as Sentry's own [self-hosted release](https://github.com/getsentry/self-hosted), split into Ployz services, without upstream's PgBouncer and SMTP relay. Your apps send errors to it with the official Sentry SDKs, and Sentry groups them into issues with stack traces, breadcrumbs, releases and alerts.

## Variants

Pick one under **Customize** when you install. Both are Sentry's own self-hosted profiles and share every service they have in common.

- **Errors only** (the default): issues, stack traces, releases, sourcemaps, alerts and attachments. About 25 services; give it a server with at least 4 CPUs and 16 GB of memory.
- **Full**: adds performance tracing, session replay, profiling, cron and uptime monitors, user feedback and the consumers behind them. About 50 services; give it 32 GB.

## What gets deployed

- **sentry** (`nginx`), public on port 80: sends SDK traffic to Relay and everything else to the web app, as upstream's nginx does.
- **web**, **taskworker**, **taskscheduler**, **cleanup** and the Sentry consumers (`ghcr.io/getsentry/sentry`). Web's pre-deploy step runs `sentry upgrade` and creates your account. `cleanup` deletes events older than `SENTRY_EVENT_RETENTION_DAYS` (90) once a day.
- **relay** (`ghcr.io/getsentry/relay`), the ingestion gateway, with an Ed25519 keypair and ID generated at install.
- **snuba-api** and the Snuba consumers (`ghcr.io/getsentry/snuba`). Snuba-api's pre-deploy step runs Snuba's ClickHouse migrations.
- **symbolicator**, and **taskbroker** with its task store on a small volume. In Full also **vroom**, **uptime-checker** and **launchpad-taskworker**.
- **postgres**, **redis**, **clickhouse** and **kafka**, each on its own volume, and **memcached**, which keeps nothing.
- **s3** (`chrislusf/seaweedfs`), an S3-compatible store with `nodestore`, `files` and `profiles` buckets. Event payloads, attachments, debug files and profiles live there, so none of the Sentry services keeps a volume. Web's pre-deploy step expires event payloads and profiles after `SENTRY_EVENT_RETENTION_DAYS`.

## Install

In the Ployz dashboard, choose **Create**, pick Sentry from the templates, enter your email and a password, then **Stage template** and **Deploy**. The first deploy runs Sentry's and Snuba's migrations, which take several minutes.

## First sign-in

Open your Sentry address from the sentry service in the dashboard and sign in with the email and password you chose. Sentry opens its **Welcome to Sentry** setup screen with your address as the Root URL; choose **Continue**, then create a project and copy its DSN into your app's Sentry SDK.

Sentry keeps its own accounts, so there's no Ployz login in front of it. Sign-up is off; invite teammates under **Settings** → **Members** once email is set up.

## Email

The template doesn't set up email. Sentry drops every email instead of sending or logging it, so password resets and invitations don't work until you add SMTP: on the web and taskworker services set `SENTRY_MAIL_BACKEND` to `smtp`, `SENTRY_MAIL_HOST` to your domain, `SENTRY_SMTP_HOST`, `SENTRY_SMTP_PORT`, `SENTRY_SMTP_USER`, a Sealed `SENTRY_SMTP_PASSWORD` and `SENTRY_SMTP_USE_TLS`, then deploy.

## Not included

- The GeoIP database, so events don't show a location.
- Hosting the JavaScript SDK loader yourself; the loader script comes from Sentry's CDN.
- Symbolicator's cache cleanup: its cache lives in the container and clears on each restart.

## Links

- [Self-hosted Sentry documentation](https://develop.sentry.dev/self-hosted/)
- [getsentry/self-hosted](https://github.com/getsentry/self-hosted)
- [Sentry SDKs](https://docs.sentry.io/platforms/)

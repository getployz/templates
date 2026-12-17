# SigNoz

SigNoz is an open-source observability platform built on OpenTelemetry: APM, distributed tracing, logs, metrics, dashboards and alerts in one UI, as a self-hosted alternative to Datadog and New Relic. This template runs the MIT-licensed community edition the way SigNoz's own Docker install does, with SigNoz's OpenTelemetry Collector as the ingester and ClickHouse for the telemetry.

## What gets deployed

- **signoz** (`signoz/signoz-community`) on port `8080`, public, with the `/api/v1/health` check. It serves the UI and the query API, runs alerts, and manages the ingester's pipelines over OpAMP. Users, dashboards, alerts and settings are in SQLite on a 2 GB volume, since the community edition has no PostgreSQL store.
- **ingester** (`signoz/signoz-otel-collector`), private, receiving OTLP on `4318` (HTTP) and `4317` (gRPC) and writing to ClickHouse. Its pre-deploy step creates and upgrades SigNoz's ClickHouse schema, and its check is the collector's health endpoint on `13133`. It keeps no volume.
- **clickhouse** (`clickhouse/clickhouse-server:26.8`) on a 20 GB volume, with ClickHouse Keeper running inside it for SigNoz's cluster DDL, and SigNoz's `histogramQuantile` function, which it downloads from SigNoz's GitHub release and checks against a pinned SHA-256 on first start.

The ClickHouse password is generated at install.

## Install

In the Ployz dashboard, choose **Create**, pick SigNoz from the templates, and fill in:

- **Admin email**: the account you sign in with.
- **Admin password**: at least 12 characters, with an uppercase letter, a lowercase letter, a digit and one of SigNoz's symbols, and no other characters such as spaces (`~ ! @ # $ % ^ & * ( ) _ + ` - = { } | [ ] \ : " < > ? , . /`).

Then choose **Stage template** and **Deploy**. The first deploy creates SigNoz's tables in ClickHouse before the ingester starts, which takes a few minutes. SigNoz creates your workspace and your admin account from the inputs, so there's no open sign-up page.

## First sign-in

Open your SigNoz address from the signoz service in the Ployz dashboard and sign in. SigNoz keeps its own accounts and API keys, so there's no Ployz login in front of it.

## Send your first traces

On any service in the same environment as SigNoz, add these variables and deploy it:

```
OTEL_EXPORTER_OTLP_ENDPOINT=http://${{ signoz-ingester.PLOYZ_PRIVATE_DOMAIN }}:4318
OTEL_SERVICE_NAME=my-app
```

Use the ingester's name as it appears on your canvas. A `${{ }}` reference only reaches services in its own environment, so for an app in another project or environment, copy the ingester's `PLOYZ_PRIVATE_DOMAIN` from its **Variables** tab and use `http://<that address>:4318` as a plain value. Any OpenTelemetry SDK or auto-instrumentation agent reads them. Use the app once and it shows under **Services** within a minute, with its latency, error rate and traces. SigNoz's **Get Started** guides cover each language; use the ingester address instead of the SigNoz Cloud endpoint, and leave the ingestion key out.

The ingester has no auth of its own, so it's private. To collect from outside your Servers, put an authenticated OpenTelemetry Collector in front of it.

## Admin password

SigNoz manages the install admin from configuration, and its UI can't change that account's password. To change it, or if you forget it, delete `SIGNOZ_USER_ROOT_PASSWORD` on the signoz service's **Variables**, add it again as a Sealed variable with the new password, and deploy. The new password has to meet the same rules as at install, or SigNoz won't start. Other members reset their passwords from a link an admin makes under **Settings** → **Members**.

## Teammates and email

Invite people under **Settings** → **Members** → **Invite member**. The template doesn't set up email, so SigNoz sends nothing and writes no links to its logs: open the invited member and choose **Copy Invite Link** to send it yourself. To send invites and alert emails, set `SIGNOZ_EMAILING_ENABLED=true`, `SIGNOZ_EMAILING_SMTP_ADDRESS`, `SIGNOZ_EMAILING_SMTP_FROM`, `SIGNOZ_EMAILING_SMTP_AUTH_USERNAME` and `SIGNOZ_EMAILING_SMTP_AUTH_PASSWORD` (Sealed) on the signoz service, then deploy.

## Retention

SigNoz keeps traces and logs for 15 days and metrics for a month. Change it under **Settings** → **Workspace**, and grow the ClickHouse volume first if you keep data longer.

## License

The SigNoz community edition is open source under the [MIT license](https://github.com/SigNoz/signoz/blob/main/LICENSE). Single sign-on and custom roles are in SigNoz's enterprise edition, which this template doesn't run.

## Links

- [SigNoz docs](https://signoz.io/docs/)
- [SigNoz on GitHub](https://github.com/SigNoz/signoz)
- [Instrumentation guides](https://signoz.io/docs/instrumentation/)

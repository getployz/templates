# ClickStack (HyperDX)

ClickStack is ClickHouse's open-source observability stack, built around the HyperDX UI: search logs, traces, metrics and browser session replays from any OpenTelemetry app, follow a request from its trace to its logs, build dashboards and set alerts. This template runs it the way ClickStack's own Docker Compose does.

## What gets deployed

- **clickstack** (`clickhouse/clickstack:2`) on port `8080`, public, with the `/api/health` check. It serves the HyperDX UI and API, runs alerts, and configures the collector over OpAMP on its private port `4320`. It keeps nothing on disk.
- **collector** (`clickhouse/clickstack-otel-collector:2`), ClickStack's OpenTelemetry Collector. Its OTLP/HTTP receiver on port `4318` is public, and OTLP/gRPC on `4317` is reachable on the private network. Every OTLP request needs the team's ingestion API key. On each start it creates or upgrades ClickStack's tables in ClickHouse. Its check is the collector's health endpoint on `13133`.
- **clickhouse** (`clickhouse()`), the telemetry, on a 20 GB volume. Its password is generated at install, and it's private.
- **mongodb** (`mongodb()`), users, saved searches, dashboards, alerts and team settings.

The session secret and the key that encrypts stored Slack and OAuth tokens are generated at install. Anonymous usage stats are off.

## First sign-in

Open the address shown on the **clickstack** service in the Ployz dashboard. ClickStack opens on a sign-up form: the first person to fill it in creates the account that owns the team, so do it right after the deploy. The password needs 12 to 72 characters with an uppercase letter, a lowercase letter, a number and one of `! @ # $ % ^ & * ( ) , . ? " : { } | < > ; - + =`. ClickStack then connects the team to this template's ClickHouse with Logs, Traces, Metrics and Sessions sources, and closes the sign-up page. ClickStack keeps its own accounts, so there's no Ployz login in front of it.

## Send data

Copy the **Ingestion API key** from **Team settings** → **API keys**. On a service in the same environment, add these variables (the header as a Sealed variable) and deploy it:

```
OTEL_EXPORTER_OTLP_ENDPOINT=http://${{ clickstack-collector.PLOYZ_PRIVATE_DOMAIN }}:4318
OTEL_EXPORTER_OTLP_HEADERS=authorization=<your ingestion key>
OTEL_SERVICE_NAME=my-app
```

Use the collector's name as it appears on your canvas. Apps outside the environment, and the HyperDX browser SDK, send to the address shown on the **collector** service (`https://…`, OTLP over HTTP) with the same key. The collector refuses anything without it, and has no OTLP receiver at all until the first account exists.

## Teammates and email

ClickStack sends no email and writes no invite links to its logs. Invite people under **Team settings** → **Members** → **Invite Team Member**, then choose **Copy URL** on the pending invite and send the link yourself. ClickStack has no password reset or change; to reset a teammate, delete them and invite them again.

## Retention

The collector keeps 30 days of data. To change it, set `HYPERDX_OTEL_EXPORTER_TABLES_TTL` on the collector service (such as `168h`) and `HYPERDX_OTEL_EXPORTER_RECONCILE_TABLE_TTL=true`, which makes the collector apply it to the tables it already made, then deploy. Grow the ClickHouse volume before you keep more.

## License

ClickStack and HyperDX are open source under the [MIT license](https://github.com/ClickHouse/ClickStack/blob/main/LICENSE).

## Links

- [ClickStack docs](https://clickhouse.com/docs/use-cases/observability/clickstack)
- [ClickStack on GitHub](https://github.com/ClickHouse/ClickStack)
- [Sending OpenTelemetry data](https://clickhouse.com/docs/use-cases/observability/clickstack/ingesting-data/opentelemetry)

# Loki

Grafana Loki stores your apps' logs, indexed by a few labels and compressed in object storage, and Grafana searches them with LogQL. This template runs Loki with its data in S3, and Grafana beside it behind your Ployz login with Loki already added as its data source.

## What gets deployed

- **loki** (`grafana/loki:3.7`), single-binary Loki on port `3100`, private only, with the `/ready` health check. It keeps logs for 31 days.
- **loki-grafana** (`grafana/grafana:13.0`) on port `3000`, with the `/api/health` health check and the Ployz login on its public address.
- **loki-s3**, a SeaweedFS S3 store for Loki's chunks and index.
- **loki-postgres**, PostgreSQL for Grafana's users, dashboards and alerts.
- **loki-data** (Loki's write-ahead log and compactor scratch), **loki-s3-data** and **loki-postgres-data** volumes.
- **loki-settings** (`loki.yaml`) and **loki-grafana-datasources** configs.

## Install

In the Ployz dashboard, choose **Create**, pick Loki from the templates, then **Stage template** and **Deploy**.

## First sign-in

Open the address on the loki-grafana service and choose **Continue with Ployz**. Grafana reads who you are from the Ployz login, so it opens already signed in as you, with the Admin role. Grafana's own password sign-in is off.

Loki has no UI and no authentication, so it has no public address. Any service on your Servers can reach it on its private address, and Grafana trusts the `X-WEBAUTH-USER` header on its private address, so run only services you trust next to them.

## Sending logs

Loki has no agent that reads your containers' output: that would need the Docker socket, which Ployz doesn't give a service. Apps send their own logs over OpenTelemetry (OTLP over HTTP) instead. On your app's service, set:

- `OTEL_EXPORTER_OTLP_LOGS_ENDPOINT` to `http://${{ loki.PLOYZ_PRIVATE_DOMAIN }}:3100/otlp/v1/logs`, using your Loki service's name in place of `loki`;
- `OTEL_EXPORTER_OTLP_LOGS_PROTOCOL` to `http/protobuf`;
- `OTEL_SERVICE_NAME` to your app's name, which becomes the `service_name` label you search by.

The app needs an OpenTelemetry SDK or agent. Grafana Alloy, Fluent Bit and Vector can also push to `http://<loki private address>:3100/loki/api/v1/push` instead. Then open **Drilldown** → **Logs** in Grafana.

## Upstream

- [Loki documentation](https://grafana.com/docs/loki/latest/)
- [Sending OpenTelemetry logs to Loki](https://grafana.com/docs/loki/latest/send-data/otel/)
- [grafana/loki on GitHub](https://github.com/grafana/loki)

# Jaeger

Jaeger is a distributed tracing system: each request through your apps becomes a trace you can search, open on a timeline and compare. This template runs Jaeger v2 with its traces in ClickHouse and the Jaeger UI behind your Ployz login.

## What gets deployed

- **jaeger** (`jaegertracing/jaeger:2.23.0`), Jaeger's collector, query service and UI. The UI is on port `16686` with the Ployz login on its public address; OTLP is on ports `4318` (HTTP) and `4317` (gRPC) of its private address. The health check is `/status` on port `13133`.
- **jaeger-clickhouse**, ClickHouse for the traces, with Jaeger's tables made on the first start. Spans expire after 7 days.
- **jaeger-clickhouse-data** volume (20 GB to start).
- **jaeger-settings** (`config.yaml`, Jaeger's configuration) and **jaeger-clickhouse-config** configs.

## Install

In the Ployz dashboard, choose **Create**, pick Jaeger from the templates, then **Stage template** and **Deploy**. To keep traces longer than 7 days, edit `ttl` in the jaeger-settings config before the first **Deploy**: Jaeger sets the retention when it creates its tables.

## First sign-in

Open the address on the jaeger service and choose **Continue with Ployz**. Jaeger has no accounts of its own, so the Ployz login is what keeps the UI yours.

Jaeger's OTLP receiver and API have no authentication, so any service on your Servers can send traces to its private address and read them back. Run only services you trust next to it.

## Sending traces

On your app's service, set:

- `OTEL_EXPORTER_OTLP_ENDPOINT` to `http://${{ jaeger.PLOYZ_PRIVATE_DOMAIN }}:4318`, using your Jaeger service's name in place of `jaeger`;
- `OTEL_SERVICE_NAME` to your app's name, which is the service you pick in Jaeger.

The app needs an OpenTelemetry SDK or auto-instrumentation agent. Jaeger v2 takes only OTLP, not the old Jaeger client protocols. Then pick the service in Jaeger's **Search**, or open **Monitor** for its request rate, errors and latency.

## Upstream

- [Jaeger documentation](https://www.jaegertracing.io/docs/latest/)
- [ClickHouse storage for Jaeger](https://www.jaegertracing.io/docs/latest/storage/clickhouse/)
- [jaegertracing/jaeger on GitHub](https://github.com/jaegertracing/jaeger)

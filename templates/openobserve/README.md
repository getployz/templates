# OpenObserve

OpenObserve is an open-source observability platform for logs, metrics and traces in one Rust binary. It keeps your data as compressed Parquet files in object storage and searches it with SQL and PromQL, with its own dashboards and alerts. It's a self-hosted alternative to Elasticsearch, Datadog and Splunk. This template runs it in single-node mode with an S3 store and PostgreSQL.

## What gets deployed

- **openobserve** (`openobserve/openobserve`) on port `5080`, public, with the `/healthz` check. It serves the UI, the search API and every ingestion API (OTLP over HTTP, Elasticsearch bulk, JSON, Prometheus remote write). Incoming data waits on a 5 GB volume for up to ten minutes before it's written to S3, and the volume also caches recent files.
- **s3** (`chrislusf/seaweedfs`), a private S3-compatible store with an `openobserve` bucket for the Parquet files, on a 20 GB volume.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for users, organizations, streams, dashboards, alerts and settings.

The S3 keys and the PostgreSQL password are generated at install.

## Install

In the Ployz dashboard, choose **Create**, pick OpenObserve from the templates, and fill in:

- **Admin email**: the account you sign in with. OpenObserve accepts lowercase addresses only.
- **Admin password**: 8 to 128 characters, with an uppercase letter, a lowercase letter, a digit and a symbol.

Then choose **Stage template** and **Deploy**. OpenObserve creates the `default` organization and your admin account from the inputs on its first start. There's no sign-up page.

## First sign-in

Open your OpenObserve address from the openobserve service in the Ployz dashboard and sign in. OpenObserve keeps its own accounts and ingestion tokens, so there's no Ployz login in front of it.

## Send your first data

Open **Data sources**. It shows ready-to-paste settings for OpenTelemetry, Fluent Bit, Vector, curl and more, with your address and an ingestion token filled in. For example, with curl:

```bash
curl -u 'you@example.com:<ingestion token>' \
  https://openobserve.example.com/api/default/default/_json \
  -d '[{"level":"info","message":"hello from Ployz"}]'
```

Then open **Logs**, pick the `default` stream and choose **Run query**.

For OpenTelemetry, set `OTEL_EXPORTER_OTLP_ENDPOINT=https://<your address>/api/default` and `OTEL_EXPORTER_OTLP_HEADERS=Authorization=Basic <token>`. Apps on your Servers can also send OTLP over gRPC to port 5081 on the openobserve service's private address.

## Users and passwords

Add people under **IAM** → **Users**. OpenObserve has no password-reset email, so make a second admin early: an admin can set a new password for anyone. Changing the password input or `ZO_ROOT_USER_PASSWORD` after install doesn't change the existing account.

The template doesn't set up email. OpenObserve uses email only for scheduled report and alert destinations; set `ZO_SMTP_ENABLED=true` and the other `ZO_SMTP_*` variables on the openobserve service to send them.

## Retention

OpenObserve keeps data for ten years by default. Set retention per stream under **Streams**, or for everything with `ZO_COMPACT_DATA_RETENTION_DAYS` on the openobserve service. Grow the S3 store's volume as your data grows.

## License

OpenObserve is open source under the [GNU AGPL v3](https://github.com/openobserve/openobserve/blob/main/LICENSE). Single sign-on and role-based access are in OpenObserve Enterprise, a separate build this template doesn't run.

## Links

- [OpenObserve docs](https://openobserve.ai/docs/)
- [OpenObserve on GitHub](https://github.com/openobserve/openobserve)
- [Ingestion guides](https://openobserve.ai/docs/ingestion/)

# Prometheus

Prometheus scrapes metrics from your services, stores them as time series and lets you query, graph and alert on them with PromQL. This template runs Prometheus 3 behind your Ployz login.

## What gets deployed

- **prometheus** (`prom/prometheus:v3`) on port `9090`, with the `/-/ready` health check and the Ployz login on its public address.
- **prometheus-data**, a 10 GB volume for the time series. Prometheus keeps 30 days or 8 GB, whichever comes first.
- **prometheus-settings**, a config holding `prometheus.yml`, which scrapes Prometheus itself to start with.

## Install

In the Ployz dashboard, choose **Create**, pick Prometheus from the templates, then **Stage template** and **Deploy**.

## First sign-in

Open your Prometheus address from the service in the Ployz dashboard and choose **Continue with Ployz**. Prometheus has no accounts of its own, so the Ployz login is what keeps its UI yours: members of your Ployz organization can open it, and nobody else.

On its private address, Prometheus answers any service on your Servers without a login. That's how Grafana reads it and how your apps push metrics to it, so run only services you trust next to it.

## Getting metrics in

- **Scrape:** edit `prometheus.yml` in the prometheus-settings config, add a job under `scrape_configs` with a service's private address and metrics port, and deploy. **Status** → **Target health** in Prometheus shows each target.
- **OpenTelemetry:** apps on your Servers can send OTLP metrics over HTTP to `http://<private address>:9090/api/v1/otlp/v1/metrics`.
- **Remote write:** another Prometheus, Grafana Alloy or Vector can write to `http://<private address>:9090/api/v1/write`.

Pushes from outside your Servers don't get past the Ployz login.

## Upstream

- [Prometheus documentation](https://prometheus.io/docs/)
- [Configuration reference](https://prometheus.io/docs/prometheus/latest/configuration/configuration/)
- [prometheus/prometheus on GitHub](https://github.com/prometheus/prometheus)

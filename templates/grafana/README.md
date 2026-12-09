# Grafana

Grafana turns your metrics, logs and traces into dashboards, and alerts you on your metrics and logs. This template runs Grafana OSS with PostgreSQL.

## What gets deployed

- **grafana** (`grafana/grafana:13.0`) exposed on port `3000` with `/api/health` healthcheck.
- **grafana-postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) wired over private networking.
- **grafana-data** and **grafana-postgres-data** persistent volumes.

## Install

In the Ployz dashboard, choose **Create**, pick Grafana from the templates, then **Stage template** and **Deploy**.

## First sign-in

Open your Grafana address from the service in the Ployz dashboard and choose **Continue with Ployz**. Grafana is behind your Ployz login and reads who you are from it, so it opens already signed in as you, with the Admin role. Every member of your Ployz organization gets their own Grafana user the first time they open it. Grafana's own password sign-in is off.

## Install via CLI

```bash
ployz template install grafana
ployz deploy
```

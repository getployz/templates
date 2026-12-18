# InfluxDB

InfluxDB 3 Core is InfluxData's open-source time-series database. It stores timestamped points as Parquet files, answers SQL and InfluxQL, and takes writes in line protocol over its v3 API and the v1 and v2 APIs older clients such as Telegraf and Home Assistant use. This template runs it with InfluxDB 3 Explorer, InfluxData's web UI for writing, querying, charting and managing tokens.

## What gets deployed

- **influxdb** (`influxdb:3-core`) on an https address, with a local file object store on its volume. On its first start it takes an admin token the template generated at install; every API request needs a token, and only `/health` answers without one. Telemetry upload to InfluxData is off.
- **influxdb-explorer** (`influxdata/influxdb3-ui`) in admin mode, already connected to influxdb over the private network with that admin token, behind your Ployz login.
- **influxdb-data**, a 10 GB volume mounted at `/var/lib/influxdb3` for the write-ahead log, Parquet files, catalog and plugins.
- **influxdb-explorer-data**, a 1 GB volume for Explorer's saved queries, dashboards and settings.

Apps in the same project connect over the private network with `INFLUXDB_URL` and `INFLUXDB_TOKEN`, such as `${{ influxdb.INFLUXDB_URL }}`. Clients elsewhere use the influxdb service's https address on port 443 with a token you make in Explorer under **Security** → **Manage Tokens**.

## Access

The admin token is sealed, so the dashboard never shows it. Explorer holds it, so the Ployz login is what guards Explorer: there are no Explorer accounts for InfluxDB 3 Core. Make a separate token in Explorer for each device or app outside the project, and delete it there to revoke it. InfluxDB 3 Core has only admin tokens.

On its first visit, Explorer asks you to accept InfluxData's terms and whether to share usage analytics with InfluxData.

## Limits of InfluxDB 3 Core

By default one query reads at most 432 Parquet files, about 72 hours of one table. Set `INFLUXDB3_QUERY_FILE_LIMIT` on the influxdb service to raise it, at the cost of memory. Core has no compactor, no high availability and no fine-grained tokens; those are in the paid InfluxDB 3 Enterprise.

## License

InfluxDB 3 Core is MIT or Apache-2.0. InfluxDB 3 Explorer is free to use under InfluxData's own license, which isn't open source.

## Links

- [InfluxDB 3 Core documentation](https://docs.influxdata.com/influxdb3/core/)
- [InfluxDB 3 Explorer documentation](https://docs.influxdata.com/influxdb3/explorer/)
- [Official Docker image](https://hub.docker.com/_/influxdb)

# ClickHouse

ClickHouse is an open-source column-oriented SQL database for analytics. This template runs it with your data on a volume, the username and password you choose at install, and its HTTP interface on an https address.

## Versions

Pick one under **Customize** when you install. Each runs that line's newest patch release.

| Version | Image | Upstream fixes until |
| --- | --- | --- |
| 26.8 (default) | `clickhouse/clickhouse-server:26.8` | 27 August 2027 |
| 26.3 | `clickhouse/clickhouse-server:26.3` | 26 March 2027 |

Both are ClickHouse's long-term support lines ([support policy](https://clickhouse.com/docs/faq/operations/production)). ClickHouse upgrades data written by an older version in place, but an older version can't always read data a newer one wrote, so don't move an install from 26.8 to 26.3.

## What gets deployed

- **clickhouse** with the HTTP interface (port `8123`) on a public address and the `/ping` health check. The native protocol (port `9000`) stays on the private network.
- **clickhouse-data** persistent volume (20 GB) at `/var/lib/clickhouse`.

## Sign in

ClickHouse keeps its own credentials instead of the Ployz login, since apps and BI tools send a username and password with every request. Your user comes from the **Username** and **Password** you choose at install, stored as `CLICKHOUSE_USER` and `CLICKHOUSE_PASSWORD` on the clickhouse service. It can create more users and grants with SQL. ClickHouse sets this user again on every start, so to change the password, change `CLICKHOUSE_PASSWORD` in the dashboard and deploy.

Open your address with `/play` on the end for ClickHouse's SQL console, and enter your username and password in its top-right fields.

## Connect your app

Apps in the same project read `${{ clickhouse.CLICKHOUSE_HOST }}`, `${{ clickhouse.CLICKHOUSE_HTTP_PORT }}` (`8123`), `${{ clickhouse.CLICKHOUSE_PORT }}` (`9000`, native), `${{ clickhouse.CLICKHOUSE_USER }}` and `${{ clickhouse.CLICKHOUSE_PASSWORD }}`.

From outside your servers, use the HTTP interface on your https address, port `443` with TLS: clickhouse-connect with `secure=True`, the JDBC driver with `ssl=true`, Grafana's ClickHouse data source with the HTTP protocol, or `curl --user name:password https://<your address>/ --data-binary 'SELECT 1'`.

## Install via CLI

```bash
ployz template install clickhouse
ployz deploy
```

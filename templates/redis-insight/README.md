# Redis Insight

Redis Insight is the official GUI for Redis. You browse and edit keys, run commands in a Workbench with autocomplete, analyze memory by key pattern, read the slow log, profile live commands and watch pub/sub channels from your browser. This template runs Redis Insight from its official Docker image, behind your Ployz login.

## What gets deployed

- **redis-insight** (`redis/redisinsight:3.12`), public on port `5540`, checked at `/api/health`.
- **redis-insight-data** volume (1 GB) at `/data`: Redis Insight's settings, Workbench history and the databases you add from its own form, with passwords encrypted by a generated `RI_ENCRYPTION_KEY`.
- **settings** config, mounted at `/etc/redis-insight-ployz`: `databases.js`, which turns your `DATABASE_URL_<NAME>` variables into Redis Insight's database list on every start.

There's no Redis in this template: Redis Insight connects to the Redis, Valkey and Dragonfly services you already run, such as the redis template or the Redis of an app template.

## Signing in

Redis Insight sits behind the Ployz login: choose **Continue with Ployz** and sign in as you do to Ployz. Redis Insight has no accounts of its own, and it signs in to each database with the password in its URL, so every member of your Ployz organization can open it.

The Ployz login guards Redis Insight's public address. Redis Insight's private address is reachable from every service on your Servers, and through it they can open each listed database without its password, so run only services you trust there.

On its first visit, Redis Insight asks you to accept its license terms (the SSPL) and whether to share anonymous usage data with Redis. Usage data is off unless you turn it on.

## Connecting to your databases

A database's generated password is sealed: the dashboard never shows it, so you can't type it into Redis Insight's form. Instead, each variable on the redis-insight service named `DATABASE_URL_<NAME>` holding a Redis URL becomes a database `<name>` (in lower case) in Redis Insight, signed in with that URL's user and password.

| Database | Variable on the redis-insight service |
| --- | --- |
| Redis service `redis` | `DATABASE_URL_REDIS` = `${{ redis.REDIS_URL }}` |
| Valkey service `valkey` | `DATABASE_URL_VALKEY` = `${{ valkey.VALKEY_URL }}` |
| Dragonfly service `dragonfly` | `DATABASE_URL_DRAGONFLY` = `${{ dragonfly.DRAGONFLY_URL }}` |
| A Redis outside the environment | `DATABASE_URL_CACHE` = `rediss://default:password@host:6380` |

URLs starting with `redis://` and `rediss://` (TLS, with a certificate from a public CA) work; others are skipped and named in the service's logs. A number after the port, such as `/2`, picks the logical database. Names use capital letters, digits and underscores. Removing a variable removes its database from Redis Insight on the next deploy.

You can still add a database whose password you know from **Connect existing database** in Redis Insight. It's kept on the volume.

## First run

1. Add Redis Insight to the environment that runs your Redis, from **Create** → **Template** on its canvas, and deploy.
2. On the redis-insight service's **Variables**, choose **New Variable**: key `DATABASE_URL_REDIS`, value `${{ redis.REDIS_URL }}` (with your Redis service's name in place of `redis`). Deploy, and confirm that Redis Insight may read the database's password.
3. Open the redis-insight service's address in the Ployz dashboard and choose **Continue with Ployz**.
4. Accept Redis Insight's license terms. Your database is in the list; open it to browse keys, or open **Workbench** to run commands.

## Data

The volume holds Redis Insight's own state only. Your keys stay in your Redis, and the databases from `DATABASE_URL_` variables are read again on every start. Logs go to the service's logs in the dashboard, not to the volume.

## Mail

Redis Insight sends no mail.

## Links

- [Redis Insight](https://redis.io/insight/)
- [Redis Insight documentation](https://redis.io/docs/latest/develop/tools/insight/)
- [Redis Insight configuration](https://redis.io/docs/latest/operate/redisinsight/configuration/)
- [Redis Insight on GitHub](https://github.com/redis/RedisInsight)

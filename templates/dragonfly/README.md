# Dragonfly

Dragonfly is an in-memory key-value store that speaks the Redis protocol, so Redis clients connect unchanged. It spreads its data across every CPU core of its server instead of running commands on one thread. This template requires a password and saves a snapshot of the data every minute and on shutdown, so your data survives restarts and redeploys.

## What gets deployed

- **dragonfly** (`ghcr.io/dragonflydb/dragonfly:v2.2.1`) with a generated password and a `redis-cli ping` health check. It has no public address.
- **dragonfly-data**, a 10 GB volume mounted at `/data`, holding the snapshot.

## Install

In the Ployz dashboard, choose **Create**, pick Dragonfly from the databases, then **Stage template** and **Deploy**.

## Connect your app

In the app that uses it, add a variable under the name your app reads, usually `REDIS_URL`, with the value `${{ dragonfly.DRAGONFLY_URL }}`. It's a `redis://` URL with the password and Dragonfly's private address, which every Redis client accepts. `DRAGONFLYHOST`, `DRAGONFLYPORT`, `DRAGONFLYUSER` and `DRAGONFLY_PASSWORD` are there too for apps that take the parts separately.

Templates in this repository use the `dragonfly()` helper instead of `redis()` to run on Dragonfly. Its exports have the same names as `redis()`'s (`REDIS_URL`, `REDISHOST`, `REDISPORT`, `REDISUSER`, `REDISPASSWORD`), so switching is one line.

## Settings

Dragonfly reads its flags from `DFLY_` variables on the dragonfly service. Add one in the dashboard and deploy:

- `DFLY_maxmemory`, such as `2gb`, caps its memory. By default it takes 80% of the server's free memory when it starts.
- `DFLY_cache_mode` set to `true` evicts old keys when memory is full, instead of refusing writes.

## Version

Dragonfly publishes only full release tags, so the template runs one release, v2.2.1, and moves to newer ones in template updates.

## License

Dragonfly 2.1 and later are under the [Dragonfly Source-Available License](https://github.com/dragonflydb/dragonfly/blob/main/LICENSE.md). It's free in production up to 100 vCPUs across all your instances, and doesn't allow offering Dragonfly to others as a standalone database or caching service. It isn't an open-source license.

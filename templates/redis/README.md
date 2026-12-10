# Redis

Redis is an in-memory data store for caching, queues and sessions. This template requires a password and saves to disk, so your data survives restarts. Apps in the same project connect with `REDIS_URL` or the `REDISHOST`, `REDISPORT`, `REDISUSER` and `REDISPASSWORD` variables.

## Versions

Pick one under **Customize** when you install. Each runs that line's newest patch release.

| Version | Image | Upstream fixes until |
| --- | --- | --- |
| 8.2 (default) | `redis:8.2` | 1 September 2030 |
| 7.2 | `redis:7.2` | 1 December 2029 |

Dates are from [Redis's lifecycle](https://redis.io/docs/latest/operate/rs/installing-upgrading/product-lifecycle/). 8.2 is Redis 8's long-term support line. The template doesn't offer the newer 8.x releases, which Redis fixes only until the next one ships.

A newer Redis loads an older save file, but an older Redis can't load one a newer Redis wrote, so don't move an install from 8.2 to 7.2.

Earlier versions of this template ran `redis:8`, which follows Redis's newest release (8.12 today). Don't move such an install to 8.2 or 7.2 in place; start a new install and let your app refill it, or copy keys across.

## What gets deployed

- **redis** with a generated password and a `redis-cli ping` health check.
- **redis-data** persistent volume mounted at `/data`.

## Install via CLI

```bash
ployz template install redis
ployz deploy
```

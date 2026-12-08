# Redis

Redis 8.2 is an in-memory data store for caching, queues and sessions. This template requires a password and saves to disk, so your data survives restarts. Apps in the same project connect with `REDIS_URL` or the `REDISHOST`, `REDISPORT`, `REDISUSER` and `REDISPASSWORD` variables.

## What gets deployed

- **redis** (`redis:8.2`) with a generated password and healthcheck.
- **redis-data** persistent volume mounted at `/data`.

## Install via CLI

```bash
ployz template install redis
ployz deploy
```

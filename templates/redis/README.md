# Redis

Deploy Redis 8.2 on Ployz with password authentication, persistent RDB storage, and exported connection variables (`REDISHOST`, `REDISPORT`, `REDISPASSWORD`, and `REDIS_URL`).

## What gets deployed

- **redis** (`redis:8.2-alpine`) with generated sealed password and healthcheck.
- **redis-data** persistent volume mounted at `/data`.

## Install via CLI

```bash
ployz template install redis
ployz deploy
```

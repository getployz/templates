# Valkey

Valkey 9 is the open-source fork of Redis, kept under the BSD 3-Clause license by the Linux Foundation. It speaks the Redis protocol and keeps the Redis 7.2 commands, so Redis clients connect unchanged. This template requires a password and saves data with an append-only file plus snapshots, so your data survives restarts and redeploys.

## What gets deployed

- **valkey** (`valkey/valkey:9`) with a generated password and a `valkey-cli ping` health check. It has no public address.
- **valkey-data** persistent volume mounted at `/data`, holding the append-only file and the snapshot.

## Install

In the Ployz dashboard, choose **Create**, pick Valkey from the templates, then **Stage template** and **Deploy**.

## Connect your app

In the app that uses it, add a variable under the name your app reads, usually `REDIS_URL`, with the value `${{ valkey.VALKEY_URL }}`. It's a `redis://` URL with the password and Valkey's private address, which every Redis client accepts. `VALKEYHOST`, `VALKEYPORT`, `VALKEYUSER` and `VALKEY_PASSWORD` are there too for apps that take the parts separately.

Templates in this repository use the `valkey()` helper instead of `redis()` to run on Valkey. Its exports have the same names as `redis()`'s (`REDIS_URL`, `REDISHOST`, `REDISPORT`, `REDISUSER`, `REDISPASSWORD`), so switching is one line.

## Redis or Valkey?

Both work for caching, queues and sessions on the Redis 7.2 commands. Pick Valkey for a permissive open-source license; pick the Redis template when your app needs a command or module Redis 8 added, such as vector sets, JSON or search.

## Install via CLI

```bash
ployz template install valkey
ployz deploy
```

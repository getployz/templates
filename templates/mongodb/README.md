# MongoDB

Deploy MongoDB 8.0 on Ployz with authentication enabled, persistent storage, and exported connection variables (`MONGOHOST`, `MONGOPORT`, `MONGOUSER`, `MONGOPASSWORD`, and `MONGO_URL`).

## What gets deployed

- **mongodb** (`mongo:8.0`) with generated sealed root password and healthcheck.
- **mongodb-data** persistent volume mounted at `/data/db`.

## Install via CLI

```bash
ployz template install mongodb
ployz deploy
```

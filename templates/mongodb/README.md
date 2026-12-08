# MongoDB

MongoDB 8.0 is a document database for apps that store flexible, JSON-like data. This template turns on authentication and keeps your data on a persistent volume. Apps in the same project connect with `MONGO_URL` or the `MONGOHOST`, `MONGOPORT`, `MONGOUSER` and `MONGOPASSWORD` variables.

## What gets deployed

- **mongodb** (`mongo:8.0`) with a generated root password and healthcheck.
- **mongodb-data** persistent volume mounted at `/data/db`.

## Install via CLI

```bash
ployz template install mongodb
ployz deploy
```

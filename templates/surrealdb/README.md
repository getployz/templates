# SurrealDB

SurrealDB is a multi-model database: documents, graph relations, vectors, time series and full-text indexes in one place, queried with SurrealQL. This template runs one SurrealDB node with a root password you choose at install, and serves its HTTP and WebSocket APIs on an https address.

## What gets deployed

- **surrealdb** (`surrealdb/surrealdb:v4.1`), a single node on the SurrealKV storage engine, with a health check on its `/health` endpoint.
  - Port 8000 on the private network, for apps in the same project.
  - The same API on the service's public https address, for SurrealDB Studio, your laptop and code outside your servers.
  - Every client signs in; the root user is `root` with your password. SurrealDB starts with a `main` namespace and a `main` database.
- **surrealdb-data**, a 10 GB volume holding the database.

## Install

In the Ployz dashboard, choose **Create**, pick SurrealDB from the databases, enter a root password of at least 16 characters, then **Stage template** and **Deploy**. SurrealDB creates the root user from it on its first start only; change it later with `ALTER USER root PASSWORD '…'`.

## First query

Open [SurrealDB Studio](https://surrealdb.com/studio), as the desktop app (no account needed) or at studio.surrealdb.com (with a free SurrealDB account), and create a connection with protocol **WSS**, the address on the surrealdb service, **Root** sign-in, username `root` and your password. Then, in the **Query** view:

```surql
CREATE person:ada SET name = 'Ada', langs = ['en', 'fr'];
SELECT * FROM person;
```

The older Surrealist app doesn't connect to SurrealDB 4; use Studio.

## Connect your app

In the app that uses it, add variables under the names your app reads, for example `SURREAL_URL` with `${{ surrealdb.SURREAL_URL }}` (`ws://<private address>:8000/rpc`), `SURREAL_USER` with `${{ surrealdb.SURREAL_USER }}` and `SURREAL_PASSWORD` with `${{ surrealdb.SURREAL_PASS }}`, plus a namespace and database. For anything beyond a trial, give each app its own user with `DEFINE USER … ON DATABASE` instead of root.

From outside your servers, connect to `wss://<your address>/rpc` or `https://<your address>`. SDKs need to support SurrealDB 4, such as the JavaScript SDK 2.1 or newer.

## Links

- [SurrealDB documentation](https://surrealdb.com/docs)
- [SurrealQL](https://surrealdb.com/docs/reference/query-language)
- [SurrealDB Studio](https://surrealdb.com/docs/reference/studio)
- [Security](https://surrealdb.com/docs/learn/security)

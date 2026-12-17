# Apache Superset

Apache Superset is an open-source business intelligence platform: connect a database, build charts with a no-code builder or SQL, and arrange them into interactive dashboards. This template runs Superset with PostgreSQL, Redis and a Celery worker.

## What gets deployed

- **superset** (`apache/superset:6.1.0-dev`): the web app on port `8088`, with Superset's own sign-in. Its pre-deploy step migrates the database, creates the admin account from your install inputs, and loads the example dashboards on the first deploy. The `-dev` build is upstream's release with database drivers (PostgreSQL, MySQL, BigQuery, Trino, DuckDB); the plain build ships none.
- **superset-worker**: a Celery worker for SQL Lab queries on databases you switch to asynchronous execution.
- **superset-config**: Superset's `superset_config.py`, which reads its secret key, database and Redis addresses from the service variables, and the pre-deploy script.
- **superset-postgres** with its volume: Superset's own data in the `superset` database and the example datasets in `examples`.
- **superset-redis** with its volume: the cache, SQL Lab results and the Celery queue.

## First run

The first deploy takes about five minutes while Superset sets up its database and loads the examples. Then open the address on the superset service and sign in with the admin username and password you chose at install. Open an example dashboard, or connect your own database under **Settings** → **Database Connections**.

Superset keeps its own accounts instead of the Ployz login. To skip the examples, set `SUPERSET_LOAD_EXAMPLES` to `no` on the superset service before the first deploy.

## Email

Superset has no password-reset email, and this template leaves email alerts and reports off. Admins reset passwords under **Settings** → **List Users**.

## Links

- [Apache Superset](https://superset.apache.org)
- [Docker builds](https://superset.apache.org/docs/installation/docker-builds)
- [Source](https://github.com/apache/superset)

# pgAdmin

pgAdmin is the most popular web admin tool for PostgreSQL. You browse schemas and tables, edit rows, run SQL in its query tool, see query plans, and back up or restore databases from your browser. This template runs pgAdmin 4 from its official Docker image, behind your Ployz login.

## What gets deployed

- **pgadmin** (`dpage/pgadmin4:9`), public on port `5050`, with pgAdmin's own `/misc/ping` check. Its saved servers, preferences and query history live in a SQLite file on the `pgadmin-data` volume (1 GB), along with files you upload or back up through its storage manager.

There's no database in this template: pgAdmin connects to the PostgreSQL services you already run, such as the postgres template or the postgres service of an app template.

## Signing in

pgAdmin sits behind the Ployz login, and its own login form is off. Choose **Continue with Ployz**, and pgAdmin signs you in as your Ployz email through its `webserver` auth source, creating your pgAdmin user the first time. Each member of your Ployz organization gets their own pgAdmin user with their own saved servers.

pgAdmin trusts the `X-Pgadmin-User` header only from your Servers' private network, where Ployz's login ends. Ployz removes that header from visitors' requests, but any service on your Servers can reach pgAdmin's private address and send it, so run only services you trust there. A cluster enrolled on a private network other than the default `10.210.0.0/16` needs its range added to `PGADMIN_CONFIG_WEBSERVER_TRUSTED_PROXIES` on the pgadmin service.

pgAdmin needs one user when it first starts. The template creates `setup@pgadmin.org` with a generated password, which nobody can sign in as while only the `webserver` auth source is on. That makes it pgAdmin's only Administrator, so Ployz members are regular pgAdmin users: each adds their own servers, and pgAdmin's user management and shared servers aren't available.

## First run

1. Add pgAdmin to the environment that runs your PostgreSQL service, from **Create** → **Template** on its canvas, and deploy. pgAdmin reaches a database by its private address only within one environment.
2. Open the pgadmin service's address in the Ployz dashboard and choose **Continue with Ployz**.
3. pgAdmin asks you to set a master password. It encrypts anything you save in pgAdmin; pick one and keep it.
4. On the pgadmin service's **Variables**, choose **New Variable**: key `PGSERVICE_POSTGRES`, value `${{ postgres.DATABASE_URL }}` (with your database service's name in place of `postgres`). Deploy.
5. In pgAdmin, choose **Add New Server**. Name it, and on **Connection** enter `postgres` in **Service**, leaving the host, username and password empty. Choose **Save**.
6. Open the server in the tree, select a database and choose **Tools** → **Query Tool** to run SQL.

## Connecting to your databases

A database's generated password is sealed: the dashboard never shows it, so you can't type it into pgAdmin's form. Instead, each variable on the pgadmin service named `PGSERVICE_<NAME>` with a PostgreSQL URL as its value, such as `${{ postgres.DATABASE_URL }}`, becomes a libpq connection service called `<name>` in lower case when pgAdmin starts. The template allows pgAdmin to use exactly those services, so a server set to **Service** `postgres` connects with that database's host, port, user, password and database. The service file lives in `/tmp` inside the container, not on the volume, and is written again at each start.

Every pgAdmin user can connect through every service you add, so add only databases everyone in your organization may open. A database outside the environment connects the usual way, with its host, port, user and password typed in.

## Mail

pgAdmin's built-in mail relay is off. With the Ployz login there are no pgAdmin passwords to reset, so pgAdmin sends no mail.

## Links

- [pgAdmin documentation](https://www.pgadmin.org/docs/pgadmin4/latest/)
- [pgAdmin's container deployment](https://www.pgadmin.org/docs/pgadmin4/latest/container_deployment.html)
- [pgAdmin on GitHub](https://github.com/pgadmin-org/pgadmin4)

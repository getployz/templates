# CloudBeaver

CloudBeaver is the web edition of DBeaver: a database navigator, an SQL editor with autocompletion and saved scripts, a spreadsheet-style data editor and data export, in your browser. This template runs CloudBeaver Community from its official Docker image, behind your Ployz login.

## What gets deployed

- **cloudbeaver** (`dbeaver/cloudbeaver:26.3`), public on port `8978`, with CloudBeaver's own `/status` check.
- **cloudbeaver-data** volume (2 GB) at `/opt/cloudbeaver/workspace`: CloudBeaver's embedded H2 database with its users and settings, saved connections and each user's SQL scripts.
- **settings** config, mounted at `/etc/cloudbeaver-ployz`: `runtime.conf`, CloudBeaver's server settings, and `start.sh`, which writes connections from your variables before starting CloudBeaver.

There's no database to manage in this template: CloudBeaver connects to the PostgreSQL, MySQL and MariaDB services you already run, such as the postgres or mysql template or the database of an app template.

## Signing in

CloudBeaver sits behind the Ployz login, and its own login form and anonymous access are off. Choose **Continue with Ployz**, and CloudBeaver signs you in as your Ployz email through its reverse proxy provider, creating your CloudBeaver user the first time. Every member of your Ployz organization gets their own CloudBeaver user in the Admin team, so each can open every shared connection and use **Administration**.

CloudBeaver trusts the `X-Cloudbeaver-User` header. Ployz removes it from visitors' requests, but any service on your Servers can reach CloudBeaver's private address and send it, so run only services you trust there.

`runtime.conf` is copied into the workspace on CloudBeaver's first start only. After that, CloudBeaver's **Administration** → **Server configuration** owns those settings, and they survive redeploys on the volume.

## Connecting to your databases

A database's generated password is sealed: the dashboard never shows it, so you can't type it into a form. Instead, each variable on the cloudbeaver service named `DATABASE_URL_<NAME>` holding a database URL becomes a shared connection `<name>` (in lower case) under **Shared** in CloudBeaver's navigator.

| Database | Variable on the cloudbeaver service |
| --- | --- |
| PostgreSQL service `postgres` | `DATABASE_URL_POSTGRES` = `${{ postgres.DATABASE_URL }}` |
| MySQL service `mysql` | `DATABASE_URL_MYSQL` = `${{ mysql.MYSQL_URL }}` |
| MariaDB service `mariadb` | `DATABASE_URL_MARIADB` = `${{ mariadb.MARIADB_URL }}` |
| A database outside the environment | `DATABASE_URL_REPORTS` = `postgresql://user:password@host:5432/reports` |

URLs starting with `postgres://`, `postgresql://`, `mysql://` and `mariadb://` work; others are skipped with a line in the service's logs. Names use capital letters, digits and underscores.

`start.sh` rebuilds these connections at every start, in `data-sources-ployz.json`, with only the host, port and database written down. CloudBeaver reads each user and password from the environment when it connects, so they're never saved on the volume. Change a connection by changing its variable: edits made in CloudBeaver to these connections don't survive a restart, and removing a variable removes its connection.

Connections you add in CloudBeaver with **New Connection** live in its workspace as usual, with any password you save kept there on the volume.

## First run

1. Add CloudBeaver to the environment that runs your database, from **Create** → **Template** on its canvas, and deploy.
2. On the cloudbeaver service's **Variables**, choose **New Variable**: key `DATABASE_URL_POSTGRES`, value `${{ postgres.DATABASE_URL }}` (with your database service's name in place of `postgres`). Deploy.
3. Open the cloudbeaver service's address in the Ployz dashboard and choose **Continue with Ployz**.
4. Select your database under **Shared**, choose the **SQL** button in the top bar (**Open SQL Editor**), and run `select version();` with **Ctrl+Enter**.

## Mail

CloudBeaver Community sends no mail.

## Links

- [CloudBeaver documentation](https://dbeaver.com/docs/cloudbeaver/)
- [Reverse proxy header authentication](https://dbeaver.com/docs/cloudbeaver/Reverse-proxy-header-authentication/)
- [CloudBeaver on GitHub](https://github.com/dbeaver/cloudbeaver)
- [The dbeaver/cloudbeaver Docker image](https://hub.docker.com/r/dbeaver/cloudbeaver)

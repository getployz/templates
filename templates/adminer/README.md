# Adminer

Adminer is a database manager in one PHP file: a lighter alternative to phpMyAdmin that also works with PostgreSQL. You browse and edit rows, change table structure, run SQL, and import or export databases from your browser. This template runs Adminer from its official Docker image, behind your Ployz login.

## What gets deployed

- **adminer** (`adminer:6`), public on port `8080`, checked on its own page at `/`. It has no volume.
- **plugin** config, mounted at `/etc/adminer-ployz`: a small Adminer plugin, `ployz.php`, copied into Adminer's `plugins-enabled` folder at each start.

There's no database in this template: Adminer connects to the PostgreSQL, MySQL and MariaDB services you already run, such as the postgres or mysql template or the database of an app template.

## Signing in

Adminer sits behind the Ployz login: choose **Continue with Ployz** and sign in as you do to Ployz. Adminer has no accounts of its own, so every member of your Ployz organization can open it.

Adminer's usual login form asks for any host, user and password, which would let anyone who opens it reach other services on your private network. The template's plugin replaces that form with a list of the databases you've handed it, and refuses any other server.

The Ployz login guards Adminer's public address. Adminer's private address is reachable from every service on your Servers, and through it they can open each listed database without its password, so run only services you trust there.

## Connecting to your databases

A database's generated password is sealed: the dashboard never shows it, so you can't type it into a form. Instead, each variable on the adminer service named `DATABASE_URL_<NAME>` holding a database URL becomes an entry `<name>` (in lower case) in Adminer's **Database server** list, and Adminer signs in with that URL's user and password.

| Database | Variable on the adminer service |
| --- | --- |
| PostgreSQL service `postgres` | `DATABASE_URL_POSTGRES` = `${{ postgres.DATABASE_URL }}` |
| MySQL service `mysql` | `DATABASE_URL_MYSQL` = `${{ mysql.MYSQL_URL }}` |
| MariaDB service `mariadb` | `DATABASE_URL_MARIADB` = `${{ mariadb.MARIADB_URL }}` |
| A database outside the environment | `DATABASE_URL_REPORTS` = `postgresql://user:password@host:5432/reports` |

URLs starting with `postgres://`, `postgresql://`, `mysql://` and `mariadb://` work; others are skipped. Names use letters, digits and underscores. Leave **Database** empty on the login page to open the URL's database, or type another one on the same server.

Every member of your organization can open every database you add, with that database's user, so add only databases everyone may open.

## First run

1. Add Adminer to the environment that runs your database, from **Create** → **Template** on its canvas, and deploy.
2. On the adminer service's **Variables**, choose **New Variable**: key `DATABASE_URL_POSTGRES`, value `${{ postgres.DATABASE_URL }}` (with your database service's name in place of `postgres`). Deploy.
3. Open the adminer service's address in the Ployz dashboard and choose **Continue with Ployz**.
4. Pick your database under **Database server** and choose **Login**.
5. Open a table to browse its rows, or choose **SQL command** to run SQL.

## Data

Adminer keeps nothing of its own. Its sessions live in the container, so a redeploy signs you out of Adminer; signing back in takes one click. Exports download to your browser.

## Mail

Adminer sends no mail.

## Links

- [Adminer](https://www.adminer.org)
- [Adminer plugins](https://www.adminer.org/en/plugins/)
- [Adminer on GitHub](https://github.com/vrana/adminer)
- [The adminer Docker image](https://hub.docker.com/_/adminer)

# phpMyAdmin

phpMyAdmin is the classic web admin for MySQL and MariaDB. You browse and edit rows, change table structure, run SQL, manage users and privileges, and import or export databases from your browser. This template runs phpMyAdmin from its official Docker image, behind your Ployz login.

## What gets deployed

- **phpmyadmin** (`phpmyadmin:5.2`), public on port `80`, checked on its own page at `/`. It has no volume.
- **settings** config, mounted at `/etc/phpmyadmin/conf.d`: `ployz.inc.php`, which phpMyAdmin's image reads after its own configuration. It turns your `DATABASE_URL_<NAME>` variables into phpMyAdmin's server list.

There's no database in this template: phpMyAdmin connects to the MySQL and MariaDB services you already run, such as the mysql template or the database of an app template.

## Signing in

phpMyAdmin sits behind the Ployz login: choose **Continue with Ployz** and sign in as you do to Ployz. phpMyAdmin then opens already signed in to your databases, so every member of your Ployz organization can open it.

phpMyAdmin's usual login form asks for a MySQL user and password. The template replaces it: phpMyAdmin signs in to each database with the user and password in its URL (phpMyAdmin's `config` authentication), and its arbitrary server login stays off, so nobody can point it at another host on your private network.

The Ployz login guards phpMyAdmin's public address. phpMyAdmin's private address is reachable from every service on your Servers, and through it they can open each listed database without its password, so run only services you trust there.

## Connecting to your databases

A database's generated password is sealed: the dashboard never shows it, so you can't type it into a form. Instead, each variable on the phpmyadmin service named `DATABASE_URL_<NAME>` holding a MySQL or MariaDB URL becomes a server `<name>` (in lower case) in phpMyAdmin, signed in with that URL's user and password.

| Database | Variable on the phpmyadmin service |
| --- | --- |
| MySQL service `mysql` | `DATABASE_URL_MYSQL` = `${{ mysql.MYSQL_URL }}` |
| MariaDB service `mariadb` | `DATABASE_URL_MARIADB` = `${{ mariadb.MARIADB_URL }}` |
| A database outside the environment | `DATABASE_URL_SHOP` = `mysql://user:password@host:3306/shop` |

URLs starting with `mysql://` and `mariadb://` work; others are skipped. Names use capital letters, digits and underscores. With more than one, phpMyAdmin opens the first in alphabetical order, and **Current server** in its left panel switches between them.

Every member of your organization can open every database you add, with that database's user, so add only databases everyone may open.

## First run

1. Add phpMyAdmin to the environment that runs your database, from **Create** → **Template** on its canvas, and deploy.
2. On the phpmyadmin service's **Variables**, choose **New Variable**: key `DATABASE_URL_MYSQL`, value `${{ mysql.MYSQL_URL }}` (with your database service's name in place of `mysql`). Deploy, and confirm that phpMyAdmin may read the database's password.
3. Open the phpmyadmin service's address in the Ployz dashboard and choose **Continue with Ployz**.
4. phpMyAdmin opens signed in. Pick a database on the left to browse its tables, or choose **SQL** to run a query.

## Data

phpMyAdmin keeps nothing of its own. The template doesn't create phpMyAdmin's configuration storage tables (bookmarks, query history, the designer's saved layouts) in your database, so those features stay off, and settings you change in phpMyAdmin last for the browser session unless you save them to your browser's storage. Exports download to your browser, and imports take files up to 128 MB.

## Mail

phpMyAdmin sends no mail.

## Links

- [phpMyAdmin](https://www.phpmyadmin.net)
- [phpMyAdmin documentation](https://docs.phpmyadmin.net/en/latest/)
- [phpMyAdmin on GitHub](https://github.com/phpmyadmin/phpmyadmin)
- [The phpmyadmin Docker image](https://hub.docker.com/_/phpmyadmin)

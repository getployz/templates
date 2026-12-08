# MySQL

MySQL 9.4 is a relational database used by apps such as Ghost, WordPress and Laravel. This template keeps your data on a persistent volume. Apps in the same project connect with `MYSQL_URL` or the `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, `MYSQLPASSWORD` and `MYSQLDATABASE` variables.

## What gets deployed

- **mysql** (`mysql:9.4`) with a generated password and healthcheck.
- **mysql-data** persistent volume mounted at `/var/lib/mysql`.

## Install via CLI

```bash
ployz template install mysql
ployz deploy
```

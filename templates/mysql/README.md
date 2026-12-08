# MySQL

Deploy MySQL 9.4 on Ployz with persistent storage and exported connection variables (`MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, `MYSQLPASSWORD`, `MYSQLDATABASE`, and `MYSQL_URL`).

## What gets deployed

- **mysql** (`mysql:9.4`) with generated sealed password and healthcheck.
- **mysql-data** persistent volume mounted at `/var/lib/mysql`.

## Install via CLI

```bash
ployz template install mysql
ployz deploy
```

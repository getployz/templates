# MySQL

MySQL is a relational database used by apps such as Ghost, WordPress and Laravel. This template keeps your data on a persistent volume. Apps in the same project connect with `MYSQL_URL` or the `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, `MYSQLPASSWORD` and `MYSQLDATABASE` variables.

## Versions

Pick one under **Customize** when you install. Both are MySQL's long-term support (LTS) lines; the template doesn't offer MySQL's short-lived Innovation releases.

| Version | Image | Upstream fixes until |
| --- | --- | --- |
| 9.7 LTS (default) | `mysql:9.7` | 30 April 2034 |
| 8.4 LTS | `mysql:8.4` | 30 April 2032 |

Dates are from [Oracle's Lifetime Support Policy](https://www.oracle.com/us/support/library/lifetime-support-technology-069183.pdf). Pick 8.4 only for an app that supports MySQL 8 and not 9, such as Ghost.

Both versions sign users in with `caching_sha2_password`. MySQL 8.4 ships the old `mysql_native_password` plugin turned off and 9.x doesn't ship it at all, so a client library too old for `caching_sha2_password` can't connect to either.

**Never switch a 9.x install to 8.4 in place.** MySQL can't start 8.4 on a data directory 9.x has written, and there is no downgrade path. Earlier versions of this template ran `mysql:9`, which is 9.7 today, so an existing install stays on 9.7. To move to 8.4, dump the data with `mysqldump`, install 8.4 alongside, and restore the dump there.

## What gets deployed

- **mysql** with a generated root password and a `mysqladmin ping` health check.
- **mysql-data** persistent volume mounted at `/var/lib/mysql`.

## Install via CLI

```bash
ployz template install mysql
ployz deploy
```

# MariaDB

MariaDB is the open-source relational database that started as a fork of MySQL. It speaks MySQL's protocol and SQL, so apps such as WordPress, Nextcloud, Matomo and Laravel use it with a `mysql://` URL. This template keeps your data on a persistent volume. Apps in the same project connect with `MARIADB_URL` or the `MARIADBHOST`, `MARIADBPORT`, `MARIADBUSER`, `MARIADBPASSWORD` and `MARIADBDATABASE` variables.

## Versions

Pick one under **Customize** when you install. All are MariaDB's long-term support (LTS) lines; the template doesn't offer MariaDB's short-lived rolling releases.

| Version | Image | Upstream fixes until |
| --- | --- | --- |
| 12.3 LTS (default) | `mariadb:12.3` | 12 June 2029 |
| 11.8 LTS | `mariadb:11.8` | 4 June 2028 |
| 11.4 LTS | `mariadb:11.4` | 29 May 2029 |
| 10.11 LTS | `mariadb:10.11` | 16 February 2028 |

Dates are from [MariaDB's maintenance policy](https://mariadb.org/about/#maintenance-policy). Pick an older line only for an app that needs it.

`MARIADB_AUTO_UPGRADE` is on, so moving an install to a newer line (change the image and deploy) upgrades MariaDB's system tables on the first start. **Never move an install to an older line in place**: dump the data, install the older version alongside and restore the dump there.

## What gets deployed

- **mariadb** with a generated root password, a `ployz` database and MariaDB's own `healthcheck.sh` health check. It has no public address.
- **mariadb-data** persistent volume (5 GB) mounted at `/var/lib/mysql`.

To browse and query it from your browser, add the phpMyAdmin or Adminer template to the same environment and give it `${{ mariadb.MARIADB_URL }}`.

## Links

- [MariaDB documentation](https://mariadb.com/docs/server)
- [Official Docker image](https://hub.docker.com/_/mariadb)

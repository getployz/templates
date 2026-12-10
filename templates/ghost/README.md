# Ghost

Ghost is a publishing platform for blogs, newsletters and paid memberships. This template runs it with MySQL, keeps your images and themes on a persistent volume, and sets the site URL to your app's public domain.

## What gets deployed

- **ghost** (`ghost:6-alpine`) exposed on port `2368` with persistent `/var/lib/ghost/content` volume.
- **mysql** (`mysql:8.4`, MySQL 8.4 LTS, because Ghost supports only MySQL 8 in production) wired over private networking.
- **ghost-content** and **mysql-data** persistent volumes.

Earlier versions of this template ran `mysql:9`. MySQL 8.4 can't open a data directory MySQL 9 wrote, so never update such an install to this version in place: dump the database with `mysqldump`, install this version fresh, and restore the dump into it.

## Install

In the Ployz dashboard, choose **Create**, pick Ghost from the templates, then **Stage template** and **Deploy**.

## First sign-in

Open your Ghost address from the service in the Ployz dashboard and add `/ghost` to it. Ghost asks you to create the owner account on that first visit.

## Install via CLI

```bash
ployz template install ghost
ployz deploy
```

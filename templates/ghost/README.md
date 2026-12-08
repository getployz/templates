# Ghost

Ghost is a publishing platform for blogs, newsletters and paid memberships. This template runs it with MySQL, keeps your images and themes on a persistent volume, and sets the site URL to your app's public domain.

## What gets deployed

- **ghost** (`ghost:5.118-alpine`) exposed on port `2368` with persistent `/var/lib/ghost/content` volume.
- **ghost-mysql** (`mysql:9.4`) wired over private networking.
- **ghost-content** and **ghost-mysql-data** persistent volumes.

## Install via CLI

```bash
ployz template install ghost
ployz deploy
```

# Ghost

Deploy Ghost CMS backed by MySQL with persistent content storage and automatic URL configuration via `${{ PLOYZ_PUBLIC_DOMAIN }}`.

## What gets deployed

- **ghost** (`ghost:5.118-alpine`) exposed on port `2368` with persistent `/var/lib/ghost/content` volume.
- **ghost-mysql** (`mysql:9.4`) with persistent `/var/lib/mysql` volume.

## Install via CLI

```bash
ployz template install ghost
ployz deploy
```

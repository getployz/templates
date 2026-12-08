# Umami

Umami is simple, privacy-friendly website analytics: an open-source alternative to Google Analytics that doesn't use cookies. This template runs it with PostgreSQL.

## What gets deployed

- **umami** (`ghcr.io/umami-software/umami:postgresql-v2.17.0`) exposed on port `3000`.
- **umami-postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) wired over private networking.
- **umami-postgres-data** persistent volume.

## First sign-in

Umami seeds an initial account (`admin` / `umami`). Change the password immediately in Settings after your first sign-in.

## Install via CLI

```bash
ployz template install umami
ployz deploy
```

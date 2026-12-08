# Umami

Deploy Umami privacy-focused web analytics backed by PostgreSQL with a generated sealed `APP_SECRET` and public HTTPS routing.

## What gets deployed

- **umami** (`ghcr.io/umami-software/umami:postgresql-v2.17.0`) exposed on port `3000`.
- **umami-postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) with persistent volume.

## First sign-in

Umami seeds an initial account (`admin` / `umami`). Change the password immediately in Settings after your first sign-in.

## Install via CLI

```bash
ployz template install umami
ployz deploy
```

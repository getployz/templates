# Umami

Umami is simple, privacy-friendly website analytics: an open-source alternative to Google Analytics that doesn't use cookies. This template runs it with PostgreSQL.

## What gets deployed

- **umami** (`ghcr.io/umami-software/umami:3`) exposed on port `3000`.
- **umami-postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) wired over private networking.
- **umami-postgres-data** persistent volume.

## First sign-in

Open your Umami address from the service in the Ployz dashboard and sign in with the account Umami seeds (`admin` / `umami`). Umami then asks you to replace that password with your own.

## Install via CLI

```bash
ployz template install umami
ployz deploy
```

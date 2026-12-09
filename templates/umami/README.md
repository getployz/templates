# Umami

Umami is simple, privacy-friendly website analytics: an open-source alternative to Google Analytics that doesn't use cookies. This template runs it with PostgreSQL.

## What gets deployed

- **umami** (`ghcr.io/umami-software/umami:3`) exposed on port `3000` behind your Ployz login.
- **umami-postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) wired over private networking.
- **umami-postgres-data** persistent volume.

## First sign-in

Open your Umami address from the service in the Ployz dashboard and choose **Continue with Ployz**. Then sign in to Umami with the account it seeds (`admin` / `umami`) and change the password right away in Settings.

The tracking script and the endpoints it reports to (`/script.js`, `/api/send`, `/api/batch`), plus Umami's pixels (`/p/`) and links (`/q/`), stay open without the Ployz login, so your sites keep being tracked.

## Install via CLI

```bash
ployz template install umami
ployz deploy
```

# Homarr

Homarr is a dashboard for the apps and services you run. You build boards in the browser from app tiles, bookmarks and widgets, and connect integrations such as Jellyfin, Sonarr, Pi-hole or Home Assistant to show their status on the board. This template runs it on your own server with https and its data on a volume.

## What gets deployed

- **homarr** (`ghcr.io/homarr-labs/homarr:v2`) on port `7575` with your domain and https, checked on `/api/health/live`, which answers once Homarr's database and its built-in Redis respond.
- **homarr-data** volume (2 GB) at `/appdata`: the SQLite database with your users, boards, apps and integrations, the built-in Redis's data, and the certificates you trust under **Management** → **Tools** → **Certificates**.

The template generates `SECRET_ENCRYPTION_KEY`, which Homarr encrypts integration passwords and API keys with, and sets `BASE_URL` to the service's public domain. Keep the key: data encrypted with it can't be read with another one.

This is Homarr's default single-container setup, SQLite and its built-in Redis on the volume, so it runs one replica. Homarr can also run several replicas on PostgreSQL with a shared Redis, which this template doesn't set up.

## First sign-in

Open your Homarr address from the homarr service in the Ployz dashboard right after the deploy. Homarr opens its onboarding: choose **Get started**, create the admin account, then go through the steps to build your first board. Whoever creates the administrator first becomes the admin.

Homarr keeps its own login, with users, groups and optional OIDC or LDAP single sign-on (set with `AUTH_*` variables on the service), so the template puts no Ployz login in front of it. Boards are private until you make one public.

## What doesn't work on Ployz

Homarr's Docker page and container widgets read the Docker socket, and Ployz doesn't give apps the host's Docker. The template sets `ENABLE_DOCKER=false`, so the Docker page is hidden. App tiles can still check that your services answer.

## Links

- [Homarr documentation](https://homarr.dev/docs/getting-started/)
- [Widgets](https://homarr.dev/docs/category/widgets)
- [Integrations](https://homarr.dev/docs/category/integrations)
- [Source on GitHub](https://github.com/homarr-labs/homarr)

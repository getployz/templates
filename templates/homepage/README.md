# Homepage

[Homepage](https://gethomepage.dev) is a fast start page for the apps you host: a tile for each app with a live status dot, widgets that show each app's own numbers (for over 100 apps, from Immich and Jellyfin to Uptime Kuma and Grafana), info widgets such as the weather and search, and bookmarks. This template runs it behind your Ployz login, with a starter page in its config files.

## What gets deployed

- **homepage** (`ghcr.io/gethomepage/homepage:v2`) on port `3000`, public behind the Ployz login, with a health check on Homepage's own `/api/healthcheck`. It has no database and no volume.
- **homepage-config**, a config mounted at `/app/config` with the starter page: `settings.yaml`, `services.yaml`, `widgets.yaml` and `bookmarks.yaml`, plus `docker.yaml`, `kubernetes.yaml`, `proxmox.yaml`, `custom.css` and `custom.js`, which Homepage expects to find.

`HOMEPAGE_ALLOWED_HOSTS` is set to `${{ PLOYZ_PUBLIC_DOMAIN }}`, the service's first custom domain or else its generated address, since Homepage answers only on the hosts listed there. Logs go to the service's log stream only (`LOG_TARGETS=stdout`), since the config folder is read-only.

## First visit

Open your Homepage address from the homepage service in the Ployz dashboard and choose **Continue with Ployz**. The starter page shows a greeting, the date, the weather in London and a search box, a few example services with status dots, and bookmarks.

## Changing the page

Open the **homepage-config** config on the homepage service in the dashboard, edit a file and deploy:

- `services.yaml`: your apps, in groups, each with a name, `href`, `icon`, `siteMonitor` and optional `widget`. For an app in the same Ployz project, a widget can reach it on the private address shown on that service in the dashboard.
- `widgets.yaml`: the bar across the top (weather location, search engine, clock).
- `bookmarks.yaml`: the links at the bottom.
- `settings.yaml`: the title, theme, colors and layout.

Keep API keys out of the files: add each one as a Sealed variable on the homepage service named `HOMEPAGE_VAR_<NAME>`, write `{{HOMEPAGE_VAR_<NAME>}}` in the file, and deploy. Homepage fills it in on the server.

## Who can reach it

Only members of your Ployz organization, through **Continue with Ployz**. Homepage's own sign-in (`HOMEPAGE_AUTH_ENABLED`) is off. The login is set per domain, so turn on **Require Ployz login** on a custom domain before you deploy it. Once a custom domain is deployed, `HOMEPAGE_ALLOWED_HOSTS` follows it and the generated address answers "Host validation failed"; set the variable to `${{ PLOYZ_PUBLIC_DOMAIN }},<generated address>` to keep both.

## What doesn't work on Ployz

Homepage's Docker and Kubernetes integrations, including automatic service discovery from container labels, need the Docker socket or a cluster account, which Ployz doesn't give apps. List your apps in `services.yaml` instead.

## Links

- [Homepage docs](https://gethomepage.dev)
- [Service widgets](https://gethomepage.dev/widgets/)
- [Homepage on GitHub](https://github.com/gethomepage/homepage)

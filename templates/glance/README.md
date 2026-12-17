# Glance

Glance is a fast, self-hosted dashboard that puts your RSS feeds, Hacker News, YouTube uploads, weather, market prices and GitHub releases on one page. This template runs it on your own server behind the Ployz login, with a starter page you edit in the dashboard.

## What gets deployed

- **glance** (`glanceapp/glance`, a pinned release) on port `8080` with your domain and https, checked on `/api/healthz`. It has no volume: Glance keeps nothing but its widget cache, in memory.
- **glance-config**: `glance.yml`, mounted at `/app/config`. It starts with one Home page: a calendar, RSS feeds, Hacker News and Lobsters, YouTube uploads, the weather in London, market prices and GitHub releases.

## Login

Glance has no accounts of its own, so its public address has the Ployz login on it: choose **Continue with Ployz** and sign in with your Ployz account. Only members of your Ployz organization get in. The login is set per domain: if you add a custom domain, turn on **Require Ployz login** on it before you deploy.

## Changing the page

Open the **glance-config** config on the glance service in the dashboard, edit `glance.yml` and deploy. Change the weather widget's `location` first, then put in your own feeds, YouTube channels and repositories. Add pages under `pages:`; each one becomes a tab. Every widget and its options are in [Glance's configuration docs](https://github.com/glanceapp/glance/blob/main/docs/configuration.md).

A mistake in the file stops Glance from starting, so the deploy fails and the glance service's logs say what's wrong. Fix the file and deploy again.

To keep a token out of the file, add it as a variable on the glance service with **Sealed** ticked and an uppercase name such as `GITHUB_TOKEN`, and write `${GITHUB_TOKEN}` in `glance.yml` where it goes.

## What doesn't work on Ployz

The Docker containers widget needs the Docker socket, which Ployz doesn't give apps, so leave it out. The `monitor` widget, which checks that your sites answer, works.

## Links

- [Glance on GitHub](https://github.com/glanceapp/glance)
- [Configuration docs](https://github.com/glanceapp/glance/blob/main/docs/configuration.md)
- [Preconfigured pages](https://github.com/glanceapp/glance/blob/main/docs/preconfigured-pages.md)
- [Themes](https://github.com/glanceapp/glance/blob/main/docs/themes.md)

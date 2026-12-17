# Miniflux

Miniflux is a minimalist feed reader: subscribe to RSS, Atom and JSON feeds, and read new articles in a plain, fast list, on the web or in a mobile app that syncs with it. This template self-hosts Miniflux on PostgreSQL.

## What gets deployed

- **miniflux** (`miniflux/miniflux:2.3.6`) on port `8080`, public, with Miniflux's `/healthcheck`, which passes once the database answers. It runs its database migrations on every start and keeps nothing on disk.
- **postgres** (PostgreSQL) for feeds, articles, users and settings.

## Install inputs

- **Admin username** and **Admin password**: Miniflux creates this admin account on its first start. Change the password later under **Settings** → **Authentication**.

## First sign-in

Open your Miniflux address from the miniflux service in the Ployz dashboard and sign in with the admin account from the install form. Miniflux keeps its own accounts, so there's no Ployz login in front of it. There's no sign-up page: the admin adds people under **Settings** → **Users**.

## Mobile apps and API

Turn on **Fever** or **Google Reader** under **Settings** → **Integrations** with a username and password of their own, and sign in to apps such as Reeder or NetNewsWire with your Miniflux address and those. For the REST API, create a key under **Settings** → **API Keys** and send it as `X-Auth-Token` to `https://<your address>/v1/…`.

## Email

Miniflux sends no email, so there's no password-reset link. An admin sets a new password for any user under **Settings** → **Users**.

## Links

- [Miniflux documentation](https://miniflux.app/docs/)
- [Configuration parameters](https://miniflux.app/docs/configuration.html)
- [Miniflux on GitHub](https://github.com/miniflux/v2)

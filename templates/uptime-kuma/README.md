# Uptime Kuma

Uptime Kuma watches your websites, APIs, ports and certificates, alerts you on 90+ channels when one goes down, and publishes public status pages. This template runs it on your own server with its data on a small volume.

## What gets deployed

- **uptime-kuma** (`louislam/uptime-kuma:2`) exposed on port `3001` with `/api/entry-page` healthcheck.
- **uptime-kuma-data** persistent volume (1 GB) for the SQLite database and uploaded status page logos.

Uptime Kuma runs every monitor inside one process, so it runs as a single replica. SQLite on the volume is its recommended setup.

## Install

In the Ployz dashboard, choose **Create**, pick Uptime Kuma from the templates, then **Stage template** and **Deploy**.

## First sign-in

Open your Uptime Kuma address from the service in the Ployz dashboard right after the deploy, and create the admin account with a strong password. The first person to open the address sets the username and password.

Uptime Kuma keeps its own login instead of the Ployz login: it can't turn its accounts off at install, and status pages, badges and push monitor URLs have to stay reachable. Push URLs carry a secret token, so share them only with the services that push to them.

## Install via CLI

```bash
ployz template install uptime-kuma
ployz deploy
```

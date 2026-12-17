# AppFlowy

AppFlowy is a Notion alternative for notes, docs, wikis, databases and kanban boards, with desktop and mobile apps that sync with your server. This template runs AppFlowy Cloud, AppFlowy's self-hosted server, with AppFlowy Web and the admin console on one https address.

## What gets deployed

- **appflowy** (`caddy:2`), public on port `8080`. Its address is your AppFlowy address. It routes by path, as AppFlowy's own nginx setup does: `/api` and `/ws` to appflowy-cloud, `/gotrue` to appflowy-gotrue, `/console` to appflowy-admin, `/minio-api` to the private S3 store, and everything else to appflowy-web.
- **appflowy-cloud** (`appflowyinc/appflowy_cloud`), the server: pages, workspaces, real-time sync and file uploads.
- **appflowy-gotrue** (`appflowyinc/gotrue`), AppFlowy's auth service. It creates the admin account from your install inputs on its first start.
- **appflowy-worker** (`appflowyinc/appflowy_worker`), background jobs such as imports and exports.
- **appflowy-search** (`appflowyinc/appflowy_search`), keyword search across your pages, with its index on the `appflowy-search-index` volume.
- **appflowy-admin** (`appflowyinc/admin_frontend`), the admin console at `/console`.
- **appflowy-web** (`appflowyinc/appflowy_web`), the web app.
- **appflowy-postgres** (PostgreSQL with pgvector), **appflowy-redis** (job queues and caches) and **appflowy-s3** (SeaweedFS, the `appflowy` bucket for images and files).

AppFlowy pins its server images as a tested set, so the template runs the versions from one AppFlowy self-hosted release.

## First run

1. Open your AppFlowy address with `/console` on the end, and sign in with the admin email and password you chose at install. This is AppFlowy's system admin: it manages the server, takes no seat, and can't open the web app.
2. In **Users**, choose **Create User** and enter your own email. Open the new user's **⋯** menu, choose **Create Password**, and set a password with a lowercase and an uppercase letter, a number and a special character.
3. Open your AppFlowy address, enter your email, choose **Continue with password** and sign in.
4. Choose **New page**, pick a space and **Add**, then type a title and `/image` to add a picture.

## Sign-ups, seats and the license

New sign-ups are off (`GOTRUE_DISABLE_SIGNUP=true` on appflowy-gotrue), so only users created in the admin console can sign in. AppFlowy keeps its own accounts, so there's no Ployz login in front of it.

The self-hosted server is free for one member seat and up to three guest editors. More members and team features need a paid license from **Upgrade Plan** in the admin console. The server images are AppFlowy's commercial build under its [self-hosted license agreement](https://github.com/AppFlowy-IO/AppFlowy-SelfHost-Commercial/blob/main/SELF_HOST_LICENSE_AGREEMENT.md), not open source; AppFlowy Web and the apps are AGPL-3.0.

## Email

No mail server is set up. Email confirmation is skipped (`GOTRUE_MAILER_AUTOCONFIRM=true`), so password sign-in works without mail. **Continue with email** (magic links) and **Forgot password?** send nothing, and their links don't appear in the logs. Set passwords from the admin console instead.

To send mail, set these and deploy:

- on **appflowy-gotrue**: `GOTRUE_SMTP_HOST`, `GOTRUE_SMTP_PORT`, `GOTRUE_SMTP_USER`, `GOTRUE_SMTP_PASS` and `GOTRUE_SMTP_ADMIN_EMAIL`;
- on **appflowy-cloud** and **appflowy-worker**: `APPFLOWY_MAILER_SMTP_HOST`, `APPFLOWY_MAILER_SMTP_PORT`, `APPFLOWY_MAILER_SMTP_USERNAME`, `APPFLOWY_MAILER_SMTP_EMAIL`, `APPFLOWY_MAILER_SMTP_PASSWORD` and `APPFLOWY_MAILER_SMTP_TLS_KIND` (`wrapper` for port 465).

## Desktop and mobile apps

In the desktop app, open **Settings** → **Cloud Settings**, pick **AppFlowy Cloud Self-hosted** under **Cloud server**, and enter your AppFlowy address with `https://`. On a fresh install, start with **Quick Start** to reach the settings. Then sign in with your user.

## AI

AppFlowy's AI features need its separate AI service and an OpenAI key, which this template doesn't run, so `AI_ENABLED` is `false`. Keyword search works without them.

## Links

- [AppFlowy self-hosting guide](https://appflowy.com/docs/Step-by-step-Self-Hosting-Guide---From-Zero-to-Production)
- [AppFlowy-SelfHost-Commercial](https://github.com/AppFlowy-IO/AppFlowy-SelfHost-Commercial), the deployment files this template follows
- [AppFlowy Web](https://github.com/AppFlowy-IO/AppFlowy-Web)

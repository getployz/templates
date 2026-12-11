# Postiz

Postiz is an open-source social media scheduler, a self-hosted alternative to Buffer and Hootsuite. Write a post once, pick the channels (X, LinkedIn, Bluesky, Mastodon, Threads, Instagram, Facebook, YouTube, TikTok, Reddit, Discord and more), put it on a shared calendar, and Postiz publishes it on time. This template runs Postiz the way its Docker Compose does, with Temporal, PostgreSQL and Redis.

## What gets deployed

- **postiz** (`ghcr.io/gitroomhq/postiz-app`) on port `5000`, public, with the `/auth` health check. One container runs Postiz's web app, API and workers. Uploaded images and videos go on its `uploads` volume.
- **temporal** (`temporalio/server:1.32`), which runs Postiz's scheduled posts, retries and emails as Temporal workflows. Postiz won't start without it. It registers the `default` namespace on its first start.
- **temporal-admin** (`temporalio/admin-tools:1.32`) creates Temporal's schema in PostgreSQL and upgrades it when Temporal moves to a new release.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for posts, accounts and settings, plus Temporal's `temporal` and `temporal_visibility` databases.
- **redis** (`redis:8`) for Postiz's cache.

The template generates `JWT_SECRET` and an `ENCRYPTION_KEY` at install. Postiz encrypts the tokens of connected channels with that key; keep it, or every channel has to be connected again.

Upstream's Docker Compose also runs Elasticsearch and a second PostgreSQL for Temporal. This template stores Temporal in the shared PostgreSQL instead, which saves about 1 GB of memory, and uses `temporalio/server` because Temporal no longer updates `temporalio/auto-setup`.

## Install

In the Ployz dashboard, choose **Create**, pick Postiz from the templates, then **Stage template** and **Deploy**. There's nothing to fill in. The first start sets up the database and Temporal and takes a minute or two.

## First sign-in

Open your Postiz address from the postiz service in the dashboard, then sign up with your email, a password and a company name. The template sets `DISABLE_REGISTRATION=true`, Postiz's own switch: the first account can sign up, and after it Postiz refuses everyone else, so sign up right after the deploy. To add a teammate, set `DISABLE_REGISTRATION` to `false` on the postiz service and deploy, because Postiz checks it for invited people too. Invite them under **Settings** → **Teams** → **Add another member** (until email is set up, untick **Send invitation via email?** and Postiz copies an invite link for you to send). Once they've signed up through the link, set it back to `true` and deploy. While sign-up is open, a stranger could create a separate company of their own, but never sees yours.

Postiz keeps its own accounts, so there's no Ployz login in front of it.

## Connecting channels

Bluesky, Nostr, Lemmy and the blogging channels (Dev.to, Hashnode, Medium, WordPress, Listmonk) connect from **Add Channel** with details you type in. X, LinkedIn, Facebook, Instagram, Threads, YouTube, TikTok, Pinterest, Reddit, Mastodon, Discord and Slack need an app of your own on that network:

1. Create the app in the network's developer portal and set its redirect (callback) URL to `https://<your Postiz address>/integrations/social/<network>`, for example `/integrations/social/linkedin`.
2. Add its keys to the postiz service in the dashboard, such as `LINKEDIN_CLIENT_ID` and a Sealed `LINKEDIN_CLIENT_SECRET`, or `X_API_KEY` and a Sealed `X_API_SECRET`, then deploy.
3. Choose **Add Channel** in Postiz and sign in to the network.

Telegram uses a bot instead of a redirect URL: set `TELEGRAM_TOKEN` and `TELEGRAM_BOT_NAME` from @BotFather, deploy, then follow the **Add Channel** → **Telegram** steps. [Postiz's provider docs](https://docs.postiz.com/providers/x) list each network's variables and required permissions.

## Uploads and storage

Uploads stay on the `uploads` volume (10 GB to start; grow it from the volume's settings). Postiz's only object storage option is Cloudflare R2, because its storage code always connects to `<account>.r2.cloudflarestorage.com`. To use R2, set `STORAGE_PROVIDER=cloudflare` and the `CLOUDFLARE_*` variables on the postiz service.

## Email

The template doesn't set up email, so password reset and invite emails aren't sent, and new accounts are active without confirming an email. To send mail, add `EMAIL_PROVIDER` (`resend`, `ses` or `nodemailer`), `EMAIL_FROM_ADDRESS`, `EMAIL_FROM_NAME` and that provider's keys to the postiz service, then deploy.

## Updates

Postiz publishes only full version tags and `latest`, so the template pins a release. To update, set the postiz service's **Container image** to the newer `ghcr.io/gitroomhq/postiz-app:vX.Y.Z` tag and deploy. To move Temporal to a newer line, change the temporal and temporal-admin images to the same new version together.

## Links

- [Postiz documentation](https://docs.postiz.com)
- [Postiz Docker Compose install](https://docs.postiz.com/installation/docker-compose)
- [Postiz on GitHub](https://github.com/gitroomhq/postiz-app)

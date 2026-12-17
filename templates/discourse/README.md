# Discourse

Discourse is open-source forum software: categories, long threaded topics, likes, mentions, polls, full-text search, chat, private messages, trust levels, moderation tools and email notifications. This template runs Discourse's official image on PostgreSQL and Redis.

## What gets deployed

- **discourse** (`discourse/discourse:2026.7.7`) on port `80`, public, with Discourse's `/srv/status` check. Its pre-deploy step runs Discourse's database migrations and turns on **force https**, since Ployz serves it over HTTPS. Each start then builds Discourse's stylesheets, so a start takes a few minutes. The image runs the web server and Sidekiq for background jobs in one container.
- **postgres** for topics, posts, users and settings.
- **redis** for Sidekiq's queue, caches and live updates.
- The **discourse-shared** volume (10 GB) at `/shared`, for uploads, Discourse's backups and its logs.
- A small nginx config that takes visitors' addresses from Ployz's proxy, so Discourse's rate limits, IP bans and admin views see each visitor's own address.

The image is Discourse's own build of each release, which Discourse still calls experimental; Discourse supports only its launcher install. The template follows the 2026.7 Extended Support Release, fixed until 30 March 2027. Discourse's `esr` and `stable` tags stopped updating before 2026.7, so the template pins the release, and a new patch release reaches you when this template moves to it. Discourse's bundled plugins, such as chat, polls, solved and AI, are included; others can't be added to this image.

Uploads stay on the volume: Discourse's S3 support needs a store that serves each bucket on its own hostname, which the S3 store in Ployz's templates doesn't.

## Install

In the Ployz dashboard, choose **Create**, pick Discourse from the templates, and fill in:

- **Admin email**: Discourse makes the account that signs up with it an admin.
- **SMTP server**, **port**, **username**, **password** and **sender address**: Discourse confirms every new account by email, yours included.

Then **Stage template** and **Deploy**.

## First run

1. Open your Discourse address from the discourse service in the Ployz dashboard. Discourse shows **Congratulations, you installed Discourse!**
2. Choose **Register** and sign up with the admin email.
3. Open the activation email and choose **Activate your account**. Discourse opens its setup wizard for your community's name, privacy and look.
4. Start your first topic, and invite members.

Discourse keeps its own accounts, so there's no Ployz login in front of it.

## Email

The SMTP settings are variables on the discourse service: `DISCOURSE_SMTP_ADDRESS`, `DISCOURSE_SMTP_PORT`, `DISCOURSE_SMTP_USER_NAME`, a Sealed `DISCOURSE_SMTP_PASSWORD` and `DISCOURSE_NOTIFICATION_EMAIL`. Change them there and deploy. For implicit TLS on port 465, add `DISCOURSE_SMTP_FORCE_TLS=true`. Discourse writes failed email jobs to its own logs under **Admin** → **Logs** and on the volume, not to the service's logs in Ployz.

## Links

- [Discourse documentation](https://meta.discourse.org/c/documentation/10)
- [The discourse/discourse image](https://hub.docker.com/r/discourse/discourse)
- [Discourse on GitHub](https://github.com/discourse/discourse)

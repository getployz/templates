# Mastodon

Mastodon is open-source social networking software, the best-known server in the fediverse. Your posts, follows and profile live on your own server and your own domain, and you can follow and talk to people on any Mastodon server, Threads, Pixelfed, PeerTube and other ActivityPub apps. This template is sized for a personal server or a small community.

## What gets deployed

- **mastodon** (`ghcr.io/mastodon/mastodon:v5.0`) runs the web app with Puma on port `3000`, public, with Mastodon's own `/health` check. It logs warnings and errors only (`RAILS_LOG_LEVEL=warn`). Its pre-deploy step migrates the database and, on the first deploy, creates your owner account from the install inputs.
- **sidekiq** runs Mastodon's Sidekiq worker on the same image: federation, notifications, media processing and scheduled cleanup. It logs only errors (`RAILS_LOG_LEVEL=error`).
- **streaming** (`ghcr.io/mastodon/mastodon-streaming:v5.0`) runs the streaming server on port `4000` with its own public address, which pushes new posts and notifications to open browsers and apps.
- **postgres**: PostgreSQL from the shared `postgres()` block, with a generated password.
- **redis**: Redis from the shared `redis()` block, for Sidekiq's queue and the home feeds.
- **s3**: RustFS from the shared `rustfs()` block, holding uploads, avatars and cached remote media in the `mastodon` bucket (10 GB to start). It has its own public address, because browsers and other servers load media straight from it: anyone with a media file's link can read it, as on any Mastodon server. Account archives stay private. Cached copies of other servers' media are deleted after 14 days, a setting the first deploy makes under **Administration** → **Server settings** → **Content retention**.

None of the Mastodon services keeps a volume, so each can move between Servers or run more replicas. Mastodon's secret key and Active Record encryption keys are generated at install and shared by the web app and Sidekiq.

## Install inputs

- **Your username**: your handle, as in `@you@` followed by the server's address. Letters, digits and underscores, up to 30.
- **Your email** and **Your password**: you sign in with them. The template creates this account as the server's **Owner**, already confirmed and approved, so you need no email to start. The password is sealed in your browser; change it later in Mastodon under **Preferences** → **Account**. The template creates the account only once, so changing these inputs later does nothing.

Pick the mastodon service's **Public domain** at install too, if you want your own. Mastodon writes its domain into every handle and other servers remember it, so it can never change once the server is in use.

## First run

1. Open your Mastodon address, shown on the mastodon service in the Ployz dashboard, choose **Log in** and sign in with the email and password you gave at install.
2. Search for a handle such as `@Mastodon@mastodon.social` and follow it, then choose **New Post**, write your first post and choose **Publish**.
3. Under **Administration** → **Server settings**, name your server, write its rules and choose who may sign up.

## Logins

Mastodon keeps its own accounts, and other fediverse servers and Mastodon's apps must reach it, so there's no Ployz login in front of it. Nobody else can sign up until you open registrations under **Administration** → **Server settings** → **Registrations**. For a single-user server, leave them closed and add `SINGLE_USER_MODE=true` to the mastodon service to make your profile the home page.

## Email

The template doesn't set up email. Mastodon then can't send password resets, notifications or sign-up confirmations, and logs nothing that holds a reset link. Rails logs a queued mail with its reset or confirmation token at info level, so the mastodon service logs warnings and up and the sidekiq service only errors; keep it that way. To send mail, add `SMTP_SERVER`, `SMTP_PORT`, `SMTP_LOGIN`, a Sealed `SMTP_PASSWORD` and `SMTP_FROM_ADDRESS` to both the mastodon and sidekiq services and deploy.

## What isn't included

- **Full-text search.** Mastodon searches full post text only with Elasticsearch or OpenSearch. Without it, search finds handles, hashtags and posts you wrote, bookmarked, favourited or were mentioned in.
- **Push notifications.** They need a P-256 key pair (`VAPID_PRIVATE_KEY` and `VAPID_PUBLIC_KEY`), which Ployz can't generate at install yet.
- **Account archive downloads.** Mastodon links the archive to the S3 store's private address, which a browser can't reach.
- **Translation and video transcoding services** that Mastodon can call out to, such as LibreTranslate or DeepL.

## Links

- [Mastodon documentation](https://docs.joinmastodon.org/admin/prerequisites/)
- [Mastodon on GitHub](https://github.com/mastodon/mastodon)
- [Configuration variables](https://docs.joinmastodon.org/admin/config/)

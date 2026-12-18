# Zipline

[Zipline](https://zipline.diced.sh) is a self-hosted upload server for screenshots and files. Upload from the browser, ShareX, Flameshot or any HTTP client, and get a short link to share; it also shortens URLs and keeps folders, tags, expiry and view limits on each file. This template runs it on PostgreSQL, with every upload in an S3 bucket.

## What gets deployed

- **zipline** (`ghcr.io/diced/zipline`, pinned to a full release such as 4.8.4, since Zipline publishes no major or minor tags) on port `3000`, public, with Zipline's `/api/healthcheck` check. It migrates its database on every start and keeps nothing on disk. `CORE_SECRET`, which signs Zipline's cookies, is generated at install, and `CORE_RETURN_HTTPS_URLS` is on, so the links Zipline hands out start with `https://`.
- **postgres** (PostgreSQL) with the `zipline` database, for users, file records, short URLs and the settings you change in Zipline's own **Administrator** → **Settings**.
- **s3** (RustFS), private, with a `zipline` bucket for the uploads. Zipline serves every file itself, so the bucket needs no public address.

## First sign-in

Open your Zipline address from the zipline service in the Ployz dashboard. Zipline opens on its setup page: the username and password you choose there make the super administrator, so do it right after the deploy. Zipline keeps its own accounts, so there's no Ployz login in front of it; its file and short links have to stay public for the people you share them with.

Nobody else can sign up until you add them under **Administrator** → **Users**, send them a link from **Administrator** → **Invites**, or turn on **User Registration** under **Administrator** → **Settings** → **Features**.

## Email

Zipline sends no email. There's no **Forgot password** link: an administrator sets a new password for a user under **Users**.

## Links

- [Zipline documentation](https://zipline.diced.sh/docs)
- [Zipline on GitHub](https://github.com/diced/zipline)
- [Settings reference](https://zipline.diced.sh/docs/config/settings)

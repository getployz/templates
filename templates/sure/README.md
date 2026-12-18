# Sure

Sure is an open-source personal finance app, the community fork of Maybe Finance: accounts, net worth, budgets, cash flow, investments, CSV imports, bank connections, rules and an optional AI assistant. This template runs it with PostgreSQL, Redis and S3 storage. Sure isn't affiliated with Maybe Finance Inc.

## What gets deployed

- **sure** (`ghcr.io/we-promise/sure`, a dated release such as `2026.12.9`) on port `3000`, public, with Rails' `/up` check. Each deploy first runs `rails db:prepare`, which creates or migrates the database, before the new version starts. It keeps no volume.
- **sure-worker** (`ghcr.io/we-promise/sure`) runs Sidekiq for imports, syncs, market data and its daily schedule. Its check asks Redis whether this worker's Sidekiq is sending heartbeats. It keeps no volume.
- **postgres** (PostgreSQL) for accounts, transactions, users and settings, including what you change under **Settings** → **Self-Hosting**.
- **redis** (Redis) for Sidekiq's queue and Sure's cache.
- **s3** (`rustfs/rustfs`), an S3-compatible store with a `sure` bucket for statements, PDF imports, exports, attachments and profile photos. CSV imports stay in PostgreSQL. It's public because Sure sends browsers signed links straight to files; every request needs the store's keys or a signed link.

The template generates `SECRET_KEY_BASE` and the three `ACTIVE_RECORD_ENCRYPTION_*` keys, which sign sessions and encrypt bank credentials and API keys in the database. Keep them. Prices and exchange rates come from Yahoo Finance, which needs no key: `EXCHANGE_RATE_PROVIDER` and `SECURITIES_PROVIDER` are `yahoo_finance` on both Sure services. They override the provider pickers in **Settings** → **Self-Hosting**, so to switch to another provider such as Twelve Data, delete both variables on both services, deploy, then pick it there.

## Install

In the Ployz dashboard, choose **Create**, pick Sure from the templates, then **Stage template** and **Deploy**. There's nothing to fill in. The first deploy prepares the database before Sure starts, which takes a minute or two.

## First sign-in

Open your Sure address from the sure service in the Ployz dashboard. A new install opens on its sign-up form, and the first account is the admin, so make it right after the deploy. Sign-ups stay open after that: under **Settings** → **Self-Hosting**, set **Onboarding** to **Closed**, or **Invite-only** to add family members with invite codes.

Sure keeps its own accounts, and its mobile app and API use Sure's own tokens, so there's no Ployz login in front of it.

## Email

The template doesn't set up email, so invites and password resets aren't sent, and email changes apply without a confirmation mail (`REQUIRE_EMAIL_CONFIRMATION=false`). To send mail, add `SMTP_ADDRESS`, `SMTP_PORT`, `SMTP_USERNAME`, a Sealed `SMTP_PASSWORD`, `SMTP_TLS_ENABLED` (`true` only for port 465) and `EMAIL_SENDER` on both the sure and sure-worker services, then deploy.

When a mail job fails, Rails and Sidekiq log the whole job at info level, password-reset links included. So the sure service logs at `warn` (`RAILS_LOG_LEVEL`), and the worker logs only errors from Rails and from Sidekiq itself. Keep it that way.

## License

Sure is open source under the [AGPL-3.0](https://github.com/we-promise/sure/blob/main/LICENSE).

## Links

- [Sure self-hosting with Docker](https://github.com/we-promise/sure/blob/main/docs/hosting/docker.md)
- [Sure on GitHub](https://github.com/we-promise/sure)

# Plausible

Plausible is lightweight, privacy-friendly website analytics: a simple, cookie-free alternative to Google Analytics. This template runs Plausible Community Edition (CE), the self-hosted build, with PostgreSQL and ClickHouse, as Plausible's own Docker Compose file does.

## What gets deployed

- **plausible** (`ghcr.io/plausible/community-edition:v3.2`), public on port `8000`, with Plausible's `/api/system/health/ready` check. Its address is where you sign in and where your sites load the tracking script and send events. A pre-deploy step creates the databases and runs Plausible's migrations before each new version starts.
- **plausible-postgres**: PostgreSQL from the shared `postgres()` block, with the `plausible` database and a generated password. It holds accounts, sites, goals and settings.
- **plausible-clickhouse**: ClickHouse from the shared `clickhouse()` block, on its default LTS line, with a 20 GB volume. It holds every pageview and event.

`SECRET_KEY_BASE`, which signs sessions and encrypts two-factor secrets, is generated at install and sealed. `BASE_URL` follows the plausible service's address.

## First run

1. Open the plausible service's address once the deploy finishes.
2. Plausible opens on **Register your Plausible CE account**. The first account registers on its own; do it right after the deploy.
3. Add your website's domain and timezone, then copy the tracking snippet into your site's `<head>`.
4. Visit your site. The visit shows on the site's dashboard within a minute.

## Sign-up after the first account

`DISABLE_REGISTRATION` is `invite_only`, Plausible CE's own default: once the first account exists, the sign-up page sends visitors to the sign-in page, and only people you invite from a site's **Settings** → **People** can create an account. Set it to `true` on the plausible service and deploy to close sign-up even to invites, or to `false` to open it to anyone.

## Email

Plausible sends invitations, weekly and monthly reports, traffic spike alerts and password resets by email. Until you set a mail server, Plausible tries to hand each email straight to the recipient's mail server on port 25. Most hosting providers block that port, so the send fails with `connection refused` in the plausible service's logs (the log doesn't contain the email or its links); where it isn't blocked, the email usually lands in spam. To send mail reliably, set these on the plausible service and deploy:

- `MAILER_EMAIL`: the from address, such as `plausible@example.com`
- `SMTP_HOST_ADDR` and `SMTP_HOST_PORT`
- `SMTP_USER_NAME` and a Sealed `SMTP_USER_PWD`
- `SMTP_HOST_SSL_ENABLED`: `true` for port 465

Or set `MAILER_ADAPTER` to `Bamboo.PostmarkAdapter`, `Bamboo.MailgunAdapter`, `Bamboo.MandrillAdapter` or `Bamboo.SendGridAdapter` with that provider's key.

## Storage

Accounts and settings live in PostgreSQL and events in ClickHouse, each on its own volume. The plausible service keeps only temporary files: CSV imports while they run, and CSV exports until you download them. A redeploy loses nothing else.

## Links

- [Plausible Community Edition](https://github.com/plausible/community-edition)
- [Configuration reference](https://github.com/plausible/community-edition/wiki/configuration)
- [Plausible documentation](https://plausible.io/docs)

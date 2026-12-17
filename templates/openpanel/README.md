# OpenPanel

OpenPanel is open-source web and product analytics: pageviews, referrers and devices like Google Analytics, plus custom events, user profiles, funnels, retention and real-time views like Mixpanel. This template runs it the way OpenPanel's own Docker Compose file does, on PostgreSQL, Redis and ClickHouse.

## What gets deployed

- **openpanel** (`caddy:2`), public on port `8080` with no Ployz login. It serves the dashboard at `/` and the API at `/api` on one address, as OpenPanel's own Caddy setup does, so the dashboard's sign-in cookie reaches the API. Its health check is the API's `/api/healthcheck`.
- **openpanel-api** (`lindesvard/openpanel-api:2.3`): the API your sites and apps send events to, and that the dashboard reads. A pre-deploy step runs OpenPanel's PostgreSQL and ClickHouse migrations before each new version starts.
- **openpanel-dashboard** (`lindesvard/openpanel-dashboard:2.3`): the web app. It prints its environment when it starts, so it only gets the public addresses, never a password or key.
- **openpanel-worker** (`lindesvard/openpanel-worker:2.3`): background jobs, writing buffered events to ClickHouse, imports and scheduled reports. Its queue dashboard (bull-board) is off, since it has no login of its own on the private network.
- **openpanel-postgres**: PostgreSQL from the shared `postgres()` block, for accounts, organizations, projects and settings.
- **openpanel-redis**: Redis from the shared `redis()` block, for queues, buffers and caching.
- **openpanel-clickhouse**: ClickHouse from the shared `clickhouse()` block on its default line, with a 20 GB volume, for every event, session and profile. OpenPanel's aggregate tables need `allow_dimensions_outside_sorting_key`, which the template turns on.

`COOKIE_SECRET` and `ENCRYPTION_KEY` are generated at install and Sealed. The dashboard and API addresses follow the openpanel service's address.

## First run

1. Open the openpanel service's address once the deploy finishes. OpenPanel opens on its sign-in page; choose to create an account.
2. Enter your name, email and a password. The first account can always sign up; after it, sign-up is closed and people join only by invitation (`ALLOW_REGISTRATION=false`, `ALLOW_INVITATION=true`).
3. Name your workspace and your first project, add your website's domain, and copy the tracking snippet.
4. Add the snippet to your site and open it. The visit shows in the project's real-time view within seconds.

## Email

OpenPanel sends invitations, password resets and weekly digests by email. Without a mail server it would print each email, reset links included, to its log, so the template sets `SMTP_HOST=localhost`: nothing listens there, so a send fails with a connection error and the email goes nowhere. To send mail, set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, a Sealed `SMTP_PASS`, `SMTP_SECURE` (`true` for port 465) and `EMAIL_SENDER` on the openpanel-api and openpanel-worker services, then deploy. The invite link under **Members** still works without email.

## Storage

Accounts and settings live in PostgreSQL and events in ClickHouse, each on its own volume. The api, dashboard and worker services keep nothing on disk, so you can redeploy or move them freely.

## Links

- [OpenPanel self-hosting](https://openpanel.dev/docs/self-hosting/self-hosting)
- [Environment variables](https://openpanel.dev/docs/self-hosting/environment-variables)
- [SDKs](https://openpanel.dev/docs)

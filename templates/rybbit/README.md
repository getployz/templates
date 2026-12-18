# Rybbit

Rybbit is open-source, cookie-free web and product analytics: traffic, sessions, user profiles, goals, funnels, journeys, retention, errors and session replay on one dashboard. This template runs it with PostgreSQL, ClickHouse and Redis, as Rybbit's own Docker Compose file does.

## What gets deployed

- **rybbit** (`caddy:2`), public on port `8080`. Rybbit's web client calls its backend at `/api` on the address it was loaded from, so this small Caddy service sends `/api/*` and the OAuth discovery paths to the backend and everything else to the client, as Rybbit's own Caddyfile does. Its address is where you sign in and where your sites load the script and send events.
- **rybbit-backend** (`ghcr.io/rybbit-io/rybbit-backend`), private, with its `/api/health` check. It runs Rybbit's database migrations on every start, then the API in two cluster workers (`CLUSTER_WORKERS`).
- **rybbit-client** (`ghcr.io/rybbit-io/rybbit-client`), private: the Next.js dashboard.
- **rybbit-postgres**: PostgreSQL from the shared `postgres()` block. It holds accounts, organizations, sites and settings.
- **rybbit-clickhouse**: ClickHouse from the shared `clickhouse()` block, with the `analytics` database on a 20 GB volume. It holds every pageview, event and replay.
- **rybbit-redis**: Redis from the shared `redis()` block, for live session state, identity and rate limits.

`BETTER_AUTH_SECRET`, which signs sessions, and `CLICKHOUSE_QUERY_PASSWORD`, for the read-only ClickHouse user Rybbit makes for custom SQL, are generated at install and sealed. `BASE_URL` follows the rybbit service's address.

## First run

1. Open the rybbit service's address once the deploy finishes, and choose **Sign up**. The first account becomes the admin; do it right after the deploy.
2. Enter your website's domain and copy the `<script>` snippet into your site's `<head>`.
3. Visit your site. The visit shows on the site's **Main** page within a few seconds.
4. Set `DISABLE_SIGNUP` to `true` on the backend service and deploy, so nobody else can make an account. Add teammates under **Settings** → **Organization** → **Create User**.

## Settings on the backend service

- `DISABLE_SIGNUP`: `false` at install, so you can make the first account. Set it to `true` afterwards.
- `MAPBOX_TOKEN`: add this variable with a Mapbox token for the **Globe** page.
- `DISABLE_TELEMETRY`: `true`, so Rybbit sends no daily usage count to its developers.
- `CLUSTER_WORKERS`: how many API processes run (`2`). Raise it for heavy traffic on a bigger Server.

## Email

Self-hosted Rybbit sends no email: invitations, weekly reports and password resets only go out on Rybbit's cloud, and nothing is logged in their place. Add people with **Create User** and give them their password yourself.

## Storage

Accounts and settings live in PostgreSQL, events in ClickHouse and session state in Redis, each on its own volume. The rybbit, backend and client services keep nothing, so a redeploy loses nothing.

## Links

- [Rybbit](https://rybbit.com)
- [Rybbit documentation](https://rybbit.com/docs)
- [Source on GitHub](https://github.com/rybbit-io/rybbit)

# Shlink

Shlink is an open-source URL shortener: short links on your own domain, with custom slugs, tags, QR codes and visit stats, all through a REST API. This template runs Shlink on PostgreSQL with Redis, plus Shlink's own web client to manage your links.

## What gets deployed

- **shlink** (`shlinkio/shlink:5.2`), public on port `8080` with no Ployz login, checked at `/rest/health`. Its address is your short-link domain: every short URL lives there, and the REST API answers under `/rest` with your API key. `DEFAULT_DOMAIN` follows the service's address, so a custom domain you add becomes the domain of new links.
- **shlink-web** (`shlinkio/shlink-web-client:4.9`), the web client, public behind the Ployz login. It comes connected to your Shlink with the API key, which it hands to whoever opens it, so it has no login of its own.
- **shlink-postgres**: PostgreSQL from the shared `postgres()` block. It holds links, tags, domains and visits.
- **shlink-redis**: Redis from the shared `redis()` block, for Shlink's cache and its locks, so more than one Shlink replica can run.

## Install inputs

- **API key**: the key the web client and your other apps use. Pick a random value of at least 32 letters, digits, dashes or underscores and keep it in your password manager. Shlink creates it on first start; it's Sealed. Shlink reads it only once, when it has no keys yet, so changing `INITIAL_API_KEY` later doesn't change Shlink's key and the web client stops connecting. Keep the key you chose.
- **MaxMind GeoLite2 license key** (optional): a free key from [maxmind.com](https://www.maxmind.com/en/geolite2/signup) lets Shlink locate each visit by country and city. Without it, visits still record referrer, browser and operating system.

## First run

1. Open the shlink-web service's address once the deploy finishes and choose **Continue with Ployz**.
2. Choose **Shlink** on the welcome page. It opens on your server, already connected.
3. Choose **Create short URL**, paste a long URL, optionally add a custom slug, and choose **Save**.
4. Open the short URL: it redirects, and the visit shows under the link's visits.

## Email and data

Shlink sends no email. Links and visits are in PostgreSQL on its volume; the shlink and shlink-web services keep nothing on disk, so a redeploy or a move loses nothing.

## Links

- [Shlink documentation](https://shlink.io/documentation/)
- [Environment variables](https://shlink.io/documentation/environment-variables/)
- [REST API reference](https://api-spec.shlink.io)

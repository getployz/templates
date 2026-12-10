# Meilisearch

Meilisearch is a fast, typo-tolerant search engine with an HTTP API. This template runs it in production mode with a generated master key and its index on a volume.

## What gets deployed

- **meilisearch** (`getmeili/meilisearch:v1.60`) on port `7700` with a public address and the `/health` healthcheck.
- **meilisearch-data** persistent volume (2 GB) for indexes, settings and keys.

## Install

In the Ployz dashboard, choose **Create**, pick Meilisearch from the templates, then **Stage template** and **Deploy**.

## Connect your app

Meilisearch has no sign-in page. Every request carries an API key, and requests without one are refused.

In the app that indexes your data, add the variables `MEILI_URL` with `${{ meilisearch.MEILI_URL }}` (its private address) and `MEILI_MASTER_KEY` with `${{ meilisearch.MEILI_MASTER_KEY }}`. The master key is generated at install and sealed, so only services in your project read it. Use it on your server to add documents and make API keys.

For search in a browser, have your app read the **Default Search API Key** from `GET /keys`, or make a key for one index, and give the page that key with your public Meilisearch address. Never send the master key to a browser.

Meilisearch keeps its own key auth instead of the Ployz login, because apps and browsers call it with API keys.

## Install via CLI

```bash
ployz template install meilisearch
ployz deploy
```

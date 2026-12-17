# Typesense

Typesense is an open-source, typo-tolerant search engine for instant search in your apps and sites. This template runs it with the admin API key you choose at install and keeps its data on a volume.

## What gets deployed

- **typesense** (`typesense/typesense:30.2`) on port `8108` with a public address and the `/health` healthcheck.
- **typesense-data** persistent volume (5 GB) for collections, documents and keys.

## Install

In the Ployz dashboard, choose **Create**, pick Typesense from the databases, fill in the **Admin API key**, then **Stage template** and **Deploy**.

## First run

Typesense has no sign-in page or web interface. Every request except `/health` needs an API key in the `X-TYPESENSE-API-KEY` header; the one you chose at install is the admin key.

1. `curl https://your-address/collections -H "X-TYPESENSE-API-KEY: <your key>"` answers `[]`.
2. Create a collection with `POST /collections`, index documents with `POST /collections/<name>/documents/import` (one JSON object per line), and search with `GET /collections/<name>/documents/search?q=…&query_by=…`.
3. For search from a browser, make a search-only key with `POST /keys` and use it instead of the admin key.

## Connect your app

In the app that indexes your data, add `TYPESENSE_URL` with `${{ typesense.TYPESENSE_URL }}` (its private address) and `TYPESENSE_API_KEY` with `${{ typesense.TYPESENSE_API_KEY }}`. From outside the project, use the https address with port 443 and protocol `https`.

Typesense keeps its own API key auth instead of the Ployz login, because apps and browsers call it with keys.

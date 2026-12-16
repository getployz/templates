# Qdrant

Qdrant is an open-source vector database for RAG, semantic search and recommendations. This template runs it with the API key you choose at install and keeps its collections and snapshots on a volume.

## What gets deployed

- **qdrant** (`qdrant/qdrant:v1.20`) on port `6333` with a public address and the `/readyz` healthcheck. gRPC listens on port `6334` of the private address.
- **qdrant-data** persistent volume (10 GB) for collections and snapshots.

## Install

In the Ployz dashboard, choose **Create**, pick Qdrant from the templates, fill in the **API key**, then **Stage template** and **Deploy**.

## First run

Qdrant has no sign-in page. Every request needs your API key, sent as the `api-key` header or `Authorization: Bearer <key>`; only `/`, the health endpoints and the dashboard page itself answer without it.

1. Open your address with `/dashboard` at the end and paste your API key.
2. In the dashboard's **Console**, create a collection with `PUT collections/docs` and `{"vectors": {"size": 4, "distance": "Cosine"}}`, upsert points with `PUT collections/docs/points`, and search them with `POST collections/docs/points/query`.

## Connect your app

In the app that stores embeddings, add `QDRANT_URL` with `${{ qdrant.QDRANT_URL }}` (its private address) and `QDRANT_API_KEY` with `${{ qdrant.QDRANT_API_KEY }}`.

From outside the project, use the https address on port 443, such as `QdrantClient(url="https://your-address:443", api_key="…")`. Qdrant's clients default to port 6333, which only the private address listens on.

Qdrant keeps its own API key auth instead of the Ployz login, because apps call it with that key.

# Mem0

Mem0 gives AI agents and apps a long-term memory: your app sends it conversations, Mem0 extracts and stores the facts worth keeping, and your app searches them before its next reply. This template runs Mem0's self-hosted server, the successor to the OpenMemory server, with its dashboard and PostgreSQL.

## What gets deployed

- **mem0**: Mem0's REST API, built from the `server` folder of [mem0ai/mem0](https://github.com/mem0ai/mem0) on its `main` branch, on port `8000` with a public address. Its pre-deploy step runs the database migrations and deletes request-log entries older than 30 days. Its health check is `/openapi.json`.
- **dashboard**: Mem0's Next.js dashboard, built from `server/dashboard`, on port `3000` with a public address and the `/api/health` health check. Your browser calls the API's public address from it.
- **postgres** (from the shared `postgres()` block, on the VectorChord build, which carries pgvector) holding memories and their embeddings, the admin account, API keys, model settings and the request log, on the **postgres-data** volume.
- **mem0-history** volume (1 GB) for Mem0's SQLite history of changes to each memory.

Mem0 publishes no image for this server, so Ployz builds both services from the repository on the first deploy and again on each later deploy of the newest commit.

## Install

In the Ployz dashboard, choose **Create**, pick Mem0, fill in your **OpenAI API key**, then **Stage template** and **Deploy**. The key is sealed; only the mem0 service reads it.

## First run

1. Open the **dashboard** service's address and create the admin account. Mem0 allows one admin, and the first person to finish the form becomes it.
2. In the setup wizard, keep OpenAI or pick Anthropic or Gemini, then generate an API key and copy it; it's shown once.
3. Describe your use case, run the quick test, and open **Memories** to see what Mem0 stored.
4. From your app, `POST https://<mem0 address>/memories` with `X-API-Key: <key>`, a `user_id` and the conversation's `messages`, then `POST /search` with a `query` and `filters: {"user_id": ...}`. Interactive API docs are at `/docs` on the mem0 address.

Mem0 sends no email. To reset a forgotten admin password, add `EMAIL` and a Sealed `PASSWORD` variable to the mem0 service and deploy; the pre-deploy step sets the new password, then delete both variables.

The template sets `MEM0_TELEMETRY=false`, so the server sends no anonymous setup events.

Mem0 keeps its own admin account and API keys instead of the Ployz login, because apps call its API with a key.

## Links

- [Mem0 open-source docs](https://docs.mem0.ai/open-source/overview)
- [Self-hosted server README](https://github.com/mem0ai/mem0/tree/main/server)
- [REST API reference](https://docs.mem0.ai/open-source/features/rest-api)

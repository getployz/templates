# LobeHub (LobeChat)

[LobeHub](https://lobehub.com), the app that began as LobeChat, is a chat and agent workspace for AI models: OpenAI, Anthropic, Google, DeepSeek, OpenRouter, Ollama and dozens more, with agents, file questions, knowledge bases and web search. This template runs its server-database edition, so accounts, chats and files live on your server and sync across browsers, with Ollama answering out of the box.

## What it deploys

- **lobehub** (`lobehub/lobehub`) on port `3210`, public, checked at `/api/auth/ok`. It migrates its database on every start and keeps nothing on disk. Its start script, in the **lobehub-start** config, derives LobeHub's RS256 signing key (`JWKS_KEY`) from the generated `JWKS_SEED` before it starts LobeHub; file parsing and embedding run as internal calls signed with that key.
- **postgres**: PostgreSQL with pgvector, holding accounts, chats, agents, settings and file vectors.
- **redis**: sessions and caches.
- **s3**: a SeaweedFS S3 store for uploads, on its own public address, because browsers upload and download files through signed links.
- **ollama**: local models, `bge-m3` for embeddings and the chat model you pick, downloaded after it starts.
- **searxng**: a private SearXNG that LobeHub's web-search skill searches with.

`KEY_VAULTS_SECRET` (which encrypts the API keys people save), `AUTH_SECRET`, `JWKS_SEED`, the S3 keys and the database passwords are generated at install and kept Sealed. Keep them: a new `KEY_VAULTS_SECRET` makes every saved key unreadable.

## Inputs

- **Your email** (required): the only address that may sign up, through `AUTH_ALLOWED_EMAILS`. Add teammates' addresses or a whole domain there later, separated by commas.
- **Chat model**: the Ollama model new chats start with, `qwen2.5:1.5b` by default.

## First run

1. Open your LobeHub address, choose **Sign up now**, and sign up with the email you entered at install.
2. Go through the welcome steps, and choose **Skip for now** when it offers agents.
3. Reload the page once, then send a message. Right after sign-up, LobeHub may try to reach Ollama from your browser and show an Ollama setup card. If it does, let the page finish loading, reload again and resend; from then on chats go through your server.
4. Choose **+**, then **Upload file or image**, pick a document and ask about it.

LobeHub keeps its own accounts, so there's no Ployz login in front of it.

## Email

No email is set up. Password-reset requests fail with an SMTP error in the logs, which never include the reset link. Add `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, a Sealed `SMTP_PASS` and `SMTP_FROM` to the lobehub service to turn email on.

## Notes

- **Embeddings:** LobeHub's vector column holds 1,024 numbers, so the embedding model must make 1,024-dimension vectors. `bge-m3` does; `nomic-embed-text` (768) fails with "Embedding failed".
- **Message search** uses plain PostgreSQL matching (`FTS_SEARCH_PROVIDER=pg_like`), because the database has pgvector but not ParadeDB's `pg_search`.
- **License:** the LobeHub Community License, Apache 2.0 with extra terms. You may run it for any purpose; distributing a modified version needs a commercial license from LobeHub.

## Links

- [Self-hosting docs](https://lobehub.com/docs/self-hosting/platform/docker-compose)
- [Environment variables](https://lobehub.com/docs/self-hosting/environment-variables)
- [GitHub](https://github.com/lobehub/lobehub)

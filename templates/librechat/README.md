# LibreChat

[LibreChat](https://www.librechat.ai) is an open-source chat app that looks and works like ChatGPT and talks to almost every model provider: OpenAI, Anthropic, Google, Azure, Bedrock, OpenRouter, Ollama and any OpenAI-compatible API. It has agents with tools and MCP servers, file search over your uploads, conversation search, presets, shared links and per-user accounts. This template runs it with Ollama, so it answers with a local model as soon as it starts.

## What it deploys

- **librechat** (`librechat/librechat`) on port `3080`, public, with its `/health` check. It reads `librechat.yaml` from the **librechat-config** config, which adds Ollama as a provider and lists every model Ollama has. Uploaded files and generated images live on its two volumes.
- **rag** (`librechat-rag-api-dev-lite`), private: LibreChat's RAG API. It splits uploaded files into chunks, embeds them with `nomic-embed-text` on Ollama, and answers file-search queries. It checks every request against LibreChat's sign-in token.
- **vectordb**: PostgreSQL with pgvector, where the RAG API keeps its vectors.
- **mongodb**: accounts, conversations, messages, presets and agents.
- **meilisearch**: the index behind conversation search.
- **redis**: LibreChat's cache, sessions, resumable streams and scheduled jobs.
- **ollama**: local models, downloaded after it starts.

Every key LibreChat needs (`CREDS_KEY`, `CREDS_IV`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, the Meilisearch master key and the database passwords) is generated at install and kept Sealed. `CREDS_KEY` and `CREDS_IV` encrypt the API keys people save in LibreChat, so they never change.

## Inputs

- **Models to download**: Ollama models pulled at start, `nomic-embed-text qwen2.5:1.5b` by default. Keep `nomic-embed-text`: file search embeds documents with it. File search and agents need a model that supports tools, such as `qwen2.5` or `llama3.2`.

## First run

1. Open your LibreChat address and choose **Sign up**. The first account becomes LibreChat's admin. No email is set up, so there's no verification email: sign in with the email and password you just chose.
2. Pick **Ollama** and `qwen2.5:1.5b` in the model menu and send a message.
3. Choose **+** in the message box, then **More upload options** and **Upload for File Search**, pick a document, and ask about it.
4. When your team has signed up, set `ALLOW_REGISTRATION` to `false` on the librechat service and deploy.

LibreChat keeps its own accounts, so there's no Ployz login in front of it. No email is set up, so password reset is off and LibreChat skips email verification; add `EMAIL_*` variables and set `ALLOW_PASSWORD_RESET` to `true` to turn them on.

## Adding providers

- **OpenAI, Anthropic, Google:** set `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` or `GOOGLE_KEY` on the librechat service as a Sealed variable and deploy, or set it to `user_provided` so each person enters their own key.
- **Any OpenAI-compatible API** (OpenRouter, LiteLLM, vLLM): add an entry under `endpoints.custom` in `librechat.yaml`, next to Ollama, and deploy.

## Links

- [Documentation](https://www.librechat.ai/docs)
- [librechat.yaml reference](https://www.librechat.ai/docs/configuration/librechat_yaml)
- [RAG API](https://www.librechat.ai/docs/configuration/rag_api)
- [GitHub](https://github.com/danny-avila/LibreChat)

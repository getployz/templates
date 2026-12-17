# Open Notebook

[Open Notebook](https://www.open-notebook.ai) is an open-source alternative to Google's NotebookLM. Collect PDFs, web pages, YouTube videos, audio and notes in a notebook, then chat with them, search them with citations, run transformations over them and turn them into podcasts. This template runs it behind your Ployz login, with SurrealDB for your data and Ollama for local models.

## What it deploys

- **open-notebook** (`lfnovo/open_notebook`, 1.x) on port `8502`, public, behind the Ployz login, checked at `/api/config`. One container runs the web app, the REST API and the background worker that reads sources and makes embeddings and podcasts. Its volume at `/app/data` keeps chat history, uploaded files and generated podcasts.
- **surrealdb**: SurrealDB 2, holding notebooks, sources' text, notes, embeddings, settings and the encrypted provider keys.
- **ollama**: the models you name at install, `qwen2.5:1.5b` for chat and `nomic-embed-text` for embeddings by default, on its own volume.

`OPEN_NOTEBOOK_ENCRYPTION_KEY`, which encrypts the provider keys you save, and the SurrealDB password are generated at install and kept Sealed. Don't change the encryption key later: keys saved with the old one can't be read.

## Inputs

- **Models to download**: space-separated Ollama model names, a chat model and an embedding model. Ollama downloads them after it starts.

## Who can open it

Open Notebook has no user accounts, only an optional shared password, which the template leaves off and puts the Ployz login in front instead: only members of your Ployz organization get in, after **Continue with Ployz**, and they all share the same notebooks and provider keys. If you add a custom domain, turn on **Require Ployz login** on it, and set `API_URL` on the open-notebook service to `https://` and that domain, before you deploy.

Any service on your servers can reach Open Notebook's private address, port 5055 included, without a password, so run only services you trust on the same servers.

## First run

1. Open the address on the **open-notebook** service and choose **Continue with Ployz**.
2. Open **Manage → Models**. Under **Environment Variables Detected**, choose **Migrate to Database** to save the Ollama connection. Add `qwen2.5:1.5b` as a **Language** model and `nomic-embed-text:latest` as an **Embedding** model, then choose **Auto-assign Defaults**.
3. Create a notebook and add a source: text, a link or a file.
4. Ask about it in the notebook's chat.

To make podcasts, add a text-to-speech provider such as OpenAI or ElevenLabs in **Manage → Models**.

## Notes

- **API access:** the REST API on the public address is behind the Ployz login too. Services in the same project reach it on the open-notebook service's private address, port 5055.
- **Background jobs:** the worker runs one job at a time (`OPEN_NOTEBOOK_WORKER_MAX_TASKS=1`) so source processing doesn't crowd out chat on a CPU server. Raise it when you use an API provider.
- **License:** MIT.

## Links

- [Documentation](https://github.com/lfnovo/open-notebook/tree/main/docs)
- [GitHub](https://github.com/lfnovo/open-notebook)

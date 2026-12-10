# Open WebUI

Open WebUI is a private, ChatGPT-style chat app for large language models, with conversations, file uploads with search over your documents, prompts and per-user history. This template runs it with Ollama for local models, behind your Ployz login.

## What gets deployed

- **open-webui** (`ghcr.io/open-webui/open-webui`) on port `8080`, public behind the Ployz login, with the `/health/db` health check. It keeps no volume, so it can move between servers.
- **ollama** (`ollama/ollama`) serving local models on the private network, with a 10 GB **ollama-data** volume.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for users, chats, settings and document search (pgvector).
- **redis** (`redis:8`) for live updates across Open WebUI replicas.
- **s3** (`chrislusf/seaweedfs`), an S3-compatible store for uploaded files.

## Install

In the Ployz dashboard, choose **Create**, pick Open WebUI from the templates, then **Stage template** and **Deploy**.

**Models to download** takes space-separated names from the [Ollama library](https://ollama.com/library), such as `gemma3:1b llama3.2:3b`. Ollama downloads them after it starts, so a model shows up in Open WebUI a minute or two after the deploy.

## First sign-in

Open your Open WebUI address from the open-webui service in the Ployz dashboard and choose **Continue with Ployz**. Open WebUI reads who you are from your Ployz login, so it opens signed in as your email, with no password to set. The first person in becomes Open WebUI's admin, and every other member of your Ployz organization gets a normal account the first time they open it. Open WebUI's own password sign-in is off.

Open WebUI trusts the `X-Webauth-Email` header on every request it gets. Ployz removes that header from visitors on the public address, but every service on your servers, in any project, can reach Open WebUI's private address, send the header and act as any user. Run only services you trust on the same servers.

## Models and APIs

Pick a model at the top of a new chat. To pull another Ollama model, open **Admin Panel**, then **Settings**, then **Models**. To add OpenAI, Anthropic or another OpenAI-compatible API, add its key under **Connections** on the same page.

Ollama runs on CPU here. Models up to about 3B parameters answer at a readable speed on a 4 vCPU, 8 GB server.

## Links

- [Open WebUI documentation](https://docs.openwebui.com)
- [Open WebUI on GitHub](https://github.com/open-webui/open-webui)

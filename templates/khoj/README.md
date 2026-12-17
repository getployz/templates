# Khoj

[Khoj](https://khoj.dev) is an open-source AI second brain: chat with it like ChatGPT, and it answers from your own notes and documents and from the web, with sources. It also has research mode, custom agents and scheduled automations. This template runs Khoj in its single-user mode behind your Ployz login, with Ollama for a local chat model, a private SearXNG for web search and Khoj's Terrarium sandbox for running code.

## What it deploys

- **khoj** (`ghcr.io/khoj-ai/khoj`, 2.0) on port `42110`, public, behind the Ployz login, checked at `/api/health`. Before Khoj starts, it waits until Ollama lists the chat model, so the first deploy finishes only once that download is done. It keeps nothing on disk and downloads its small search and ranking models from Hugging Face on each start.
- **postgres**: PostgreSQL with pgvector, holding your indexed documents and their embeddings, chats, agents, automations and settings.
- **ollama**: the chat model you pick, `qwen2.5:1.5b` by default, on its own volume.
- **searxng**: a private SearXNG that Khoj searches the web with.
- **sandbox** (`ghcr.io/khoj-ai/terrarium`): a Python sandbox, with no public address, where Khoj runs code. It keeps nothing between runs.

`KHOJ_DJANGO_SECRET_KEY` and the database password are generated at install and kept Sealed.

## Inputs

- **Admin email** and **Admin password** (required): your sign-in for the admin panel at `/server/admin`. Khoj reads them only on its first start; change the password later in the admin panel under **Users**.
- **Chat model**: the Ollama model Khoj starts with, `qwen2.5:1.5b` by default.

## Who can open it

Khoj runs in anonymous mode, its single-user mode with no sign-in, so the template puts the Ployz login in front of it: only members of your Ployz organization get in, after **Continue with Ployz**, and they all share the same documents, chats and agents. If you add a custom domain, turn on **Require Ployz login** on it before you deploy.

## First run

1. Open the address on the **khoj** service and choose **Continue with Ployz**. Khoj opens on its chat.
2. Send a message. Khoj answers with the local model and searches the web through SearXNG when the question needs it.
3. Open **Search**, choose **Add Documents** and upload PDFs, Markdown, Word or text files. In a new chat, start a message with `/notes` to have Khoj answer from them; the answer lists the file as its source.
4. Open `/server/admin` and sign in with the admin email and password to add OpenAI, Anthropic or Gemini under **Ai model apis** and **Chat models**, then pick the model in Khoj's **Settings**.

## Changing the local model

Add the model with its tag, such as `llama3.2:latest`, to `PULL_MODELS` on the ollama service, set `KHOJ_DEFAULT_CHAT_MODEL` on the khoj service to the same name, and deploy both changes together. Khoj waits for the download, adds every model Ollama has to its chat models and makes the new one the default. Models removed from Ollama disappear from Khoj's list on its next start.

## Notes

- **Image:** the template pins Khoj 2.0. The `latest` tag on Docker still points at 1.42 from July 2025.
- **License:** AGPL-3.0.

## Links

- [Self-hosting docs](https://docs.khoj.dev/get-started/setup)
- [Admin panel docs](https://docs.khoj.dev/advanced/admin)
- [GitHub](https://github.com/khoj-ai/khoj)

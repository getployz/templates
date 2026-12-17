# Vane (Perplexica)

[Vane](https://github.com/ItzCrazyKns/Vane), called Perplexica until March 2026, is an open-source AI answer engine in the style of Perplexity: ask a question, and it searches the web, reads the results and answers with numbered citations to its sources. This template runs Vane with its own SearXNG for web search and Ollama for models, behind your Ployz login.

## What gets deployed

- **vane** (`itzcrazykns1337/vane`, the slim build of 1.12) on port `3000` with the public address, behind the Ployz login. Its settings, its SQLite database of chats and uploaded files live on the **vane-data** volume.
- **vane-searxng** (`searxng/searxng`, a dated build): SearXNG with JSON results on, reachable only on the private network. Its settings are in the **vane-searxng-config** config, with Brave added to SearXNG's default engines.
- **vane-ollama**: the chat and embedding models you name in **Models to download** (`qwen2.5:3b` and `nomic-embed-text` by default), on its own volume.

Vane reads SearXNG's private address and Ollama's address from its variables, so both are connected on the first start. The slim image is used because the full image bundles its own SearXNG.

## Who can open it

Vane has no accounts or sign-in, so the template puts the Ployz login in front of its address: only members of your Ployz organization get in, after **Continue with Ployz**, and they all share the same chats and connections; each browser keeps its own model choice. If you add a custom domain, turn on **Require Ployz login** on it before you deploy.

## First run

1. Open the address on the **vane** service and choose **Continue with Ployz**.
2. Vane opens on its setup. Ollama is already listed under **Manage Connections**. Its models show only after the **vane-ollama** logs say both downloads finished; wait for that, reload the page, then choose **Next**.
3. Pick `qwen2.5:3b` as the chat model and `nomic-embed-text:latest` as the embedding model (Vane preselects the first model in each list), then **Finish**.
4. Ask a question. The answer cites the pages it read, and the sources are listed above it. On a CPU server an answer takes about five minutes, and the page can stay on **Brainstorming…** until you reload it or open the chat from **Library**: Ployz's proxy gives up on a response that sends nothing for 60 seconds, while Vane keeps working and saves the answer.

To add OpenAI, Anthropic, Gemini or Groq, open **Settings** → **Models** in Vane and add a connection with your API key. Vane saves it on its volume.

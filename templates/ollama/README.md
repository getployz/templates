# Ollama

Ollama runs open large language models, such as Gemma, Llama and Qwen, and serves them over an API that Open WebUI, n8n, Flowise, LiteLLM and many other AI apps speak. This template runs Ollama on its own, for your other services to call.

## What gets deployed

- **ollama** (`ollama/ollama`) on port `11434` with the `/api/version` health check. It has no public address, because Ollama has no login of its own.
- **ollama-data**, a 10 GB volume for downloaded models.

## Install

In the Ployz dashboard, choose **Create**, pick Ollama from the templates, then **Stage template** and **Deploy**.

**Models to download** takes space-separated names from the [Ollama library](https://ollama.com/library), such as `gemma3:1b llama3.2:3b`. Ollama downloads any missing model after it starts, and the service's logs show the progress. To add one later, change the service's `PULL_MODELS` variable and deploy.

## Connect your app

Give the app that uses Ollama a variable whose value is `${{ ollama.OLLAMA_BASE_URL }}`. It points at Ollama's private address, so requests stay on your servers.

Ollama runs on CPU here. Models up to about 3B parameters answer at a readable speed on a 4 vCPU, 8 GB server; larger models need more memory and answer slowly.

Want a chat app on top? The Open WebUI template includes its own Ollama.

## Links

- [Ollama documentation](https://docs.ollama.com)
- [Ollama on GitHub](https://github.com/ollama/ollama)

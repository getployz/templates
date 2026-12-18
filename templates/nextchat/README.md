# NextChat

[NextChat](https://github.com/ChatGPTNextWeb/NextChat), first called ChatGPT Next Web, is a light, fast ChatGPT-style chat interface. This template runs it against any OpenAI-compatible API with your API key kept on the server, behind your Ployz login.

## What it deploys

- **nextchat** (`yidadaa/chatgpt-next-web`, release 2.16.1) on port `3000`, behind the Ployz login. It keeps nothing on disk: chats, masks and settings live in each person's browser.

## Inputs

- **API base URL**: an OpenAI-compatible API without `/v1` at the end. The default is OpenAI; a 9Router, LiteLLM or Ollama address works too.
- **API key**: the key NextChat sends to that API. It stays on the server, and people chatting never see it.
- **Models**: the model names to offer, each followed by `@OpenAI` and separated by commas with no spaces, such as `gpt-6.1-terra@OpenAI,gpt-6.2-sol@OpenAI`. NextChat's built-in model list is hidden, so only these show. The `@OpenAI` suffix sends each one to your API; without it, a name NextChat knows from another provider, such as `deepseek-chat`, would go to that provider instead, and a known OpenAI name would also show up under Azure and 302.AI, where picking it sends your key to 302.AI.

## Who can open it

NextChat has no accounts, only an optional shared access code, so the template leaves the code off and puts the Ployz login in front of the address instead. Only members of your Ployz organization get in, after **Continue with Ployz**, and they all chat on the same API key. If you add a custom domain, turn on **Require Ployz login** on it before you deploy.

NextChat's last release, 2.16.1, is from July 2025. A fix made since then, and only in its source, closes a hole that let anyone who reaches NextChat run commands on its server through its MCP feature, even with MCP off. Keep the Ployz login on, and remember that services on your servers can still reach it on the private network.

## First run

1. Open the address on the **nextchat** service and choose **Continue with Ployz**.
2. NextChat opens on a new chat with the first of your models picked; the robot icon above the message box switches between them.
3. Send a message. The answer streams in from your API.
4. Open **Masks** for ready-made prompts, or create your own.

To change the API, the key or the models later, edit `BASE_URL`, `OPENAI_API_KEY` or `CUSTOM_MODELS` (after `-all,`, keeping `@OpenAI` after each name) on the nextchat service's Variables and deploy.

NextChat prints the API key it uses in its logs. Ployz masks Sealed values such as this key in the logs it shows.

NextChat's released image builds in a Google Analytics tag that reports page views (the page address and title, not your chats) to the NextChat project. No setting turns it off in that release; block `googletagmanager.com` and `google-analytics.com` in your browser if that matters to you.

## Links

- [Environment variables](https://github.com/ChatGPTNextWeb/NextChat#environment-variables)
- [GitHub](https://github.com/ChatGPTNextWeb/NextChat)

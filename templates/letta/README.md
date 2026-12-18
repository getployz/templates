# Letta

[Letta](https://www.letta.com) (formerly MemGPT) builds stateful AI agents: each agent keeps a memory it rewrites as it learns, so it remembers you across conversations. This template runs the Letta App Server, the always-on runtime your apps reach through the Letta Agent SDK, and an Open WebUI chat app behind your Ployz login where every Letta agent appears as a model.

## What it deploys

- **letta** (`letta/letta`, 0.34) on port `4500`, public, checked at `/readyz`. It's the App Server with its WebSocket at `/ws` for the SDK and an OpenAI-compatible API at `/v1`; both answer only requests that carry your App Server token. On its very first start it makes one agent, named **Letta**, on the model you chose. Its volume at `/root/.letta` holds every agent, its memory files and its message history.
- **chat** (`ghcr.io/open-webui/open-webui`, 0.14) on port `8080`, public, behind the Ployz login. It signs people in from their Ployz email and talks to the App Server over the private network.
- **postgres**: the chat app's users, chats and settings.

## Inputs

- **Model provider** and **Provider API key** (required): Anthropic, OpenAI, Gemini, OpenRouter, or `openai-compatible` for any other OpenAI-compatible API, such as a LiteLLM proxy or vLLM. Letta's agents need a large model with tool calling, so the template uses an API rather than a local model.
- **OpenAI-compatible base URL**: only for `openai-compatible`, the API's address ending in `/v1`, such as the private address of a LiteLLM service in the same environment plus `:4000/v1`. Letta saves it with the key on every start without checking it, so a wrong address or key shows up as an error on your first chat.
- **Agent model**: the first agent's model as `provider/model`, `anthropic/claude-sonnet-4-6` by default. Pick one from the provider you chose; with `openai-compatible` it's `openai-compatible/` plus a model name that API lists.
- **App Server token** (required): at least 32 letters and digits. The SDK and other apps sign in with it, and the chat app uses it too. Keep a copy: it's Sealed, and Ployz doesn't show it again.

## Who can open it

The chat app is behind the Ployz login: members of your Ployz organization get in after **Continue with Ployz**, the first one becomes its admin, and everyone shares the same agents. The chat app trusts the `X-Webauth-Email` header that Ployz sends, and any service on your servers can reach its private address and send that header, so run only services you trust on the same servers. The App Server keeps its own token check, so the SDK can reach it from anywhere.

## First run

1. Open the address on the **chat** service and choose **Continue with Ployz**.
2. Pick **Letta** at the top of a new chat and tell it something about yourself.
3. Open a new chat and ask what it remembers. The agent wrote it into its memory.
4. Connect the Letta Agent SDK to the address on the **letta** service with your App Server token to make more agents and build on them.

## Notes

- **Agents run commands:** Letta agents have a shell and files in the letta container, where the provider key is an environment variable or, with `openai-compatible`, in Letta's provider settings, so anyone who can chat with them can read it. `/workspace` starts empty after each deploy; their memory is kept on the volume.
- **Changing the App Server token:** the chat app saves its connection on its first start. After you change `APP_SERVER_TOKEN` on the letta service, update the key in the chat app too, under **Admin Panel → Settings → Connections**.
- **Changing the key or provider:** edit `MODEL_PROVIDER`, `MODEL_API_KEY` and, for an OpenAI-compatible API, `MODEL_BASE_URL` on the letta service and deploy. With `openai-compatible`, Letta also keeps the key in its provider settings on the volume. Existing agents keep their model, so set a new one from the SDK if you switch providers.
- **Image:** Letta publishes only full version tags, several a week, so the template pins one. The old Python Letta server (port 8283, PostgreSQL, the ADE) is end-of-life upstream and isn't what this template runs.
- **License:** Letta is Apache-2.0. Open WebUI's license is BSD-3-Clause with a branding clause.

## Links

- [Self-hosting docs](https://docs.letta.com/self-hosting)
- [App Server docs](https://docs.letta.com/platform/app-server)
- [GitHub](https://github.com/letta-ai/letta-code)

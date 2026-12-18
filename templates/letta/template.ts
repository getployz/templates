import type { TemplateMeta } from "../../src/meta.ts";
import { group, hex, input, inputRef, postgres, ref, service, template, volume } from "../../src/helpers.ts";

const version = 1;

const start = `set -e
case "$MODEL_PROVIDER" in
  anthropic) export ANTHROPIC_API_KEY="$MODEL_API_KEY" ;;
  openai) export OPENAI_API_KEY="$MODEL_API_KEY" ;;
  gemini) export GEMINI_API_KEY="$MODEL_API_KEY" ;;
  openrouter) export OPENROUTER_API_KEY="$MODEL_API_KEY" ;;
esac
umask 077
if [ "$MODEL_PROVIDER" = openai-compatible ]; then
  letta --backend local connect openai-compatible --base-url "$MODEL_BASE_URL" --api-key "$MODEL_API_KEY" > /dev/null || echo "Couldn't reach the OpenAI-compatible API at $MODEL_BASE_URL with the key given; check MODEL_BASE_URL and MODEL_API_KEY." >&2
fi
unset MODEL_API_KEY
printf %s "$LETTA_APP_SERVER_TOKEN" > /tmp/letta-app-server-token
if ! letta --backend local agents list --limit 1 | grep -q '"id"'; then
  letta --backend local agents create --name "$LETTA_FIRST_AGENT" --model "$LETTA_FIRST_MODEL" > /dev/null
fi
exec letta server --backend local --listen ws://0.0.0.0:4500 --ws-auth capability-token --ws-token-file /tmp/letta-app-server-token --openai-api`;

const app = service("letta", {
  image: "letta/letta:0.34.104",
  template: { id: "letta", version },
  startCommand: ["sh", "-c", start],
  healthcheck: { path: "/readyz", port: 4500, timeoutSeconds: 120 },
  public: { port: 4500 },
  env: {
    MODEL_PROVIDER: inputRef("MODEL_PROVIDER"),
    MODEL_API_KEY: inputRef("MODEL_API_KEY"),
    MODEL_BASE_URL: inputRef("MODEL_BASE_URL"),
    LETTA_FIRST_MODEL: inputRef("MODEL"),
    LETTA_FIRST_AGENT: "Letta",
    LETTA_APP_SERVER_TOKEN: { value: inputRef("APP_SERVER_TOKEN"), exported: true },
    LETTA_OPENAI_URL: { value: "http://${{ PLOYZ_PRIVATE_DOMAIN }}:4500/v1", exported: true },
  },
});

const db = postgres("postgres", { database: "openwebui" });

const chat = service("chat", {
  image: "ghcr.io/open-webui/open-webui:0.14",
  healthcheck: { path: "/health/db", port: 8080, timeoutSeconds: 300 },
  public: { port: 8080, login: { userHeader: "X-Webauth-Email" } },
  env: {
    WEBUI_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    WEBUI_NAME: "Letta",
    WEBUI_SECRET_KEY: hex(32),
    WEBUI_AUTH_TRUSTED_EMAIL_HEADER: "X-Webauth-Email",
    ENABLE_LOGIN_FORM: "false",
    DEFAULT_USER_ROLE: "user",
    DATABASE_URL: db.env.DATABASE_URL,
    ENABLE_OLLAMA_API: "false",
    ENABLE_OPENAI_API: "true",
    ENABLE_FORWARD_USER_INFO_HEADERS: "true",
    OPENAI_API_BASE_URL: ref("letta", "LETTA_OPENAI_URL"),
    OPENAI_API_KEY: ref("letta", "LETTA_APP_SERVER_TOKEN"),
    ENABLE_TITLE_GENERATION: "false",
    ENABLE_FOLLOW_UP_GENERATION: "false",
    ENABLE_TAGS_GENERATION: "false",
    ENABLE_AUTOCOMPLETE_GENERATION: "false",
  },
});

export default template({
  id: "letta",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "0.34",
  name: "Letta",
  description: "Stateful AI agents that remember: a Letta App Server for your apps and the Letta SDK, with a chat app to talk to your agent, behind your Ployz login.",
  category: "ai",
  icon: "letta",
  inputs: [
    input.select("MODEL_PROVIDER", {
      label: "Model provider",
      hint: "The provider whose API key you enter below. Pick openai-compatible for any other OpenAI-compatible API, such as a LiteLLM proxy or vLLM, and give its base URL. Letta's agents need a large model with tool calling; local CPU models are too slow for them.",
      required: true,
      default: "anthropic",
      options: ["anthropic", "openai", "gemini", "openrouter", "openai-compatible"],
    }),
    input.secret("MODEL_API_KEY", {
      label: "Provider API key",
      hint: "The API key from your provider's console, such as an Anthropic key starting with sk-ant-. For an OpenAI-compatible API that takes no key, enter any 8 characters.",
      minLength: 8,
    }),
    input.string("MODEL_BASE_URL", {
      label: "OpenAI-compatible base URL",
      hint: "Only for the openai-compatible provider: the API's address ending in /v1, such as http://litellm.internal:4000/v1 for a LiteLLM service in this environment. Leave it empty for the other providers.",
    }),
    input.string("MODEL", {
      label: "Agent model",
      hint: "The first agent's model as provider/model, from the provider above, such as anthropic/claude-sonnet-4-6, openai/gpt-5 or google/gemini-2.5-pro. For an OpenAI-compatible API, it's openai-compatible/ and the model name that API lists, such as openai-compatible/qwen3-coder.",
      required: true,
      default: "anthropic/claude-sonnet-4-6",
      pattern: "[a-z0-9-]+/[A-Za-z0-9._/:@-]+",
    }),
    input.secret("APP_SERVER_TOKEN", {
      label: "App Server token",
      hint: "The bearer token your apps and the Letta SDK sign in with. At least 32 characters, letters and digits only; keep a copy, since Ployz never shows it again.",
      minLength: 32,
      pattern: "[A-Za-z0-9]+",
    }),
  ],
  services: [app, chat, db.service],
  volumes: [volume("letta-state", [{ service: "letta", path: "/root/.letta" }]), ...db.volumes],
  groups: [group("Letta", ["letta", "chat", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["letta", "memgpt", "ai-agents", "agent-memory", "stateful-agents", "llm", "ai"],
  website: "https://www.letta.com",
  repository: "https://github.com/letta-ai/letta-code",
  docs: "https://docs.letta.com/self-hosting",
  author: "getployz",
  verified: "2026-12-18",
  primaryKeyword: "letta self hosted",
  secondaryKeywords: ["letta server", "letta docker", "memgpt self hosted", "letta app server", "ai agents with memory"],
  title: "Self-host Letta, AI agents with memory, on your own server",
  summary: "Run a Letta App Server with a chat app: stateful agents that remember you across conversations, on your server, for your apps and the Letta SDK.",
  about: "Letta (formerly MemGPT) builds stateful agents: each agent keeps its own memory, a set of files it rewrites as it learns about you and your work, so it remembers across conversations instead of starting fresh every time. The Letta App Server runs those agents as an always-on service that your apps reach through the Letta Agent SDK or an OpenAI-compatible API.\n\nThis template runs the App Server with agent state on its own volume, makes a first agent on your chosen model, and puts an Open WebUI chat app in front of it behind your Ployz login, where each Letta agent appears as a model. Agents think with the provider you pick (Anthropic, OpenAI, Gemini, OpenRouter, or any OpenAI-compatible API such as a LiteLLM proxy); their memory and history stay on your server.",
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 6,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €4.99 a month before VAT, as listed on 17 December 2026. Your model provider bills its API usage separately.",
  },
  firstSteps: [
    "Open the chat address, shown on the chat service in the dashboard, and choose **Continue with Ployz**. The chat app signs you in with your Ployz email; the first person in becomes its admin.",
    "Pick **Letta** at the top of a new chat: it's the first agent, made on the model you chose at install. Tell it something about yourself, such as your name and what you're working on.",
    "Open a new chat and ask what it knows about you. The agent writes what it learns into its memory, so it remembers across chats, unlike a plain model.",
    "To build on Letta, connect the Letta Agent SDK to the address on the letta service with the App Server token you entered at install.",
  ],
  faqs: [
    {
      q: "Is self-hosted Letta free?",
      a: "Yes. Letta is open source under the Apache-2.0 license, so you pay for the server and your model provider's API usage. The chat app is Open WebUI, which is free to use too.",
    },
    {
      q: "Why does it need an API key?",
      a: "Letta's agents run a long system prompt and call tools on every turn, so they need a large model with tool calling. A CPU server answers a single turn of a small local model in many minutes, so the template uses a provider you choose: Anthropic, OpenAI, Gemini, OpenRouter, or any OpenAI-compatible API by its base URL, such as the LiteLLM template in the same environment. Your key is Sealed and goes only to the letta service; with an OpenAI-compatible API, Letta also saves it in its provider settings on the letta volume. Letta's agents have a shell in that container, so anyone who can chat with them can ask for it; give the chat app only to people you'd trust with the key.",
    },
    {
      q: "Who can use my Letta?",
      a: "The chat app sits behind the Ployz login, so only members of your Ployz organization open it, and they share the same agents. The App Server's address is public for the SDK, but it answers only requests that carry your App Server token.",
    },
    {
      q: "How do I connect the Letta SDK or another app?",
      a: "Point the Letta Agent SDK's remote backend at the address on the letta service, with your App Server token as `authToken`. OpenAI-compatible clients use the same address with `/v1` and the token as the API key; each Letta agent is a model.",
    },
    {
      q: "Can I add more agents or change an agent's model?",
      a: "Yes, from the Letta Agent SDK, which creates agents and sets their model on the App Server. New agents show up as models in the chat app. The template makes the first agent only on the very first start.",
    },
    {
      q: "Where are my agents' memories kept?",
      a: "On the letta service's volume, in `/root/.letta`: every agent, its memory files and its message history. The chat app keeps its own chats and users in PostgreSQL. Agents can also run shell commands and write files in the letta container's `/workspace`, which starts empty after each deploy.",
    },
  ],
  license: "Apache-2.0",
  pairsWith: ["litellm", "open-webui", "n8n"],
};

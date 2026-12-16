import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["hermes-agent", "nous-research", "ai-agent", "llm", "ai", "self-improving"],
  website: "https://hermes-agent.nousresearch.com",
  repository: "https://github.com/NousResearch/hermes-agent",
  docs: "https://hermes-agent.nousresearch.com/docs/user-guide/docker",
  author: "getployz",
  primaryKeyword: "hermes agent docker",
  secondaryKeywords: [
    "hermes agent docker",
    "hermes agent docker compose",
    "hermes agent hosting",
    "deploy hermes agent",
    "self host hermes agent",
  ],
  title: "Self-host Hermes Agent with Docker on your own server",
  summary: "Run Hermes Agent, Nous Research's open-source AI agent that learns your skills, from its official Docker image on a server you rent, with memory on a volume.",
  about: "Hermes Agent is an open-source personal AI agent from Nous Research. You give it tasks in a chat, and it works through them with tools: a terminal, files, web search and browsing, scheduled routines and the apps you connect. It writes what it learns into skills and memory, so it gets better at your recurring work over time.\n\nRunning it on your own server keeps it working while your laptop sleeps, and keeps your chats, memory and skills on a disk you own instead of a hosted agent's. You bring the model: OpenRouter, OpenAI, Anthropic, Nous Portal, or an open model on your own servers through the Ollama or LiteLLM templates.\n\nThis template runs the official `nousresearch/hermes-agent` image as a gateway that serves the Hermes web app on your address, signed in with a username and password. Its config, chats, memory and skills live on a volume.",
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Model calls are billed by your model provider.",
  },
  firstSteps: [
    "Open your Hermes Agent address, shown on the service in the dashboard. It opens Hermes's sign-in page.",
    "Sign in with the username `admin` and the **Web app password** you chose when you installed the template.",
    "Under **Let's set up your agent**, connect a model: **Nous Portal**, **Other providers**, or **I have an API key** for OpenRouter, OpenAI, Anthropic and others. If you entered a provider key at install, Hermes uses it already.",
    "Type a task in **Message Hermes**, such as \"summarize the top story on Hacker News\", and watch it use its tools.",
  ],
  faqs: [
    {
      q: "Is self-hosted Hermes Agent free?",
      a: "Yes. Hermes Agent is open source under the MIT license, so you pay for the server and for the model calls your provider bills you. An open model on your own servers through the Ollama template costs nothing per message.",
    },
    {
      q: "Hermes Agent or OpenClaw: which should I pick?",
      a: "Both are open-source personal AI agents that work through tasks with a terminal, files, a browser and scheduled jobs, run on your own server and use the model you choose. Hermes Agent, from Nous Research, centres on learning: it writes what it works out into skills and memory and gets better at your recurring work, and you use it from its own web app with a username and password. [OpenClaw](/templates/openclaw) started as a chat-app assistant and reaches you on Telegram, WhatsApp, Discord and more, with a Control UI that Ployz keeps behind your Ployz login. You can run both side by side on the same Ollama or LiteLLM.",
    },
    {
      q: "How is this different from running the Hermes Agent Docker image or Docker Compose myself?",
      a: "It runs the same official image with the same `gateway run` command and the same `/opt/data` volume. The template also turns on the web app on your address with HTTPS, sets up its sign-in, and keeps the data on a volume with hourly snapshots, so you don't run `hermes setup` in a terminal or edit `config.yaml` by hand.",
    },
    {
      q: "Who can open my Hermes Agent?",
      a: "Anyone who knows the address reaches its sign-in page, and only the `admin` username with your **Web app password** gets past it. Hermes has one owner: everyone who signs in acts as you, with the same chats, memory, tools and terminal. Give each person their own install. To change the password, set a new `HERMES_DASHBOARD_BASIC_AUTH_PASSWORD` under the service's Variables and deploy.",
    },
    {
      q: "How do I add or change my model provider key?",
      a: "Connect one on the setup screen or under **Settings**, then **Providers & Keys**; Hermes saves it in `.env` on the volume. A key you entered at install is a variable on the service, such as `OPENROUTER_API_KEY`, that Hermes uses until you save a key for the same provider in the app. After that the saved key wins, so change or remove it in **Providers & Keys**.",
    },
    {
      q: "Can Hermes Agent use Ollama or LiteLLM?",
      a: "Yes. Hermes needs a model with at least 64K tokens of context. Add the Ollama template to the same project with a model that has it, such as `llama3.2:3b`, and give the ollama service a variable `OLLAMA_CONTEXT_LENGTH` set to `65536`. Then give the hermes-agent service the variables `OPENAI_BASE_URL` set to `${{ ollama.OLLAMA_BASE_URL }}/v1` and `OPENAI_API_KEY` set to any text, such as `ollama`, and deploy. Your Ollama models show up under **OpenAI API** in the model menu below the message box. For LiteLLM, set `OPENAI_BASE_URL` to `http://${{ litellm.PLOYZ_PRIVATE_DOMAIN }}:4000/v1` and `OPENAI_API_KEY` to a LiteLLM virtual key. On CPU, small models take minutes per task; a hosted provider is much faster.",
    },
    {
      q: "Where are my chats, memory and skills kept?",
      a: "On the service's volume, mounted at `/opt/data`: `config.yaml`, the provider keys you add in the app, chats in `state.db`, `memories/`, `skills/`, routines and logs. They survive restarts, redeploys and image updates, and Ployz snapshots the volume every hour.",
    },
    {
      q: "Can I talk to it from Telegram, Discord or Slack?",
      a: "Yes. The gateway that serves the web app is the same one that connects messaging platforms. Set one up under **Connections**, then **Messaging** in the app, or add the platform's variables to the service and deploy, such as `TELEGRAM_BOT_TOKEN` with `TELEGRAM_ALLOWED_USERS` for the Telegram user IDs allowed to talk to it.",
    },
  ],
  license: "MIT",
  verified: "2026-12-10",
  pairsWith: [
    "ollama",
    "litellm",
    "open-webui",
  ],
};

import { config, hex, input, inputRef, service, template, volume } from "../../src/helpers.ts";

const managed = config(
  "config",
  [{
    name: "config.yaml",
    content: "webapp:\n  enabled: true\n  host: 0.0.0.0\n  port: 9120\n  public_url: \"${HERMES_PUBLIC_URL}\"\n",
  }],
  [{ service: "hermes-agent", path: "/etc/hermes" }],
);

const app = service("hermes-agent", {
  image: "nousresearch/hermes-agent:v1.0.0",
  template: { id: "hermes-agent", version: 3 },
  startCommand: ["gateway", "run"],
  healthcheck: { path: "/api/status", port: 9120, timeoutSeconds: 300 },
  public: { port: 9120 },
  env: {
    HERMES_PUBLIC_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    HERMES_DASHBOARD_BASIC_AUTH_USERNAME: "admin",
    HERMES_DASHBOARD_BASIC_AUTH_PASSWORD: inputRef("WEBAPP_PASSWORD"),
    HERMES_DASHBOARD_BASIC_AUTH_SECRET: hex(32),
    OPENROUTER_API_KEY: inputRef("OPENROUTER_API_KEY"),
    OPENAI_API_KEY: inputRef("OPENAI_API_KEY"),
    ANTHROPIC_API_KEY: inputRef("ANTHROPIC_API_KEY"),
  },
});

export default template({
  id: "hermes-agent",
  version: 3,
  requires: ["healthcheck_port"],
  appVersion: "1.0",
  name: "Hermes Agent",
  description: "Nous Research's open-source AI agent that learns skills and remembers you, with its web app on your own server.",
  category: "ai",
  icon: "hermes-agent",
  inputs: [
    input.secret("WEBAPP_PASSWORD", {
      label: "Web app password",
      hint: "You sign in to the Hermes web app as admin with this password.",
      minLength: 12,
    }),
    input.secret("OPENROUTER_API_KEY", {
      label: "OpenRouter API key",
      hint: "Optional. You can connect a provider in the app instead.",
      required: false,
    }),
    input.secret("OPENAI_API_KEY", {
      label: "OpenAI API key",
      hint: "Optional. You can connect a provider in the app instead.",
      required: false,
    }),
    input.secret("ANTHROPIC_API_KEY", {
      label: "Anthropic API key",
      hint: "Optional. You can connect a provider in the app instead.",
      required: false,
    }),
  ],
  services: [app],
  volumes: [volume("hermes-agent-data", [{ service: "hermes-agent", path: "/opt/data" }], { sizeGb: 10 })],
  configs: [managed],
});

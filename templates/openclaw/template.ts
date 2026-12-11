import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["openclaw", "clawdbot", "moltbot", "ai-agent", "ai-assistant", "llm", "ai"],
  website: "https://openclaw.ai",
  repository: "https://github.com/openclaw/openclaw",
  docs: "https://docs.openclaw.ai/install/docker",
  author: "getployz",
  primaryKeyword: "openclaw docker",
  secondaryKeywords: [
    "openclaw docker",
    "openclaw docker compose",
    "openclaw hosting",
    "deploy openclaw",
    "self host openclaw",
  ],
  title: "Self-host OpenClaw with Docker on your own server",
  summary: "Run OpenClaw, the open-source AI agent once called Clawdbot and Moltbot, from its official Docker image on your server, with its Control UI behind a login.",
  about: "OpenClaw is an open-source personal AI agent, formerly called Clawdbot and then Moltbot. You chat with it in its web Control UI or from Telegram, WhatsApp, Discord and other apps, and it does the work with tools: a shell, files, a browser, scheduled jobs and the services you connect. It keeps its memory and workspace as files, so it remembers you between chats.\n\nRunning it on a server you rent keeps it answering while your laptop is closed, and keeps your chats, memory and keys on a disk you own instead of a hosted agent's. You bring the model: OpenAI, Anthropic, OpenRouter, Google and others, or an open model on your own servers through the Ollama or LiteLLM templates.\n\nThis template runs the official `ghcr.io/openclaw/openclaw` image as a gateway on your address. Its Control UI is an admin surface that runs commands on the server, so nobody reaches it without the Ployz login: OpenClaw signs you in from your Ployz account and approves your browser itself, with no token to paste and no pairing command to run. Its config, workspace and memory live on a volume.",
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
    "Open your OpenClaw address, shown on the service in the dashboard.",
    "Choose **Continue with Ployz**. OpenClaw signs you in from your Ployz account and opens its **Models** settings, with no token to paste.",
    "Connect a provider, such as OpenAI, Anthropic or OpenRouter, with your API key, or **Find local models** for Ollama. OpenClaw tests the model, then offers a first step.",
    "Choose **Talk to my agent** and send a message, such as \"what can you do on this server?\".",
  ],
  faqs: [
    {
      q: "Is self-hosted OpenClaw free?",
      a: "Yes. OpenClaw is open source under the MIT license, so you pay for the server and for the model calls your provider bills you. An open model on your own servers through the Ollama template costs nothing per message.",
    },
    {
      q: "OpenClaw or Hermes Agent: which should I pick?",
      a: "Both are open-source personal AI agents that work through tasks with a shell, files, a browser and scheduled jobs, run on your own server and use the model you choose. OpenClaw started as a chat-app assistant and reaches you on Telegram, WhatsApp, Discord and other apps as well as its Control UI. [Hermes Agent](/templates/hermes-agent), from Nous Research, centres on learning: it writes what it works out into skills and memory, and you use it from its own web app. You can run both side by side on the same Ollama or LiteLLM.",
    },
    {
      q: "How is this different from the OpenClaw Docker or Docker Compose setup?",
      a: "It runs the same official image and the same `gateway` command as upstream's `docker-compose.yml`, with the state directory on a volume. Upstream's setup script then asks you to keep the gateway on localhost and approve each browser with `openclaw devices approve` in a terminal. Here the gateway sits behind the Ployz login with HTTPS on your address, and it approves your browser itself, so you never paste a gateway token or open a terminal.",
    },
    {
      q: "Who can open my OpenClaw?",
      a: "Only people in your Ployz organization, after **Continue with Ployz**. Everyone else gets the Ployz sign-in page, never OpenClaw. Everyone who gets in is a full admin of the agent, with its chats, memory, tools and shell. A second install doesn't separate people: every member of your organization can sign in to every install, so only use it in an organization of people you'd hand a shell on the server. OpenClaw trusts the signed-in email that Ployz passes it, and any other service on your servers could send that header to its private address, so only run it next to services you trust. Its logs show a security warning about this at start; it's expected.",
    },
    {
      q: "How do I add or change my model provider key?",
      a: "Open **Settings**, then **Models**, and connect a provider with its API key; OpenClaw saves it on the volume. A key you entered at install is a variable on the service, such as `OPENAI_API_KEY`. To change one of those, edit the variable under the service's Variables and deploy.",
    },
    {
      q: "Can OpenClaw use Ollama or LiteLLM?",
      a: "Yes. Add the Ollama template to the same environment with a model that supports tools, such as `qwen3:1.7b`. In OpenClaw, open **Settings**, then **Models**, choose **Find local models**, then **Choose connection** under Ollama and **Local only**, and enter `http://ollama:11434`, the service's name without `.internal`, so OpenClaw treats it as a local server that needs no key. For the LiteLLM template, connect the **LiteLLM** provider with `http://litellm:4000` and a LiteLLM virtual key. OpenClaw asks local models for a long context, so give the Server at least 8 GB of memory. On CPU a small model takes a minute or more per answer and sometimes replies in raw JSON instead of using its tools; a hosted provider or a larger model works much better.",
    },
    {
      q: "How do I talk to OpenClaw from Telegram?",
      a: "Create a bot with **@BotFather** in Telegram and copy its token. In OpenClaw, open **Settings**, then **Channels**, choose **Set up Telegram**, paste the token and keep the DM policy at **Pairing**. Send your bot a message: it answers with a pairing code, and the request shows up under **Channels** for you to approve. After that the bot talks to you as your agent. WhatsApp links with a QR code from the same page, and Discord and Slack take a bot token. These connections go out from your server, so they work behind the Ployz login.",
    },
    {
      q: "Can I use my own domain for OpenClaw?",
      a: "Yes: pick it under **Public domain** when you install the template, so it gets the Ployz login from the start. OpenClaw accepts its Control UI from one address only, the service's first domain when it starts, so a domain added later must also have the Ployz login with the user header `X-OpenClaw-User`, and after a deploy the old address stops connecting.",
    },
    {
      q: "Where are my chats, memory and workspace kept?",
      a: "On the service's volume, mounted at `/home/node/.openclaw`: `openclaw.json`, saved provider keys, chats and sessions, the agent's workspace and memory files, and logs. They survive restarts, redeploys and image updates, and Ployz snapshots the volume every hour.",
    },
    {
      q: "Is it safe to self-host OpenClaw?",
      a: "Only when strangers can't reach it, which is why this template keeps it behind a login. The Control UI runs commands, reads files and changes config on your server, and exposed gateways were found and hijacked in bulk in early 2026. OpenClaw's own docs say never to expose it publicly. The Ployz login keeps the whole address private to your organization, while OpenClaw's outbound connections to Telegram, WhatsApp and model providers work as usual.",
    },
  ],
  license: "MIT",
  verified: "2026-12-11",
  pairsWith: [
    "ollama",
    "litellm",
    "hermes-agent",
  ],
};

import { config, input, inputRef, service, template, volume } from "../../src/helpers.ts";

const seed = config(
  "config",
  [{
    name: "openclaw.json",
    content: `${JSON.stringify({
      gateway: {
        mode: "local",
        publicOrigin: "${OPENCLAW_PUBLIC_ORIGIN}",
        trustedProxies: ["10.210.0.0/16", "fdcd::/16"],
        auth: {
          mode: "trusted-proxy",
          trustedProxy: {
            userHeader: "x-openclaw-user",
            deviceAutoApprove: {
              enabled: true,
              scopes: ["operator.admin", "operator.read", "operator.write", "operator.approvals", "operator.questions", "operator.pairing"],
            },
          },
        },
      },
    }, null, 2)}\n`,
  }],
  [{ service: "openclaw", path: "/etc/openclaw" }],
);

const app = service("openclaw", {
  image: "ghcr.io/openclaw/openclaw:2026.12.7",
  template: { id: "openclaw", version: 1 },
  startCommand: [
    "sh",
    "-c",
    "[ -f /home/node/.openclaw/openclaw.json ] || cp /etc/openclaw/openclaw.json /home/node/.openclaw/openclaw.json; exec node openclaw.mjs gateway --bind lan --port 18789",
  ],
  replaceEntrypoint: false,
  healthcheck: { path: "/healthz", timeoutSeconds: 300 },
  public: { port: 18789, login: { userHeader: "X-OpenClaw-User" } },
  env: {
    OPENCLAW_PUBLIC_ORIGIN: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    OPENAI_API_KEY: inputRef("OPENAI_API_KEY"),
    ANTHROPIC_API_KEY: inputRef("ANTHROPIC_API_KEY"),
    OPENROUTER_API_KEY: inputRef("OPENROUTER_API_KEY"),
  },
});

export default template({
  id: "openclaw",
  version: 1,
  appVersion: "2026.12",
  name: "OpenClaw",
  description: "The open-source personal AI agent, formerly Clawdbot and Moltbot, with its Control UI behind the Ployz login.",
  category: "ai",
  icon: "openclaw",
  requires: ["login"],
  inputs: [
    input.secret("OPENAI_API_KEY", {
      label: "OpenAI API key",
      hint: "Optional. You can connect a provider in OpenClaw instead.",
      required: false,
    }),
    input.secret("ANTHROPIC_API_KEY", {
      label: "Anthropic API key",
      hint: "Optional. You can connect a provider in OpenClaw instead.",
      required: false,
    }),
    input.secret("OPENROUTER_API_KEY", {
      label: "OpenRouter API key",
      hint: "Optional. You can connect a provider in OpenClaw instead.",
      required: false,
    }),
  ],
  services: [app],
  volumes: [volume("openclaw-data", [{ service: "openclaw", path: "/home/node/.openclaw" }], { sizeGb: 10 })],
  configs: [seed],
});

import type { TemplateMeta } from "../../src/meta.ts";
import { group, hex, input, inputRef, ollama, postgres, ref, service, template } from "../../src/helpers.ts";
import { searxngService } from "../searxng/searxng.ts";

const version = 1;
const chatModel = inputRef("CHAT_MODEL");

const db = postgres("postgres", { database: "khoj", vectorchord: true });
const llm = ollama("ollama", { models: chatModel, sizeGb: 10 });
const search = searxngService("searxng", { access: "internal", configKey: "searxng-config" });

const sandbox = service("sandbox", {
  image: "ghcr.io/khoj-ai/terrarium:latest",
  healthcheck: { path: "/health", port: 8080, timeoutSeconds: 120 },
  env: {
    TERRARIUM_URL: { value: "http://${{ PLOYZ_PRIVATE_DOMAIN }}:8080", exported: true },
  },
});

const waitForModel = `import json, os, time, urllib.request
url = os.environ["OPENAI_BASE_URL"].rstrip("/") + "/models"
model = os.environ["KHOJ_DEFAULT_CHAT_MODEL"]
for _ in range(1800):
    try:
        if model in [m["id"] for m in json.load(urllib.request.urlopen(url, timeout=5))["data"]]:
            break
    except Exception:
        pass
    print(f"Waiting for Ollama to download {model}", flush=True)
    time.sleep(10)`;

const app = service("khoj", {
  image: "ghcr.io/khoj-ai/khoj:2.0.0-beta.28",
  template: { id: "khoj", version },
  replaceEntrypoint: true,
  startCommand: [
    "sh",
    "-c",
    `python3 -c '${waitForModel}' && exec python3 src/khoj/main.py --host=0.0.0.0 --port=42110 --anonymous-mode --non-interactive`,
  ],
  healthcheck: { path: "/api/health", port: 42110, timeoutSeconds: 1800 },
  public: {
    port: 42110,
    login: true,
    appAuthOff: "Khoj runs in anonymous mode, its single-user mode with no sign-in: whoever opens it reads your notes and chats, so the Ployz login is what keeps it yours.",
  },
  env: {
    POSTGRES_HOST: db.env.PGHOST,
    POSTGRES_PORT: db.env.PGPORT,
    POSTGRES_USER: db.env.PGUSER,
    POSTGRES_PASSWORD: db.env.PGPASSWORD,
    POSTGRES_DB: db.env.PGDATABASE,
    KHOJ_DJANGO_SECRET_KEY: hex(32),
    KHOJ_ADMIN_EMAIL: inputRef("ADMIN_EMAIL"),
    KHOJ_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
    KHOJ_DOMAIN: "${{ PLOYZ_PUBLIC_DOMAIN }}",
    FORWARDED_ALLOW_IPS: "*",
    KHOJ_TELEMETRY_DISABLE: "True",
    OPENAI_BASE_URL: `${llm.env.OLLAMA_BASE_URL}/v1/`,
    KHOJ_DEFAULT_CHAT_MODEL: chatModel,
    KHOJ_SEARXNG_URL: ref("searxng", "SEARXNG_URL"),
    KHOJ_TERRARIUM_URL: ref("sandbox", "TERRARIUM_URL"),
  },
});

export default template({
  id: "khoj",
  version,
  requires: ["login", "healthcheck_port", "long_healthcheck"],
  appVersion: "2.0",
  name: "Khoj",
  description: "An AI second brain: chat with your notes and documents, search the web and run research, with Ollama models on your server, behind your Ployz login.",
  category: "ai",
  icon: "khoj",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "Your sign-in for Khoj's admin panel at /server/admin, where you add models and API keys. Khoj itself opens without a sign-in, behind your Ployz login.",
      required: true,
      format: "email",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "The admin panel's password. At least 8 characters; Khoj reads it only on the first start.",
      minLength: 8,
    }),
    input.string("CHAT_MODEL", {
      label: "Chat model",
      hint: "The Ollama model Khoj chats with, downloaded before Khoj's first start. Give it with its tag, such as qwen2.5:1.5b or llama3.2:latest.",
      required: true,
      default: "qwen2.5:1.5b",
      pattern: "[A-Za-z0-9._/-]+:[A-Za-z0-9._-]+",
    }),
  ],
  services: [app, db.service, llm.service, search.service, sandbox],
  volumes: [...db.volumes, ...llm.volumes],
  configs: search.configs,
  groups: [group("Khoj", ["khoj", "postgres", "ollama", "searxng", "sandbox"])],
});

export const meta: TemplateMeta = {
  tags: ["khoj", "second-brain", "ai", "llm", "ollama", "notes", "rag", "research", "obsidian"],
  website: "https://khoj.dev",
  repository: "https://github.com/khoj-ai/khoj",
  docs: "https://docs.khoj.dev",
  author: "getployz",
  verified: "2026-12-18",
  primaryKeyword: "khoj self hosted",
  secondaryKeywords: ["khoj docker", "khoj ai", "self hosted second brain", "khoj ollama", "ai second brain"],
  title: "Self-host Khoj, the AI second brain, on your own server",
  summary: "Run Khoj with Ollama, web search and a code sandbox: chat with your notes and documents and research the web, privately, behind your Ployz login.",
  about: "Khoj is an open-source AI second brain. You chat with it like ChatGPT, and it answers from your own notes and documents (PDFs, Markdown, Word files, org-mode and plain text) as well as from the web, with sources. It also has research mode for longer multi-step answers, custom agents with their own instructions, scheduled automations that send you a digest or report, and plugins for Obsidian, Emacs and the desktop.\n\nThis template runs Khoj in its single-user mode behind your Ployz login, on PostgreSQL with pgvector for your indexed documents, with Ollama for a local chat model, a private SearXNG for web search, and Khoj's Terrarium sandbox for running code. It answers with a local model as soon as it starts, with no API key, and the admin panel lets you add OpenAI, Anthropic or Gemini later.",
  minServer: {
    cpus: 4,
    memoryGb: 8,
    diskGb: 60,
  },
  monthlyCost: {
    usd: 14,
    note: "A Netcup VPS 1000 (4 vCPU, 8 GB memory, 128 GB disk) is €12.18 a month before VAT on a 12-month term, as listed on 17 December 2026. It runs local models up to about 3B parameters on CPU; models from an API provider need no more server.",
  },
  firstSteps: [
    "Open your Khoj address, shown on the khoj service in the dashboard, and choose **Continue with Ployz**. Khoj opens straight on its chat, with no sign-in of its own.",
    "Send your first message. Khoj answers with Ollama's `qwen2.5:1.5b`, which it waits to download before its first start, so the deploy takes a few minutes and a first answer on a CPU server can take a minute.",
    "Give Khoj your documents: open **Search**, choose **Add Documents** and upload PDFs, Markdown, Word or text files. Then ask about them in a new chat, starting the message with `/notes` to make Khoj answer only from your documents; the answer lists the file as its source.",
    "To use a stronger model, open `/server/admin` on your Khoj address and sign in with the admin email and password you entered at install. Add an OpenAI, Anthropic or Gemini key under **Ai model apis**, add its models under **Chat models**, then pick one in Khoj's **Settings**.",
  ],
  faqs: [
    {
      q: "Is self-hosted Khoj free?",
      a: "Yes. Khoj is open source under the AGPL-3.0, so you pay only for the server. Local models on Ollama cost nothing per message; an API you add, such as OpenAI, Anthropic or Gemini, bills you as usual.",
    },
    {
      q: "Who can open my Khoj?",
      a: "Only members of your Ployz organization: Khoj sits behind the Ployz login, and **Continue with Ployz** lets you in. Khoj itself runs in its single-user mode, so everyone who gets past the login shares the same notes, chats and agents. Give Khoj to yourself or a small team that may see each other's documents.",
    },
    {
      q: "What's the admin panel for, and where is it?",
      a: "At `/server/admin` on your Khoj address, behind the same Ployz login. Sign in with the admin email and password you entered at install. There you add model providers and API keys (**Ai model apis**), chat models, speech and image models, and server settings. Khoj reads the admin password only on its first start; change it later in the admin panel under **Users**.",
    },
    {
      q: "How do I add OpenAI, Anthropic or Gemini?",
      a: "In the admin panel, add an entry under **Ai model apis** with the provider's API key, then add each model you want under **Chat models**, pointing at that API and with the provider's model type. Khoj lists every chat model in **Settings** → **Models**, where you pick the one your chats use.",
    },
    {
      q: "Which local models can I run?",
      a: "Any model in the [Ollama library](https://ollama.com/library) that fits your server's memory; on a CPU server, models up to about 3B parameters answer at a readable speed. Add its full name with its tag, such as `llama3.2:latest`, to `PULL_MODELS` on the ollama service and set `KHOJ_DEFAULT_CHAT_MODEL` on the khoj service to the same name, then deploy both changes together. Khoj waits for the download, adds every model Ollama has to its chat models, and makes that one the default; pick another any time in **Settings**.",
    },
    {
      q: "Can Khoj search the web and run code?",
      a: "Yes. A private SearXNG service in the template searches the web when you ask about current events or type `/online`, and Khoj's Terrarium sandbox runs Python when you type `/code` or a question needs a calculation or chart. Neither has a public address, and the sandbox keeps nothing between runs.",
    },
    {
      q: "Where are my notes and chats kept?",
      a: "In the PostgreSQL service: your indexed documents and their embeddings (with pgvector), chats, agents, automations and settings. Ollama keeps its models on its own volume. The khoj service keeps nothing on disk; it downloads its small search and ranking models from Hugging Face each time it starts.",
    },
  ],
  license: "AGPL-3.0-or-later",
  pairsWith: ["ollama", "searxng", "open-webui"],
};

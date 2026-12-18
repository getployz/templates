import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["open-webui", "chatgpt-alternative", "llm", "ai", "ollama", "chat"],
  website: "https://openwebui.com",
  repository: "https://github.com/open-webui/open-webui",
  docs: "https://docs.openwebui.com",
  author: "getployz",
  primaryKeyword: "self hosted open webui",
  secondaryKeywords: [
    "open webui hosting",
    "open webui docker",
    "self hosted chatgpt",
    "private ai chat",
    "open webui ollama",
  ],
  title: "Self-host Open WebUI with Ollama on your own server",
  summary: "Run Open WebUI, a private ChatGPT-style app, with Ollama models on a server you rent. Your team signs in with Ployz; chats stay on your server.",
  about: "Open WebUI is a chat app for large language models that looks and works like ChatGPT: conversations, file uploads with search over your documents, prompts, and per-user history.\n\nIt suits a person or team that wants a private AI chat without a per-seat bill. This template runs Open WebUI with Ollama for open models such as Gemma, Llama and Qwen, PostgreSQL for chats and document search, Redis, and S3 storage for uploads. It sits behind your Ployz login, so every member of your organization signs in as themselves, and you can add OpenAI or any OpenAI-compatible API next to the local models.",
  replaces: [
    {
      name: "ChatGPT Business",
      url: "https://openai.com/business/pricing/",
      price: "$20 per seat a month, billed yearly",
    },
  ],
  minServer: {
    cpus: 4,
    memoryGb: 8,
    diskGb: 60,
  },
  monthlyCost: {
    usd: 14,
    note: "A Netcup VPS 1000 (4 vCPU, 8 GB memory, 128 GB disk) is €12.18 a month before VAT on a 12-month term, as listed on 17 December 2026. Hetzner's CX33 (€8.99) is cheaper when it's in stock; on 17 December it was listed as not available. It runs models up to about 3B parameters on CPU.",
  },
  firstSteps: [
    "Open your Open WebUI address, shown on the open-webui service in the dashboard, and choose **Continue with Ployz**.",
    "Open WebUI signs you in with your Ployz email. The first person in becomes its admin; everyone else in your organization gets a normal account the first time they open it.",
    "Pick a model at the top of a new chat, such as `gemma3:1b`, which Ollama downloads after it starts, and send your first message.",
    "To add a bigger model, open **Admin Panel**, then **Settings**, then **Models**, and pull it from Ollama. To add OpenAI or another API, use **Connections** there.",
  ],
  faqs: [
    {
      q: "Is self-hosted Open WebUI free?",
      a: "Yes. You pay for the server. Local models on Ollama cost nothing per message; an API you connect, such as OpenAI, bills you as usual.",
    },
    {
      q: "Who can open my Open WebUI?",
      a: "Only members of your Ployz organization. The address asks for your Ployz login, and Open WebUI trusts it to know who you are, so its own password sign-in is off. Open WebUI trusts the `X-Webauth-Email` header that Ployz sends. Every service on your servers can reach Open WebUI's private address and send that header itself, so run only services you trust on the same servers.",
    },
    {
      q: "Which models can I run?",
      a: "Any model in the [Ollama library](https://ollama.com/library) that fits your server's memory. On a CPU server, models up to about 3B parameters answer at a readable speed. The template downloads the models you name in **Models to download** at install; pull more from **Admin Panel**, then **Settings**, then **Models**.",
    },
    {
      q: "Can I use OpenAI, Anthropic or another API too?",
      a: "Yes. Add the API's key under **Admin Panel**, then **Settings**, then **Connections**. Its models show next to your Ollama models.",
    },
    {
      q: "Where are my chats and files kept?",
      a: "Chats, users, settings and document search live in PostgreSQL. Uploaded files go to the S3 store in the template, and Ollama keeps its models on its own volume. Nothing leaves your servers unless you connect an outside API.",
    },
  ],
  license: "LicenseRef-Open-WebUI-License",
  licenseNote: "Open WebUI's license is BSD-3-Clause with a branding clause, so it isn't OSI open source: past 50 users in any 30 days you must keep the Open WebUI branding unless Open WebUI agrees otherwise in writing.",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 797,
    services: {
      "open-webui": 640,
      postgres: 55,
      redis: 5,
      s3: 23,
      ollama: 74,
    },
    diskMb: 784,
  },
  pairsWith: [
    "ollama",
    "n8n",
    "docling-serve",
    "kokoro-fastapi",
    "whisper-asr-webservice",
    "phoenix",
  ],
};

import { group, hex, input, inputRef, ollama, postgres, redis, rustfs, service, template } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "openwebui" });
const cache = redis("redis");
const s3 = rustfs("s3", { sizeGb: 5, buckets: "open-webui" });
const llm = ollama("ollama", { models: inputRef("MODELS"), sizeGb: 10 });

const app = service("open-webui", {
  image: "ghcr.io/open-webui/open-webui:0.14",
  template: { id: "open-webui", version: 7 },
  healthcheck: { path: "/health/db", port: 8080, timeoutSeconds: 300 },
  public: { port: 8080, login: { userHeader: "X-Webauth-Email" } },
  env: {
    WEBUI_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    WEBUI_SECRET_KEY: hex(32),
    WEBUI_AUTH_TRUSTED_EMAIL_HEADER: "X-Webauth-Email",
    ENABLE_LOGIN_FORM: "false",
    DEFAULT_USER_ROLE: "user",
    DATABASE_URL: db.env.DATABASE_URL,
    VECTOR_DB: "pgvector",
    PGVECTOR_DB_URL: db.env.DATABASE_URL,
    REDIS_URL: cache.env.REDIS_URL,
    WEBSOCKET_MANAGER: "redis",
    ENABLE_WEBSOCKET_SUPPORT: "true",
    STORAGE_PROVIDER: "s3",
    S3_ENDPOINT_URL: s3.env.S3_ENDPOINT,
    S3_REGION_NAME: s3.env.S3_REGION,
    S3_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    S3_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    S3_BUCKET_NAME: "open-webui",
    S3_ADDRESSING_STYLE: "path",
    OLLAMA_BASE_URL: llm.env.OLLAMA_BASE_URL,
    DEFAULT_MODEL_PARAMS: JSON.stringify({ function_calling: "legacy" }),
  },
});

export default template({
  id: "open-webui",
  version: 7,
  requires: ["login", "healthcheck_port"],
  appVersion: "0.14",
  name: "Open WebUI",
  description: "A private ChatGPT-style chat app with Ollama models, behind your Ployz login.",
  category: "ai",
  icon: "open-webui",
  inputs: [
    input.string("MODELS", {
      label: "Models to download",
      hint: "Space-separated Ollama model names, such as gemma3:1b llama3.2:3b. Ollama downloads them when it starts; pull more later from Open WebUI.",
      default: "gemma3:1b",
    }),
  ],
  services: [app, db.service, cache.service, s3.service, llm.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes, ...llm.volumes],
  groups: [group("Open WebUI", ["open-webui", "postgres", "redis", "s3", "ollama"])],
});

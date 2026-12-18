import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["librechat", "chatgpt-alternative", "llm", "ai", "ollama", "chat", "rag"],
  website: "https://www.librechat.ai",
  repository: "https://github.com/danny-avila/LibreChat",
  docs: "https://www.librechat.ai/docs",
  author: "getployz",
  primaryKeyword: "librechat self hosted",
  secondaryKeywords: [
    "librechat docker",
    "self hosted chatgpt",
    "librechat ollama",
    "librechat rag",
    "open source chatgpt clone",
  ],
  title: "Self-host LibreChat with Ollama on your own server",
  summary: "Run LibreChat, an open-source ChatGPT-style app for every model provider, with Ollama, chat search and file search on a server you rent.",
  about: "LibreChat is an open-source chat app that looks and works like ChatGPT and talks to almost every model provider: OpenAI, Anthropic, Google, Azure, Bedrock, OpenRouter, Ollama and any OpenAI-compatible API, side by side in one place. It has agents with tools and MCP servers, file uploads you can ask questions about, conversation search, presets, shared links and per-user accounts.\n\nIt suits a person or team that wants one private chat app for many models without a per-seat bill. This template runs LibreChat on MongoDB with Meilisearch for searching your conversations, the LibreChat RAG API on PostgreSQL with pgvector for asking questions about uploaded files, Redis, and Ollama, so it answers with a local model such as Qwen as soon as it starts, with no API key.",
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
    "Open your LibreChat address, shown on the librechat service in the dashboard, and choose **Sign up**. The first account becomes LibreChat's admin, so create yours right after the deploy. LibreChat then opens its sign-in page. No email is set up, so there's no verification email to wait for: sign in with the email and password you just chose.",
    "Open the model menu at the top of a new chat, pick **Ollama** and `qwen2.5:1.5b`, which Ollama downloads after it starts, and send your first message.",
    "To ask about a document, choose **+** in the message box, then **More upload options** and **Upload for File Search**, pick the file, and ask a question about it.",
    "Once your team has signed up, turn sign-ups off: set `ALLOW_REGISTRATION` to `false` on the librechat service under Variables and deploy.",
  ],
  faqs: [
    {
      q: "Is self-hosted LibreChat free?",
      a: "Yes. LibreChat is open source under the MIT license, so you pay only for the server. Local models on Ollama cost nothing per message; an API you connect, such as OpenAI or Anthropic, bills you as usual.",
    },
    {
      q: "Who can open my LibreChat?",
      a: "Anyone with the address reaches LibreChat's own sign-in. LibreChat keeps its own accounts, so there's no Ployz login in front of it. Sign-ups are open at first so you can create your account; the first one becomes the admin. Once your team is in, set `ALLOW_REGISTRATION` to `false` on the librechat service and deploy, so nobody else can sign up and use your models.",
    },
    {
      q: "How do I add OpenAI, Anthropic or another provider?",
      a: "Set the provider's key as a Sealed variable on the librechat service, such as `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` or `GOOGLE_KEY`, and deploy; its models then show in the model menu for everyone. To let each person bring their own key instead, set the variable to `user_provided`. Other OpenAI-compatible APIs, such as OpenRouter or a LiteLLM template in the same project, go under `endpoints.custom` in the `librechat.yaml` config file, next to the Ollama entry.",
    },
    {
      q: "Which local models can I run?",
      a: "Any model in the [Ollama library](https://ollama.com/library) that fits your server's memory. On a CPU server, models up to about 3B parameters answer at a readable speed. Add a model's name to `PULL_MODELS` on the ollama service and deploy; Ollama downloads it, and LibreChat lists every model Ollama has. File search and agents call tools, so pick a model that supports tools in Ollama, such as `qwen2.5` or `llama3.2`; Gemma 3 answers chats but refuses tools.",
    },
    {
      q: "How does file search work?",
      a: "Files you upload for file search go to the RAG API service, which splits them into chunks, embeds them with the `nomic-embed-text` model on Ollama, and stores the vectors in PostgreSQL with pgvector. LibreChat then finds the parts that match your question and gives them to the model. Keep `nomic-embed-text` in Ollama's models, or file search stops working.",
    },
    {
      q: "Why don't password-reset emails arrive?",
      a: "The template doesn't set up email, so password reset is off and LibreChat skips email verification. To turn them on, add your SMTP server as `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USERNAME`, a Sealed `EMAIL_PASSWORD` and `EMAIL_FROM` on the librechat service, set `ALLOW_PASSWORD_RESET` to `true`, and deploy.",
    },
    {
      q: "Where are my chats and files kept?",
      a: "Accounts, conversations, presets and agents are in MongoDB, and Meilisearch keeps a search index of your messages. Uploaded files and generated images are on the librechat service's volumes, and file-search vectors are in PostgreSQL. Ollama keeps its models on its own volume. Nothing leaves your servers unless you connect an outside API.",
    },
  ],
  license: "MIT",
  verified: "2026-12-16",
  pairsWith: [
    "ollama",
    "litellm",
    "open-webui",
    "kokoro-fastapi",
    "whisper-asr-webservice",
  ],
};

import { config, group, hex, input, inputRef, meilisearch, mongodb, ollama, postgres, redis, ref, service, template, volume } from "../../src/helpers.ts";

const db = mongodb("mongodb");
const search = meilisearch("meilisearch", { sizeGb: 2 });
const cache = redis("redis");
const vectors = postgres("vectordb", { database: "rag", vectorchord: true });
const llm = ollama("ollama", { models: inputRef("MODELS"), sizeGb: 10 });

const rag = service("rag", {
  image: "ghcr.io/danny-avila/librechat-rag-api-dev-lite:v0.9.2",
  healthcheck: { path: "/health", port: 8000, timeoutSeconds: 120 },
  env: {
    RAG_PORT: "8000",
    DB_HOST: vectors.env.PGHOST,
    DB_PORT: vectors.env.PGPORT,
    POSTGRES_DB: vectors.env.PGDATABASE,
    POSTGRES_USER: vectors.env.PGUSER,
    POSTGRES_PASSWORD: vectors.env.PGPASSWORD,
    EMBEDDINGS_PROVIDER: "ollama",
    EMBEDDINGS_MODEL: "nomic-embed-text",
    OLLAMA_BASE_URL: llm.env.OLLAMA_BASE_URL,
    JWT_SECRET: { value: hex(32), exported: true },
    RAG_API_URL: { value: "http://${{ PLOYZ_PRIVATE_DOMAIN }}:8000", exported: true },
  },
});

const librechatConfig = config(
  "librechat-config",
  [
    {
      name: "librechat.yaml",
      content: [
        "version: 1.3.19",
        "cache: true",
        "endpoints:",
        "  custom:",
        "    - name: \"Ollama\"",
        "      apiKey: \"ollama\"",
        "      baseURL: \"${OLLAMA_BASE_URL}/v1\"",
        "      models:",
        "        default: [\"qwen2.5:1.5b\"]",
        "        fetch: true",
        "        userIdQuery: true",
        "      titleConvo: true",
        "      titleModel: \"current_model\"",
        "      modelDisplayLabel: \"Ollama\"",
        "",
      ].join("\n"),
    },
  ],
  [{ service: "librechat", path: "/etc/librechat" }],
);

const app = service("librechat", {
  image: "librechat/librechat:v0.8.9",
  template: { id: "librechat", version: 2 },
  healthcheck: { path: "/health", port: 3080, timeoutSeconds: 300 },
  public: { port: 3080 },
  env: {
    HOST: "0.0.0.0",
    DOMAIN_CLIENT: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    DOMAIN_SERVER: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    CONFIG_PATH: "/etc/librechat/librechat.yaml",
    MONGO_URI: `${db.env.MONGO_URL}/LibreChat?authSource=admin`,
    CREDS_KEY: hex(32),
    CREDS_IV: hex(16),
    JWT_SECRET: ref("rag", "JWT_SECRET"),
    JWT_REFRESH_SECRET: hex(32),
    ALLOW_REGISTRATION: "true",
    ALLOW_SOCIAL_LOGIN: "false",
    SEARCH: "true",
    MEILI_HOST: search.env.MEILI_URL,
    MEILI_MASTER_KEY: search.env.MEILI_MASTER_KEY,
    MEILI_NO_ANALYTICS: "true",
    USE_REDIS: "true",
    REDIS_URI: cache.env.REDIS_URL,
    RAG_API_URL: ref("rag", "RAG_API_URL"),
    OLLAMA_BASE_URL: llm.env.OLLAMA_BASE_URL,
  },
});

export default template({
  id: "librechat",
  version: 2,
  requires: ["healthcheck_port"],
  appVersion: "0.8",
  name: "LibreChat",
  description: "An open-source ChatGPT-style app for every model provider, with Ollama, conversation search and file search.",
  category: "ai",
  icon: "librechat",
  inputs: [
    input.string("MODELS", {
      label: "Models to download",
      hint: "Space-separated Ollama model names. Keep nomic-embed-text: file search embeds documents with it. Pull more later by editing PULL_MODELS on the ollama service.",
      default: "nomic-embed-text qwen2.5:1.5b",
    }),
  ],
  services: [app, rag, db.service, search.service, cache.service, vectors.service, llm.service],
  volumes: [
    volume("librechat-uploads", [{ service: "librechat", path: "/app/uploads" }]),
    volume("librechat-images", [{ service: "librechat", path: "/app/client/public/images" }], { sizeGb: 2 }),
    ...db.volumes,
    ...search.volumes,
    ...cache.volumes,
    ...vectors.volumes,
    ...llm.volumes,
  ],
  configs: [librechatConfig],
  groups: [group("LibreChat", ["librechat", "rag", "mongodb", "meilisearch", "redis", "vectordb", "ollama"])],
});

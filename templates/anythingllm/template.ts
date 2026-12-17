import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["anythingllm", "llm", "ai", "rag", "chat-with-documents", "local-models"],
  website: "https://anythingllm.com",
  repository: "https://github.com/Mintplex-Labs/anything-llm",
  docs: "https://docs.anythingllm.com",
  author: "getployz",
  primaryKeyword: "anythingllm self hosted",
  secondaryKeywords: [
    "self host anythingllm",
    "anythingllm docker",
    "private chatgpt for documents",
    "self hosted rag",
    "chat with your documents",
  ],
  title: "Self-host AnythingLLM on your own server",
  summary: "Run AnythingLLM on a server you rent: chat with your documents using a local model or your own API key, with your files kept on your server.",
  about: "AnythingLLM is an all-in-one AI workspace: upload documents or websites, and chat with them using any model, with answers that cite their sources. It also has AI agents, an embeddable chat widget and a developer API.\n\nIt suits you when you want a private ChatGPT for your team's files. This template runs AnythingLLM with its built-in model engine turned on, so you can download a small open model from the app and chat without any API key, or connect OpenAI, Anthropic, Ollama and 30 other providers instead. Documents, vectors and models stay on a volume on your server; with a hosted provider, your questions and the relevant document excerpts go to that provider.",
  replaces: [
    {
      name: "ChatGPT Business",
      url: "https://openai.com/business/pricing/",
      price: "$20 per seat a month, billed yearly",
    },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 14,
    note: "A Netcup VPS 1000 (4 vCPU, 8 GB memory, 128 GB disk) is €12.18 a month before VAT on a 12-month term, as listed on 17 December 2026. Hetzner's CX33 (€8.99) is cheaper when it's in stock; on 17 December it was listed as not available. It runs built-in models up to about 3B parameters on CPU; with an API provider instead, a 4 GB server is enough.",
  },
  firstSteps: [
    "Open your AnythingLLM address, shown on the service in the dashboard, right after the deploy, and choose **Get Started**.",
    "Pick the model. **Built-in** runs one on your server: download a small one such as Qwen3.5-0.8B from the table. Or pick a provider such as OpenAI or Anthropic and paste your API key.",
    "Choose who uses it. **My team** creates your admin account; **Just me** asks you to turn on a password. Set one either way and finish this step before anything else: the address is public, and until you do, anyone who opens it gets in. If you ever land in the app without signing in, set a password or turn on **My team** under **Settings**, then **Security**.",
    "In **My Workspace**, attach a document with the **+** in the chat box and ask it a question. The answer lists the document under **Sources**.",
  ],
  faqs: [
    {
      q: "Is self-hosted AnythingLLM free?",
      a: "Yes. AnythingLLM is open source under the MIT license, so you pay for the server. A built-in model costs nothing per message; an API provider such as OpenAI bills you as usual.",
    },
    {
      q: "Who can open my AnythingLLM?",
      a: "Anyone who knows the address reaches its sign-in page. AnythingLLM keeps its own accounts: the admin you create in **My team** mode, or the password you set in **Just me** mode. Until you set one during its setup, anyone who opens the address gets in, so do it right after the deploy. The developer API uses API keys you create in its settings, and a chat widget you publish answers anyone on the sites you allow.",
    },
    {
      q: "Do I need Ollama or a GPU?",
      a: "No. The built-in engine runs open models inside AnythingLLM on CPU. Qwen3.5-0.8B answered at about 4 tokens a second on 2 vCPUs, so more vCPUs give faster replies, and an 8 GB server fits models up to about 3B parameters. To use Ollama instead, add the Ollama template to the same project, give the anythingllm service a variable `OLLAMA_BASE_PATH` with the value `${{ ollama.OLLAMA_BASE_URL }}`, deploy, and pick **Ollama** under **Settings**, then **AI Providers**, then **LLM**.",
    },
    {
      q: "Where are my documents and settings kept?",
      a: "On the service's volume: uploaded documents, the vector database, downloaded models, chats and the provider settings you pick in the app. Ployz snapshots the volume every hour.",
    },
    {
      q: "Can I add more people?",
      a: "Yes, in **My team** mode. Open **Settings**, then **Admin**, then **Users** to add an account, or **Invites** for an invite link. In **Just me** mode you can switch to **My team** under **Settings**, then **Security**.",
    },
  ],
  license: "MIT",
  verified: "2026-12-10",
  pairsWith: [
    "ollama",
    "litellm",
  ],
};

import { group, hex, service, template, volume } from "../../src/helpers.ts";

const app = service("anythingllm", {
  image: "mintplexlabs/anythingllm:1.20",
  template: { id: "anythingllm", version: 1 },
  healthcheck: { path: "/api/ping", timeoutSeconds: 180 },
  public: { port: 3001 },
  startCommand: [
    "sh",
    "-c",
    "touch \"$STORAGE_DIR/.env\" && ln -sf \"$STORAGE_DIR/.env\" /app/server/.env && exec /bin/bash /usr/local/bin/docker-entrypoint.sh",
  ],
  replaceEntrypoint: true,
  env: {
    SERVER_PORT: "3001",
    STORAGE_DIR: "/app/server/storage",
    SIG_KEY: hex(32),
    SIG_SALT: hex(32),
    ENABLE_BUILT_IN_LLM: "true",
    ANYTHINGLLM_CHROMIUM_ARGS: "--no-sandbox,--disable-setuid-sandbox",
    DISABLE_TELEMETRY: "true",
  },
});

export default template({
  id: "anythingllm",
  version: 1,
  appVersion: "1.20",
  name: "AnythingLLM",
  description: "Chat with your documents using a built-in local model or your own AI provider.",
  category: "ai",
  icon: "anythingllm",
  services: [app],
  volumes: [volume("anythingllm-data", [{ service: "anythingllm", path: "/app/server/storage" }], { sizeGb: 20 })],
  groups: [group("AnythingLLM", ["anythingllm"])],
});

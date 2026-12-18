import { hex, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const appVersion = "4.11.0";

/**
 * Paperless-AI keeps its settings, accounts, SQLite databases, OCR and embedding models, backups and the built-in
 * archive's files under `/app/data`. Everything else, the archive and the AI provider included, is set in its setup
 * wizard, which opens for the first visitor, so no credential is an environment variable that would make the wizard ask
 * for a setup code from the logs.
 */
const app = service("paperless-ai", {
  image: `clusterzx/paperless-ai:${appVersion}`,
  template: { id: "paperless-ai", version },
  healthcheck: { path: "/health", port: 3000, timeoutSeconds: 120 },
  public: { port: 3000 },
  env: {
    JWT_SECRET: hex(32),
    TRUST_PROXY: "1",
  },
});

export default template({
  id: "paperless-ai",
  version,
  requires: ["healthcheck_port"],
  appVersion,
  name: "Paperless-AI",
  description: "AI tagging, titles, OCR and chat for Paperless-ngx: an LLM files every new document and answers questions about your archive.",
  category: "ai",
  icon: "paperless-ai",
  services: [app],
  volumes: [volume("paperless-ai-data", [{ service: "paperless-ai", path: "/app/data" }], { sizeGb: 10 })],
});

export const meta: TemplateMeta = {
  tags: ["paperless-ai", "paperless-ngx", "documents", "ocr", "llm", "ai", "rag", "dms", "ollama"],
  website: "https://clusterzx.github.io/paperless-ai/",
  repository: "https://github.com/clusterzx/paperless-ai",
  docs: "https://github.com/clusterzx/paperless-ai/tree/main/docs/guide",
  author: "getployz",
  license: "MIT",
  primaryKeyword: "paperless-ai docker",
  secondaryKeywords: [
    "paperless-ai self hosted",
    "paperless-ai docker compose",
    "paperless-ngx ai tagging",
    "paperless-ngx ollama",
    "paperless-ngx chatgpt",
    "deploy paperless-ai",
  ],
  title: "Self-host Paperless-AI: AI tagging and chat for Paperless-ngx",
  summary: "Run Paperless-AI on your own server: an LLM gives each Paperless-ngx document a title, tags, a correspondent and a type, and answers questions on your archive.",
  about:
    "Paperless-AI is the AI helper for Paperless-ngx. Each new document gets read by the language model you pick, OpenAI, Claude, a local Ollama or any OpenAI-compatible API, which writes a title and sets its tags, correspondent, document type, date and custom fields in Paperless-ngx, following rules you can set per tag or sender. *Ask your archive* answers questions such as \"how much did I pay for electricity last year?\" with links to the documents it used, and its own OCR rereads scans whose text layer is poor. Since version 4 it can also be the archive itself, with uploads, watch folders, email intake and libraries, for people who don't run Paperless-ngx.\n\nThis template runs the official `clusterzx/paperless-ai` image on an https address, with its data on a volume. You connect it to your Paperless-ngx and an AI provider in its setup wizard, the first time you open it, and nothing is processed until you finish it.",
  minServer: {
    cpus: 2,
    memoryGb: 2,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026, and runs Paperless-AI next to Paperless-ngx. Your AI provider bills you per document it reads, usually well under a cent with a small model.",
  },
  firstSteps: [
    "Once the deploy finishes, open the address shown on the paperless-ai service in the dashboard. Paperless-AI opens on its setup wizard.",
    "Create your administrator account with a username and a password of at least 8 characters. The wizard is open to anyone until you do, so finish this step right after the deploy.",
    "Choose **With Paperless-ngx**, enter your Paperless-ngx https address and an API token from Paperless-ngx (your profile menu → **My Profile** → **API Auth Token**), and click **Test connection**. Or choose **Built-in archive** to use Paperless-AI on its own.",
    "Pick your AI provider and model and click **Test AI connection**, choose what the AI may fill in, answer the questions on how titles and tags should look, and click **Finish setup**.",
    "Paperless-AI now works through your documents on its own. To see it right away, open a document under **Documents** and click **Analyse again**: the title, tags, correspondent and document type it writes show up in Paperless-ngx too, and **History** lists every change with an undo button.",
  ],
  faqs: [
    {
      q: "Is Paperless-AI free?",
      a: "Yes. Paperless-AI is open source under the MIT license, with no paid tier. You pay for your server, and your AI provider for the documents it reads; a local model on Ollama costs nothing per document.",
    },
    {
      q: "Do I need Paperless-ngx?",
      a: "No, but it's what most people pair it with. **With Paperless-ngx**, Paperless-AI reads and updates the documents in your Paperless-ngx through its API, and you keep using Paperless-ngx as before. **Built-in archive** makes Paperless-AI the archive itself, with uploads, watch folders, email and WebDAV intake. You pick one in the setup wizard. To run Paperless-ngx too, add the Paperless-ngx template to the same project.",
    },
    {
      q: "How do I connect it to Paperless-ngx on Ployz?",
      a: "Enter the https address shown on your paperless-ngx service as the **Paperless-ngx URL**. Paperless-ngx's template only answers on that address, so its private address doesn't work. For the token, create a Paperless-ngx user that may view and change documents, tags, correspondents, document types and custom fields, and copy its token from **My Profile** → **API Auth Token**: Paperless-AI only touches documents that user may change.",
    },
    {
      q: "Which AI providers work?",
      a: "OpenAI, Anthropic Claude, Azure OpenAI, Ollama and any OpenAI-compatible API, such as OpenRouter, LiteLLM, vLLM or LM Studio. To use the Ollama template on your servers, add it to the same project, copy `OLLAMA_BASE_URL` from the ollama service's **Variables** tab, and paste it as the **Ollama URL** in Paperless-AI. A model with 7 billion parameters or more tags noticeably better than a small one, and a small model on a server without a GPU takes several seconds per document.",
    },
    {
      q: "Will it change my whole archive at once?",
      a: "Only if you let it. Nothing is processed until you finish the setup wizard, which asks what the AI may change. After that it processes new documents on a schedule, every 30 minutes by default. To limit it, turn off **Process new documents automatically** or turn on **Only process documents with specific tags**, in the wizard's **Processing** step or later under **Settings** → **Processing & fields**. Every change is listed under **History**, where you can undo it.",
    },
    {
      q: "How do new documents get processed right away?",
      a: "Add a Paperless-ngx workflow with the trigger **Document Added** and a **Webhook** action to `https://<your Paperless-AI address>/api/webhook/document`, with the parameter `url` set to `{{ doc_url }}` and the header `x-api-key` set to an API key from Paperless-AI's **Settings** → **API & webhooks**. Without it, Paperless-AI picks new documents up on its next scheduled scan.",
    },
    {
      q: "Who can sign in?",
      a: "Only the accounts you create in Paperless-AI. The first account, made in the setup wizard, is the administrator; add other people under **Settings** → **Users & groups**. Paperless-AI has its own two-factor sign-in and single sign-on with OpenID Connect, so there's no Ployz login in front of it, and its API keys work for scripts and the browser extension. It doesn't send password-reset emails: an administrator sets a new password for a user who forgot theirs.",
    },
    {
      q: "Where is my data stored?",
      a: "Everything Paperless-AI keeps is on the 10 GB paperless-ai-data volume: settings, accounts, the history of changes, the search index for *Ask your archive*, downloaded OCR and embedding models, its backups and, with the built-in archive, your files. With Paperless-ngx, your documents stay in Paperless-ngx. Grow the volume any time in the dashboard under its **Settings** → **Storage limit** → **Grow**, and turn on Ployz backups for it in **Organization** → **Backups**.",
    },
  ],
  pairsWith: ["paperless-ngx", "ollama", "litellm", "open-webui"],
  verified: "2026-12-18",
};

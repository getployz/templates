import type { TemplateMeta } from "../../src/meta.ts";
import { group, hex, input, inputRef, ollama, service, surrealdb, template, volume } from "../../src/helpers.ts";

const version = 2;

// Open Notebook's own compose file runs SurrealDB 2.x, and its Python client hasn't been proven on 4.x.
const db = surrealdb("surrealdb", { version: "v2" });
const llm = ollama("ollama", { models: inputRef("MODELS"), sizeGb: 10 });

const app = service("open-notebook", {
  image: "lfnovo/open_notebook:v1-latest",
  template: { id: "open-notebook", version },
  healthcheck: { path: "/api/config", port: 8502, timeoutSeconds: 300 },
  public: {
    port: 8502,
    login: true,
    appAuthOff: "Open Notebook's only protection is one shared password, which the template leaves unset, so the app opens without a sign-in and the Ployz login is what keeps it yours.",
  },
  env: {
    OPEN_NOTEBOOK_ENCRYPTION_KEY: hex(32),
    API_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    SURREAL_URL: db.env.SURREAL_URL,
    SURREAL_USER: db.env.SURREAL_USER,
    SURREAL_PASSWORD: db.env.SURREAL_PASSWORD,
    SURREAL_NAMESPACE: "open_notebook",
    SURREAL_DATABASE: "open_notebook",
    OLLAMA_API_BASE: llm.env.OLLAMA_BASE_URL,
    OPEN_NOTEBOOK_WORKER_MAX_TASKS: "1",
    LOGURU_LEVEL: "INFO",
  },
});

export default template({
  id: "open-notebook",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "1",
  name: "Open Notebook",
  description: "A private NotebookLM alternative: chat with your PDFs, web pages and notes, with Ollama models on your server, behind your Ployz login.",
  category: "ai",
  icon: "open-notebook",
  inputs: [
    input.string("MODELS", {
      label: "Models to download",
      hint: "Space-separated Ollama model names: a chat model and an embedding model, such as qwen2.5:1.5b nomic-embed-text. Ollama downloads them when it starts.",
      default: "qwen2.5:1.5b nomic-embed-text",
    }),
  ],
  services: [app, db.service, llm.service],
  volumes: [volume("open-notebook-data", [{ service: "open-notebook", path: "/app/data" }]), ...db.volumes, ...llm.volumes],
  groups: [group("Open Notebook", ["open-notebook", "surrealdb", "ollama"])],
});

export const meta: TemplateMeta = {
  tags: ["open-notebook", "notebooklm", "notebooklm-alternative", "ai", "research", "rag", "ollama", "podcast", "notes"],
  website: "https://www.open-notebook.ai",
  repository: "https://github.com/lfnovo/open-notebook",
  docs: "https://github.com/lfnovo/open-notebook/tree/main/docs",
  author: "getployz",
  verified: "2026-12-18",
  primaryKeyword: "open notebook self hosted",
  secondaryKeywords: ["notebooklm alternative", "self hosted notebooklm", "open notebook docker", "open notebook ollama", "private ai research assistant"],
  title: "Self-host Open Notebook, the NotebookLM alternative, on your own server",
  summary: "Run Open Notebook with Ollama and SurrealDB: chat with your PDFs, web pages and notes, and make podcasts from them, privately, behind your Ployz login.",
  about: "Open Notebook is an open-source alternative to Google's NotebookLM. You collect sources in a notebook (PDFs, web pages, YouTube videos, audio, Office files and plain text), then chat with them, ask questions across all of them with citations, run transformations that summarize or extract from each source, write notes, and turn a notebook into a podcast with several speakers.\n\nThis template runs Open Notebook behind your Ployz login, with SurrealDB for your notebooks, sources and embeddings, and Ollama for a local chat model and a local embedding model, so it answers without an API key and nothing leaves your server. You can add OpenAI, Anthropic, Gemini, OpenRouter or any of its other providers later in **Manage → Models**; podcasts need a text-to-speech provider such as OpenAI or ElevenLabs.",
  minServer: {
    cpus: 4,
    memoryGb: 8,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 14,
    note: "A Netcup VPS 1000 (4 vCPU, 8 GB memory, 128 GB disk) is €12.18 a month before VAT on a 12-month term, as listed on 17 December 2026. It runs local models up to about 3B parameters on CPU; models from an API provider need no more server.",
  },
  firstSteps: [
    "Open your Open Notebook address, shown on the open-notebook service in the dashboard, and choose **Continue with Ployz**. Open Notebook opens on its notebooks, with no sign-in of its own.",
    "Connect the local models: open **Manage → Models**, choose **Migrate to Database** under **Environment Variables Detected** to save the Ollama connection, then add `qwen2.5:1.5b` as a **Language** model and `nomic-embed-text:latest` as an **Embedding** model, and choose **Auto-assign Defaults**.",
    "Create a notebook, choose **Add Source** and paste some text, a web page link or a PDF. Open Notebook reads it in the background and lists it as a source once it's ready.",
    "Ask about it in the notebook's **Chat**. The answer comes from your source, and on a CPU server the first one can take a minute while Ollama loads the model.",
  ],
  faqs: [
    {
      q: "Is self-hosted Open Notebook free?",
      a: "Yes. Open Notebook is open source under the MIT license, so you pay only for the server. Local models on Ollama cost nothing per message; a provider you add, such as OpenAI, Anthropic or ElevenLabs, bills you as usual.",
    },
    {
      q: "Who can open my Open Notebook?",
      a: "Only members of your Ployz organization: Open Notebook sits behind the Ployz login, and **Continue with Ployz** lets you in. Open Notebook has no user accounts, so everyone who gets past the login shares the same notebooks, sources and provider keys. Give it to yourself or a small team that may see each other's research.",
    },
    {
      q: "How do I add OpenAI, Anthropic, Gemini or another provider?",
      a: "Open **Manage → Models**, add a credential for the provider with its API key, choose **Discover Models** and add the models you want as **Language**, **Embedding**, **Text-to-speech** or **Speech-to-text**. Then pick your defaults on the same page. Open Notebook encrypts the keys with a key the template generates at install, and keeps them in SurrealDB.",
    },
    {
      q: "Can I make podcasts?",
      a: "Yes, once you add a text-to-speech provider, such as OpenAI, ElevenLabs or Google, in **Manage → Models**. Ollama has no voice models. Then open **Podcasts**, pick or edit a speaker profile and generate an episode from a notebook; it runs in the background and appears there when it's done.",
    },
    {
      q: "Which local models can I run?",
      a: "Any model in the [Ollama library](https://ollama.com/library) that fits your server's memory; on a CPU server, chat models up to about 3B parameters answer at a readable speed. Add its full name to `PULL_MODELS` on the ollama service and deploy; once Ollama has downloaded it, add it in **Manage → Models** under the Ollama credential's **Discover Models**.",
    },
    {
      q: "Can other apps use Open Notebook's API?",
      a: "Not from outside your servers: the whole address, its REST API included, sits behind the Ployz login, which a script or an MCP client can't pass. Services in the same Ployz project can reach the API on the open-notebook service's private address, on port 5055.",
    },
    {
      q: "Where are my notebooks kept?",
      a: "Notebooks, sources' text, notes, embeddings, settings and the encrypted provider keys are in the SurrealDB service. Chat history, uploaded files and generated podcasts are on the open-notebook service's volume, and Ollama keeps its models on its own volume.",
    },
  ],
  license: "MIT",
  pairsWith: ["ollama", "litellm", "surrealdb"],
};

import type { TemplateMeta } from "../../src/meta.ts";
import { group, service, template, volume } from "../../src/helpers.ts";

const version = 1;

const app = service("localai", {
  image: "localai/localai:v5.2.0",
  template: { id: "localai", version },
  healthcheck: { path: "/readyz", port: 8080, timeoutSeconds: 300 },
  public: { port: 8080 },
  env: {
    LOCALAI_AUTH: "true",
    LOCALAI_REGISTRATION_MODE: "approval",
    LOCALAI_BASE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    LOCALAI_MODELS_PATH: "/data/models",
    LOCALAI_BACKENDS_PATH: "/data/backends",
    LOCALAI_CONFIG_DIR: "/data/configuration",
    LOCALAI_API_URL: { value: "http://${{ PLOYZ_PRIVATE_DOMAIN }}:8080/v1", exported: true },
  },
});

export default template({
  id: "localai",
  version,
  requires: ["healthcheck_port"],
  appVersion: "5.2",
  name: "LocalAI",
  description: "Run open models for chat, embeddings, images and speech on your server's CPU, behind an OpenAI-compatible API with its own accounts and keys.",
  category: "ai",
  icon: "localai",
  services: [app],
  volumes: [volume("localai-data", [{ service: "localai", path: "/data" }], { sizeGb: 20 })],
  groups: [group("LocalAI", ["localai"])],
});

export const meta: TemplateMeta = {
  tags: ["localai", "llm", "openai-compatible", "local-models", "ai", "embeddings", "text-to-speech", "self-hosted-ai"],
  website: "https://localai.io",
  repository: "https://github.com/mudler/LocalAI",
  docs: "https://localai.io/docs/",
  author: "getployz",
  primaryKeyword: "localai self hosted",
  secondaryKeywords: [
    "localai docker",
    "self hosted openai api",
    "openai compatible api self hosted",
    "run llm on cpu",
    "private llm api",
  ],
  title: "Self-host LocalAI: an OpenAI-compatible API for open models",
  summary: "Run open models for chat, embeddings and speech on your own server behind an OpenAI-compatible API, with accounts and keys. CPU only, so pick small models.",
  about:
    "LocalAI runs open models on your own hardware and serves them over the same API as OpenAI (and Anthropic's Messages API), so apps written for OpenAI work by changing the base URL and key. One server covers chat and text generation, embeddings, image generation, speech to text and text to speech, each through a backend LocalAI downloads when you install a model that needs it.\n\nIt also has a full web app: a model gallery to browse and install models with one click, chats with tools and files, agents, and per-person accounts with their own API keys and usage. The first person to open it creates the admin account; others who sign up wait for the admin's approval.\n\n**This template runs on CPU only.** Ployz Servers have no GPU today, so pick small models: a 0.6B to 3B chat model answers at a readable speed on 4 vCPUs, and anything over about 8B is slow. Models, backends, chats and accounts live on one volume.",
  replaces: [
    {
      name: "OpenAI API",
      url: "https://openai.com/api/pricing/",
      price: "billed per token",
    },
  ],
  minServer: {
    cpus: 4,
    memoryGb: 8,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 10,
    note: "A Hetzner CX33 (4 vCPU, 8 GB memory, 80 GB disk) is €8.99 a month before VAT, as listed on 10 December 2026. It runs chat models up to about 3B parameters on CPU; more vCPUs make each answer faster, and more memory fits bigger models.",
  },
  firstSteps: [
    "Open your LocalAI address, shown on the localai service in the dashboard. LocalAI asks you to **Create the admin account**: enter your email, then a name and a password. The first account becomes the admin, so do this right after the deploy.",
    "Go to **Models**, search the gallery for `gemma-3-1b-it`, a small chat model that answers quickly on CPU, and choose **Install**. LocalAI downloads the model and the backend that runs it, about 1 GB.",
    "Choose **New chat**, pick `gemma-3-1b-it` at the top of the message box and send your first message. On a small server, open **Tools** under the message box and switch them off first: their instructions make every first answer read about 11,000 extra tokens, which takes minutes on CPU.",
    "To call LocalAI from an app, open your account (your name at the bottom left), then **API keys**, create a key, and use it with the base URL `https://<your LocalAI address>/v1`, or `http://<localai private address>:8080/v1` from your other services.",
  ],
  faqs: [
    {
      q: "Why does LocalAI's chat say the context window is too small?",
      a: "LocalAI's own chat is an agent: with **Tools** on, it sends about 11,000 tokens of tool instructions with your first message, more than the 8,192 a gallery model gets by default. Either switch **Tools** off for a plain chat, or choose **Set the window to …** when LocalAI offers it. A bigger window takes more memory (24,576 tokens for `qwen3-0.6b` is about 3 GB), so on a 4 GB server it can run the model out of memory; there, keep tools off. Apps that call the API, such as SillyTavern, don't send these tools and work at 8,192.",
    },
    {
      q: "Is self-hosted LocalAI free?",
      a: "Yes. LocalAI is open source under the MIT license, and the models in its gallery are free to download, each under its own license. You pay only for the server, with no per-token bill.",
    },
    {
      q: "Can it use a GPU?",
      a: "Not on Ployz today. Ployz Servers run containers without GPU access, so LocalAI runs every model on the CPU. Small models work well: a 1B chat model such as `gemma-3-1b-it` streams about 20 tokens a second on 2 vCPUs, and embedding models, Whisper speech to text and Piper text to speech are usable too. Models over about 8B parameters and image generation are slow, so pick quantized models (Q4) sized for your server's memory; the gallery shows whether each one fits.",
    },
    {
      q: "Who can use my LocalAI?",
      a: "LocalAI keeps its own accounts. The first person to open it creates the admin account, so do that right after the deploy. Anyone else who signs up waits until the admin approves them under **Administration**, then **Users**, or the admin sends an invite link from there. Every API call needs an API key, including calls from your other services over the private network.",
    },
    {
      q: "How does my app connect to LocalAI?",
      a: "Create an API key under your account's **API keys**. Apps outside your servers use `https://<your LocalAI address>/v1` as the OpenAI base URL. A service in the same project can use the variable `${{ localai.LOCALAI_API_URL }}`, LocalAI's private address, so requests stay on your servers. Give it the key in a Sealed variable, and use the model's name from **Models** as the model. Apps that ask for an address in their own settings, such as SillyTavern, take `http://<localai private address>:8080/v1`, with the private address shown under **Networking** on the localai service.",
    },
    {
      q: "How is LocalAI different from Ollama?",
      a: "Both run open models behind an API. Ollama is a small model server with no accounts, which Ployz keeps private for your other services. LocalAI is public with its own accounts and API keys, speaks the OpenAI API for chat, embeddings, images and audio, and has a web app with a model gallery, chats and agents. Pick Ollama to back one app quietly, and LocalAI as a shared AI server for people and apps.",
    },
    {
      q: "Where are my models, chats and accounts kept?",
      a: "On the localai-data volume, 20 GB by default: models and their backends, accounts, API keys, chats, uploaded files and generated images and audio. All of it survives redeploys. Grow the volume in the dashboard before you install larger models.",
    },
    {
      q: "What happens if I forget my password?",
      a: "Password reset by email needs SMTP, which the template doesn't set up, so LocalAI says reset isn't available. Another admin can reset your account under **Administration**, then **Users**. To have LocalAI send reset and invite emails, add the `LOCALAI_SMTP_HOST`, `LOCALAI_SMTP_PORT`, `LOCALAI_SMTP_USER`, `LOCALAI_SMTP_PASSWORD` and `LOCALAI_SMTP_FROM` variables to the localai service and deploy.",
    },
  ],
  pairsWith: ["sillytavern", "open-webui", "n8n", "blinko"],
  license: "MIT",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 914,
    services: {
      localai: 914,
    },
    diskMb: 1322,
  },
};

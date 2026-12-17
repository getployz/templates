import type { TemplateMeta } from "../../src/meta.ts";
import { group, input, inputRef, ollama, ref, service, template, volume } from "../../src/helpers.ts";
import { searxngService } from "../searxng/searxng.ts";

const version = 1;

const search = searxngService("searxng", { access: "internal", configKey: "searxng-config" });
const llm = ollama("ollama", { models: inputRef("MODELS"), sizeGb: 10 });

const app = service("vane", {
  image: "itzcrazykns1337/vane:slim-v1.12.2",
  template: { id: "vane", version },
  healthcheck: { path: "/", timeoutSeconds: 120 },
  public: {
    port: 3000,
    login: true,
    appAuthOff: "Vane has no accounts or login of its own: whoever opens it can search, read every saved chat and change its model settings.",
  },
  env: {
    SEARXNG_API_URL: ref("searxng", "SEARXNG_URL"),
    OLLAMA_BASE_URL: llm.env.OLLAMA_BASE_URL,
  },
});

export default template({
  id: "vane",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "1.12",
  name: "Vane (Perplexica)",
  description: "A private AI answer engine, formerly Perplexica: it searches the web through SearXNG and answers with cited sources, using Ollama models on your server.",
  category: "ai",
  icon: "vane",
  inputs: [
    input.string("MODELS", {
      label: "Models to download",
      hint: "Space-separated Ollama model names: a chat model and an embedding model, such as qwen2.5:3b nomic-embed-text. Ollama downloads them when it starts.",
      default: "qwen2.5:3b nomic-embed-text",
    }),
  ],
  services: [app, search.service, llm.service],
  volumes: [volume("data", [{ service: "vane", path: "/home/vane/data" }], { sizeGb: 2 }), ...llm.volumes],
  configs: search.configs,
  groups: [group("Vane", ["vane", "searxng", "ollama"])],
});

export const meta: TemplateMeta = {
  tags: ["vane", "perplexica", "ai search", "answer engine", "perplexity alternative", "searxng", "ollama", "llm"],
  website: "https://github.com/ItzCrazyKns/Vane",
  repository: "https://github.com/ItzCrazyKns/Vane",
  docs: "https://github.com/ItzCrazyKns/Vane/tree/master/docs",
  author: "getployz",
  primaryKeyword: "perplexica self hosted",
  secondaryKeywords: [
    "self host perplexica",
    "perplexica docker",
    "vane ai search",
    "perplexity alternative self hosted",
    "perplexica ollama",
  ],
  title: "Self-host Vane (Perplexica), a private Perplexity alternative",
  summary: "Run Vane, formerly Perplexica, on your server: ask a question, and it searches the web through your own SearXNG and answers with cited sources.",
  about: "Vane, called Perplexica until March 2026, is an open-source AI answer engine in the style of Perplexity. You ask a question, it turns it into web searches, reads the results and writes an answer with numbered citations linking to the pages it used. It can also search images and videos, answer from files you upload, and keeps your past searches in a library.\n\nHosting it yourself means your questions go to your own SearXNG and your own models instead of a search company. This template runs Vane with SearXNG on the private network for web search and Ollama with a small chat model and an embedding model, so it works with no API keys. Vane has no accounts, so it sits behind your Ployz login, and you can add OpenAI, Anthropic, Gemini or Groq in its settings for better answers.",
  replaces: [
    {
      name: "Perplexity Pro",
      url: "https://www.perplexity.ai/pro",
      price: "$20 a month per person",
    },
  ],
  minServer: {
    cpus: 4,
    memoryGb: 8,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 14,
    note: "A Netcup VPS 1000 (4 vCPU, 8 GB memory, 128 GB disk) is €12.18 a month before VAT on a 12-month term, as listed on 17 December 2026. Vane and SearXNG use well under 1 GB of memory together; the rest goes to Ollama, which holds qwen2.5:3b in about 3.5 GB while it answers.",
  },
  firstSteps: [
    "Open your Vane address, shown on the vane service in the dashboard, and choose **Continue with Ployz**.",
    "Vane opens on its setup. Under **Manage Connections**, Ollama is already connected. Its models show only once the vane-ollama service's logs say both downloads finished, so wait for that and reload the page before you choose **Next**.",
    "Pick `qwen2.5:3b` as the chat model and `nomic-embed-text:latest` as the embedding model, then **Finish**. Vane preselects the first model in the list, which may be the embedding model, so check both.",
    "Ask a question in the search box, such as `When did the James Webb Space Telescope launch?`. Vane searches the web, lists the sources it read, and writes an answer with numbered citations you can open. On a CPU server this takes about five minutes, and the page can stay on **Brainstorming…** the whole time: reload it after a few minutes, or open the chat from **Library**, to see the answer.",
  ],
  faqs: [
    {
      q: "Is self-hosted Vane free?",
      a: "Yes. Vane, SearXNG and Ollama are all open source (MIT, AGPL-3.0 and MIT), so you pay only for the server. An outside model provider you add, such as OpenAI, bills you as usual.",
    },
    {
      q: "Is this Perplexica?",
      a: "Yes. Perplexica was renamed Vane in March 2026, keeping its code and settings; its Docker image is now `itzcrazykns1337/vane`. Guides that mention Perplexica apply to it.",
    },
    {
      q: "Who can open my Vane?",
      a: "Only members of your Ployz organization. Vane has no accounts of its own, so its address asks for your Ployz login first, and everyone who signs in shares the same chats and connections; each browser keeps its own model choice. SearXNG and Ollama have no public address at all.",
    },
    {
      q: "How do I get faster or better answers?",
      a: "On a CPU server Ollama's small models take about five minutes per answer, and because Vane sends nothing to your browser until its first research step is done, the page can stay on **Brainstorming…** until you reload it. For quick answers that stream live, open **Settings** (the gear at the bottom left) → **Models**, add an OpenAI, Anthropic, Gemini or Groq connection with your API key, and pick one of its models. To add an Ollama model instead, add its name to `PULL_MODELS` on the vane-ollama service and deploy, then pick it from the model menu beside the search box.",
    },
    {
      q: "Can I use SearXNG on its own?",
      a: "The SearXNG in this template has no public address; only Vane uses it, on the private network. For a SearXNG you can search in your browser, deploy the SearXNG template next to it.",
    },
    {
      q: "Where are my searches and settings kept?",
      a: "On the vane-data volume: Vane's settings file, its SQLite database of chats and the files you upload. They survive redeploys. Ollama keeps its models on the vane-ollama-data volume.",
    },
    {
      q: "Why do some searches find few results?",
      a: "SearXNG asks Google, Brave, DuckDuckGo and other engines from your server's address, and an engine sometimes slows down or blocks a server that searches a lot. Vane still answers from the engines that respond. To pick SearXNG's engines, edit `settings.yml` in the vane-searxng-config config and deploy.",
    },
  ],
  license: "MIT",
  verified: "2026-12-17",
  pairsWith: ["searxng", "ollama", "open-webui"],
};

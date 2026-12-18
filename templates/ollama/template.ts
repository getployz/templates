import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["ollama", "llm", "ai", "local-models"],
  website: "https://ollama.com",
  repository: "https://github.com/ollama/ollama",
  docs: "https://docs.ollama.com",
  author: "getployz",
  primaryKeyword: "self hosted ollama",
  secondaryKeywords: [
    "ollama hosting",
    "ollama docker",
    "deploy ollama",
    "private llm api",
  ],
  title: "Host Ollama on your own server",
  summary: "Run open models such as Llama, Gemma and Qwen on a server you rent, with an API only your own services can reach. No per-token bill.",
  about: "Ollama runs open large language models and serves them over a simple API that many AI apps speak, including Open WebUI, n8n, Flowise and LiteLLM.\n\nHosting it yourself suits you when you want a model your data never leaves, or a steady cost instead of a per-token bill. This template runs Ollama on its own with a volume for models and downloads the models you name when it starts. It has no public address, so only your own services can reach it. Pick the Open WebUI template instead if you want a chat app on top.",
  minServer: {
    cpus: 4,
    memoryGb: 8,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 14,
    note: "A Netcup VPS 1000 (4 vCPU, 8 GB memory, 128 GB disk) is €12.18 a month before VAT on a 12-month term, as listed on 17 December 2026. Hetzner's CX33 (€8.99) is cheaper when it's in stock; on 17 December it was listed as not available. It runs models up to about 3B parameters on CPU.",
  },
  firstSteps: [
    "Name the models to download in **Models to download** when you install, such as `gemma3:1b` or `llama3.2:3b`. Ollama downloads them after it starts; the service's logs show the progress.",
    "In the app that uses Ollama, add a variable such as `OLLAMA_BASE_URL` with the value `${{ ollama.OLLAMA_BASE_URL }}`.",
    "Point the app at a model you downloaded and deploy it.",
  ],
  faqs: [
    {
      q: "How does my app connect to Ollama?",
      a: "Give your app a variable whose value is `${{ ollama.OLLAMA_BASE_URL }}`. It points at Ollama's private address on port 11434, so requests stay on your servers.",
    },
    {
      q: "How do I add another model?",
      a: "Add its name to the service's `PULL_MODELS` variable, separated by a space, and deploy. Ollama downloads any missing model when it starts. Browse names at [ollama.com/library](https://ollama.com/library).",
    },
    {
      q: "Can I reach Ollama from the internet?",
      a: "No. Ollama has no login of its own, so the template gives it no public address. Your services reach it over the private network.",
    },
    {
      q: "Do I need a GPU?",
      a: "No. Small models up to about 3B parameters answer at a readable speed on CPU. This template runs Ollama on CPU, so larger models answer slowly.",
    },
    {
      q: "Where are the models stored?",
      a: "On the `ollama-data` volume, 10 GB by default. They survive restarts and redeploys, so Ollama downloads each model once.",
    },
  ],
  license: "MIT",
  verified: "2026-12-10",
  pairsWith: ["open-webui", "n8n", "blinko", "phoenix"],
};

import { input, inputRef, ollama, template } from "../../src/helpers.ts";

const llm = ollama("ollama", { models: inputRef("MODELS"), sizeGb: 10 });

export default template({
  id: "ollama",
  version: 2,
  requires: ["healthcheck_port"],
  appVersion: "0.40",
  name: "Ollama",
  description: "Run open LLMs such as Llama, Gemma and Qwen behind a private API for your other services.",
  category: "ai",
  icon: "ollama",
  inputs: [
    input.string("MODELS", {
      label: "Models to download",
      hint: "Space-separated Ollama model names, such as gemma3:1b llama3.2:3b. Ollama downloads them when it starts.",
      default: "gemma3:1b",
    }),
  ],
  services: [llm.service],
  volumes: llm.volumes,
});

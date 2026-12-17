import { group, input, inputRef, redis, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const cache = redis("redis");

const app = service("crawl4ai", {
  image: "unclecode/crawl4ai:0.9",
  template: { id: "crawl4ai", version },
  healthcheck: { path: "/health", port: 11235, timeoutSeconds: 180 },
  public: { port: 11235 },
  env: {
    CRAWL4AI_API_TOKEN: inputRef("API_TOKEN"),
    REDIS_HOST: cache.env.REDISHOST,
    REDIS_PORT: cache.env.REDISPORT,
    REDIS_PASSWORD: cache.env.REDISPASSWORD,
    CRAWL4AI_NO_CLOUD_NOTICE: "1",
    LLM_PROVIDER: inputRef("LLM_PROVIDER"),
    LLM_API_KEY: inputRef("LLM_API_KEY"),
    LLM_BASE_URL: inputRef("LLM_BASE_URL"),
  },
});

export default template({
  id: "crawl4ai",
  version,
  requires: ["healthcheck_port"],
  appVersion: "0.9",
  name: "Crawl4AI",
  description: "An open-source crawler API that turns web pages into clean markdown for LLMs, with a headless browser, a playground and an API token.",
  category: "ai",
  icon: "crawl4ai",
  inputs: [
    input.secret("API_TOKEN", {
      label: "API token",
      hint: "At least 24 characters: letters, numbers, dashes (-) and underscores (_) only. Your apps and the playground send it, so save it in your password manager.",
      minLength: 24,
      pattern: "[A-Za-z0-9_-]+",
    }),
    input.string("LLM_PROVIDER", {
      label: "LLM provider and model",
      hint: "Optional. Turns on LLM extraction and the /llm question endpoint, written as provider/model, such as openai/gpt-4o-mini or anthropic/claude-3-5-haiku-latest.",
      pattern: "[A-Za-z0-9_.:-]+/[A-Za-z0-9_./:-]+",
    }),
    input.secret("LLM_API_KEY", {
      label: "LLM API key",
      hint: "Optional. The API key for that provider.",
      required: false,
    }),
    input.string("LLM_BASE_URL", {
      label: "LLM base URL",
      hint: "Optional. For an OpenAI-compatible server other than the provider's own, such as https://openrouter.ai/api/v1.",
      pattern: "https?://.+",
    }),
  ],
  services: [app, cache.service],
  volumes: cache.volumes,
  groups: [group("Crawl4AI", ["crawl4ai", "redis"])],
});

export const meta: TemplateMeta = {
  tags: ["crawl4ai", "web crawler", "web scraping", "markdown", "llm", "rag", "ai", "playwright", "redis"],
  website: "https://crawl4ai.com",
  repository: "https://github.com/unclecode/crawl4ai",
  docs: "https://docs.crawl4ai.com/core/self-hosting/",
  author: "getployz",
  primaryKeyword: "crawl4ai self hosted",
  secondaryKeywords: [
    "self host crawl4ai",
    "crawl4ai docker",
    "crawl4ai server",
    "crawl4ai api",
    "deploy crawl4ai",
    "open source web crawler for llm",
  ],
  title: "Self-host Crawl4AI: an open-source web crawler API for LLMs",
  summary: "Run Crawl4AI on your own server: an API that crawls web pages into clean markdown for LLMs and RAG, with a headless browser, a playground and an API token.",
  about:
    "Crawl4AI is an open-source crawler built for LLMs. Give it a URL and it opens the page in a headless Chromium, runs its JavaScript, and returns clean markdown, the HTML, links, media, a screenshot or a PDF. Its filters strip menus and footers so what's left fits a prompt, and with a language model connected it pulls structured JSON out of a page. The Docker server wraps all of it in an HTTP API, with an MCP endpoint for AI agents, a playground to try requests in the browser, and a dashboard showing browsers, requests and memory.\n\nThis template runs the official `unclecode/crawl4ai` image on an https address, locked with an API token you choose at install, and keeps job results in its own Redis so they survive a redeploy. Self-hosting it replaces paying per page on Crawl4AI Cloud: you pay for the server and crawl as much as it can handle.",
  replaces: [
    {
      name: "Crawl4AI Cloud Builder",
      url: "https://crawl4ai.com/pricing/",
      price: "$990 a year for 125,000 credits a month",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Crawl4AI wants at least 2 GB of memory for its browser; crawling many pages at once wants more.",
  },
  firstSteps: [
    "Once the deploy finishes, open the address shown on the crawl4ai service in the dashboard. It lands on the Crawl4AI playground.",
    "Paste the API token you chose at install into the **API token** box at the top right and click **Set**.",
    "In **Request Builder**, pick `/md` from the menu at the top right, type a URL such as `https://example.com`, and click **Run**: the page comes back as markdown. The **Python** and **cURL** tabs show the same request as code.",
    "Call the API from your code with the header `Authorization: Bearer <your token>`, for example `POST https://<your address>/md` with the body `{\"url\": \"https://example.com\"}`, or open `/dashboard` to watch browsers and requests.",
  ],
  faqs: [
    {
      q: "Is self-hosted Crawl4AI free?",
      a: "Yes. Crawl4AI is open source under the Apache License 2.0, with one added term: anything that uses it publicly credits the Crawl4AI project, for example in your README or an About page. The server has no credits or page limits, so you pay only for your server, plus your LLM provider if you turn on LLM extraction.",
    },
    {
      q: "How does the API token work?",
      a: "Every request except `GET /health` and the playground and dashboard pages needs `Authorization: Bearer <your token>`, and gets a 401 without it. Crawl4AI checks the token itself, because apps and scripts call it and can't sign in through a browser, so there's no Ployz login in front of it. Ployz seals the token, so the dashboard can't show it again. To change it, set a new `CRAWL4AI_API_TOKEN` on the crawl4ai service and deploy, then update your apps.",
    },
    {
      q: "How do I use it from Python or an AI agent?",
      a: "Install `crawl4ai` and use its Docker client, `Crawl4aiDockerClient(base_url=\"https://<your address>\", api_token=\"<your token>\")`, or call the REST API with any HTTP client. AI agents that speak MCP connect to `https://<your address>/mcp/sse` with the same `Authorization` header and get tools for markdown, screenshots, PDFs and crawls.",
    },
    {
      q: "How do I turn on LLM extraction?",
      a: "Fill in **LLM provider and model** and **LLM API key** at install, or later set `LLM_PROVIDER` (such as `openai/gpt-4o-mini`) and `LLM_API_KEY` on the crawl4ai service and deploy. Crawl4AI calls models through LiteLLM, so any provider LiteLLM supports works. For Ollama on your servers, set `LLM_PROVIDER` to `ollama/<model>` and `LLM_BASE_URL` to `${{ ollama.OLLAMA_BASE_URL }}`.",
    },
    {
      q: "Can it crawl a whole site?",
      a: "Deep crawls, which follow links from page to page, are off by default in the Docker server so a single request can't run away with your server. Set `CRAWL4AI_ALLOW_DEEP_CRAWL` to `true` on the crawl4ai service and deploy to allow them; each one stops at 100 pages and 5 links deep. Without it, send the list of URLs you want to `/crawl` or `/crawl/job`.",
    },
    {
      q: "Can it crawl sites on my private network?",
      a: "Not by default. Crawl4AI refuses URLs that point at private and internal addresses, so anyone with the token can't use it to reach your other services. Set `CRAWL4AI_ALLOW_INTERNAL_URLS` to `true` on the crawl4ai service if you need to crawl an app on your own servers.",
    },
    {
      q: "Where is my data kept?",
      a: "Crawl4AI keeps nothing on disk that you need. Results of background jobs (`/crawl/job` and `/llm/job`) and the dashboard's statistics live in the redis service, on a volume, and expire after an hour. Pages you crawl are not sent to Crawl4AI Cloud.",
    },
    {
      q: "What doesn't self-hosted Crawl4AI do?",
      a: "It runs one headless Chromium per server from your server's own IP address, with no proxy rotation or CAPTCHA solving, so sites that block bots may refuse it. To send its traffic through your own proxy, set `CRAWL4AI_UPSTREAM_PROXY` (such as `http://user:pass@proxy:port`) on the crawl4ai service and deploy. Running JavaScript you send (`/execute_js`) and crawl hooks are off by default, because they let a caller run code on your server.",
    },
  ],
  pairsWith: ["n8n", "ollama", "litellm", "open-webui"],
  license: "Apache-2.0",
  licenseNote: "Crawl4AI is Apache-2.0 with an added attribution term: public uses must credit the Crawl4AI project.",
  verified: "2026-12-18",
};

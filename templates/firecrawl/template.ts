import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["firecrawl", "web scraping", "crawler", "markdown", "llm", "ai", "playwright", "postgres", "redis"],
  website: "https://www.firecrawl.dev",
  repository: "https://github.com/firecrawl/firecrawl",
  docs: "https://docs.firecrawl.dev/contributing/self-host",
  author: "getployz",
  primaryKeyword: "firecrawl self hosted",
  secondaryKeywords: [
    "self host firecrawl",
    "firecrawl docker",
    "firecrawl docker compose",
    "firecrawl hosting",
    "deploy firecrawl",
  ],
  title: "Self-hosted Firecrawl: a web scraping API for LLMs on your server",
  summary: "Run Firecrawl on your own server: an API that scrapes and crawls websites into clean markdown for LLMs and RAG, with a headless browser, workers and an API key.",
  about: "Firecrawl is an open-source API that turns websites into LLM-ready data. Send it a URL and it returns the page as clean markdown, HTML, links or a screenshot, rendering JavaScript in a headless browser when the page needs it. Crawl a whole site, map its URLs, search the web, and, with an OpenAI-compatible model connected, extract structured JSON. Self-hosting it replaces paying per page on Firecrawl Cloud: you pay for the server and scrape as much as it can handle.\n\nThis template follows Firecrawl's own self-host setup: the API, a worker that runs crawls, scrape workers on a PostgreSQL job queue, the Playwright browser service and Redis. Self-hosted Firecrawl has no API keys of its own and answers anyone who can reach it, so the template puts a small key check in front: every request needs the API key you choose at install, and anything else gets a 401.",
  replaces: [
    {
      name: "Firecrawl Cloud Standard",
      url: "https://www.firecrawl.dev/pricing",
      price: "$99 a month for 100,000 pages",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Crawling many pages at once wants more CPU and memory for the browser.",
  },
  firstSteps: [
    "Once the deploy finishes, copy your Firecrawl address from the firecrawl service in the dashboard. Opening it in a browser shows `Unauthorized`, because every request needs your API key.",
    "Scrape your first page: send `POST /v2/scrape` with the header `Authorization: Bearer <your API key>` and the body `{\"url\": \"https://example.com\"}`, and the answer holds the page as markdown.",
    "Point a Firecrawl SDK or the Firecrawl MCP server at your address as the API URL, with your API key, and crawl a site with `POST /v2/crawl`.",
  ],
  faqs: [
    {
      q: "Is self-hosted Firecrawl free?",
      a: "Yes. Firecrawl is open source under the AGPL-3.0 license and the self-hosted API has no credits or page limits, so you pay only for the server. Pages you scrape cost nothing beyond CPU and bandwidth, and an LLM provider bills you for extract if you turn it on.",
    },
    {
      q: "How is this different from Firecrawl's Docker Compose file?",
      a: "It runs the same `ghcr.io/firecrawl/firecrawl` and `playwright-service` images in the same roles, without the file: the API, a worker for crawls, scrape workers, Playwright, Redis and PostgreSQL for the NuQ job queue. Ployz adds what the Compose file leaves to you: an API key in front of the API, HTTPS on your own address, generated database and Redis passwords, and PostgreSQL and Redis data on volumes. It skips RabbitMQ, which only speeds up handing out jobs; the scrape workers take jobs from PostgreSQL directly, as Firecrawl's Kubernetes example does.",
    },
    {
      q: "How does the API key work?",
      a: "Self-hosted Firecrawl has no API keys of its own: upstream's guide says the API is unauthenticated. The firecrawl service in front of it checks every request for `Authorization: Bearer <your API key>`, the same header Firecrawl Cloud uses, so the SDKs work with just your address and key. A request without the key gets a 401. The other services have no public address. To change the key, set a new `FIRECRAWL_API_KEY` on the firecrawl service under Variables, at least 16 characters, and deploy.",
    },
    {
      q: "Why isn't the Ployz login in front of it?",
      a: "Firecrawl is an API for programs, and programs can't sign in through a browser. They send your API key instead, which the firecrawl service checks.",
    },
    {
      q: "How do I use it from the Firecrawl SDK, n8n or an AI agent?",
      a: "Set the API URL to your Firecrawl address and the API key to the one you chose. In the Python SDK that's `Firecrawl(api_key=\"…\", api_url=\"https://your-address\")`, and in Node `new Firecrawl({ apiKey, apiUrl })`; follow a crawl by polling its status, since the Node SDK's live crawl watcher sends the key in a way the key check doesn't read. The Firecrawl MCP server takes `FIRECRAWL_API_KEY` and `FIRECRAWL_API_URL`. In n8n, use an HTTP Request node that posts to `https://your-address/v2/scrape` with the `Authorization: Bearer` header: n8n's Firecrawl node checks the key against Firecrawl Cloud's credit usage endpoint, which the self-hosted API doesn't have.",
    },
    {
      q: "How do I turn on extract and JSON output?",
      a: "Extract and JSON-format scrapes need a language model. Fill in the OpenAI API key at install, or later set `OPENAI_API_KEY` on the firecrawl-api, firecrawl-worker and firecrawl-nuq-worker services and deploy. For another OpenAI-compatible provider set `OPENAI_BASE_URL` and `MODEL_NAME` too, or set `OLLAMA_BASE_URL` to `${{ ollama.OLLAMA_BASE_URL }}` to use the Ollama template on your servers.",
    },
    {
      q: "What doesn't self-hosted Firecrawl do?",
      a: "It doesn't include Fire-engine, Firecrawl Cloud's scraper with proxy rotation and anti-bot handling, so sites that block bots may refuse it. Set `PROXY_SERVER`, `PROXY_USERNAME` and `PROXY_PASSWORD` on the firecrawl-playwright service to send the browser through your own proxy. There are no teams, usage dashboards or credits: one key reaches everything.",
    },
    {
      q: "How do I crawl faster?",
      a: "Each firecrawl-nuq-worker replica scrapes one page at a time, and the template starts three. Add replicas to the firecrawl-nuq-worker service in the dashboard, and give the server more CPU and memory for the browser. No Firecrawl service except PostgreSQL and Redis keeps a volume, so the workers can run on any of your servers.",
    },
    {
      q: "Where is my data kept?",
      a: "Jobs and crawl results wait in PostgreSQL until you fetch them, and Firecrawl clears finished ones on a schedule: a single scrape after an hour, a crawl once it expires. Redis keeps crawl state and rate limits. Nothing you scrape is sent to Firecrawl's cloud.",
    },
  ],
  license: "AGPL-3.0",
  verified: "2026-12-11",
  pairsWith: [
    "n8n",
    "ollama",
    "litellm",
  ],
};

import { readFileSync } from "node:fs";
import { config, group, input, inputRef, postgres, redis, service, template } from "../../src/helpers.ts";

const file = (name: string) => readFileSync(new URL(`./files/${name}`, import.meta.url), "utf8");

const IMAGE = "ghcr.io/firecrawl/firecrawl:2.11";

// NuQ's pg_cron jobs run in the database pg_cron's launcher holds, which is `postgres`.
const db = postgres("postgres", { database: "postgres" });
const cache = redis("redis");

const firecrawlEnv = {
  HOST: "0.0.0.0",
  ENV: "production",
  EXPRESS_TRUST_PROXY: "1",
  NUQ_DATABASE_URL: db.env.DATABASE_URL,
  NUQ_DATABASE_URL_LISTEN: db.env.DATABASE_URL,
  REDIS_URL: cache.env.REDIS_URL,
  REDIS_RATE_LIMIT_URL: cache.env.REDIS_URL,
  PLAYWRIGHT_MICROSERVICE_URL: "http://${{ playwright.PLOYZ_PRIVATE_DOMAIN }}:3000/scrape",
  OPENAI_API_KEY: inputRef("OPENAI_API_KEY"),
  OPENAI_BASE_URL: inputRef("OPENAI_BASE_URL"),
  MODEL_NAME: inputRef("MODEL_NAME"),
};

const gate = service("firecrawl", {
  image: "caddy:2",
  template: { id: "firecrawl", version: 1 },
  startCommand: [
    "sh",
    "-c",
    '[ "${#FIRECRAWL_API_KEY}" -ge 16 ] || { echo "FIRECRAWL_API_KEY must be at least 16 characters." >&2; exit 1; }; exec caddy run --config /etc/firecrawl/Caddyfile --adapter caddyfile',
  ],
  healthcheck: { path: "/health", timeoutSeconds: 300 },
  public: { port: 8080 },
  env: {
    PORT: "8080",
    FIRECRAWL_API: "${{ api.PLOYZ_PRIVATE_DOMAIN }}:3002",
    FIRECRAWL_API_KEY: inputRef("API_KEY"),
  },
});

const api = service("api", {
  image: IMAGE,
  startCommand: ["node", "dist/src/main.js", "api"],
  preDeployCommand: ["node", "/etc/firecrawl/nuq-schema.js"],
  healthcheck: { path: "/health/liveness", timeoutSeconds: 120 },
  env: { ...firecrawlEnv, PORT: "3002" },
  after: ["playwright"],
});

const worker = service("worker", {
  image: IMAGE,
  startCommand: ["node", "dist/src/main.js", "queue-worker"],
  healthcheck: { path: "/liveness", timeoutSeconds: 120 },
  env: { ...firecrawlEnv, PORT: "3005", WORKER_PORT: "3005" },
  after: ["api"],
});

const nuqWorker = service("nuq-worker", {
  image: IMAGE,
  startCommand: ["node", "dist/src/main.js", "nuq-worker"],
  healthcheck: { path: "/health", timeoutSeconds: 120 },
  replicas: 3,
  env: { ...firecrawlEnv, PORT: "3006", NUQ_WORKER_PORT: "3006" },
  after: ["api"],
});

const playwright = service("playwright", {
  image: "ghcr.io/firecrawl/playwright-service:sha-8b950c45c8ca",
  healthcheck: { path: "/health", timeoutSeconds: 120 },
  env: {
    PORT: "3000",
    MAX_CONCURRENT_PAGES: "10",
  },
});

export default template({
  id: "firecrawl",
  version: 1,
  appVersion: "2.11",
  name: "Firecrawl",
  description: "An API that scrapes and crawls websites into clean markdown for LLMs, with a headless browser, workers and an API key in front.",
  category: "ai",
  icon: "firecrawl",
  inputs: [
    input.secret("API_KEY", {
      label: "API key",
      hint: "Your apps send this as Authorization: Bearer <key>. Use at least 16 characters, such as fc- and a long random string.",
    }),
    input.secret("OPENAI_API_KEY", {
      label: "OpenAI API key",
      hint: "Optional. Turns on extract and JSON output.",
      required: false,
    }),
    input.string("OPENAI_BASE_URL", {
      label: "OpenAI-compatible base URL",
      hint: "Optional. For a provider other than OpenAI, such as https://openrouter.ai/api/v1.",
    }),
    input.string("MODEL_NAME", {
      label: "Model name",
      hint: "Optional. The model extract uses, such as gpt-4o-mini.",
    }),
  ],
  services: [gate, api, worker, nuqWorker, playwright, db.service, cache.service],
  volumes: [...db.volumes, ...cache.volumes],
  configs: [
    config("gate", [{ name: "Caddyfile", content: file("Caddyfile") }], [{ service: "firecrawl", path: "/etc/firecrawl" }]),
    config(
      "nuq-schema",
      [
        { name: "nuq.sql", content: file("nuq.sql") },
        { name: "nuq-schema.js", content: file("nuq-schema.js") },
        { name: "LICENSE", content: file("LICENSE") },
      ],
      [{ service: "api", path: "/etc/firecrawl" }],
    ),
  ],
  groups: [group("Firecrawl", ["firecrawl", "api", "worker", "nuq-worker", "playwright", "postgres", "redis"])],
});

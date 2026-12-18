import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["litellm", "ai", "llm", "gateway", "openai", "proxy"],
  website: "https://www.litellm.ai",
  repository: "https://github.com/BerriAI/litellm",
  docs: "https://docs.litellm.ai/docs/simple_proxy",
  author: "getployz",
  primaryKeyword: "litellm self hosted",
  secondaryKeywords: [
    "self host litellm",
    "litellm proxy docker",
    "litellm postgres",
    "open source llm gateway",
    "openai compatible proxy",
  ],
  title: "Self-host LiteLLM, the open-source LLM gateway",
  summary: "Run the LiteLLM proxy with PostgreSQL and Redis on your own server: one OpenAI-compatible API for 100+ model providers, with virtual keys and budgets.",
  about: "LiteLLM is a gateway that sits between your apps and your model providers. Your apps call one OpenAI-compatible API, and LiteLLM routes each request to OpenAI, Anthropic, Gemini, Bedrock, Azure, Ollama or any of 100+ other providers, with fallbacks and load balancing between them.\n\nYou hand out virtual keys instead of your provider keys, and each key can carry its own budget, rate limits and model list. LiteLLM tracks tokens and spend per key, team and model for every model it has prices for, which covers the major providers.\n\nThis template runs the LiteLLM proxy and admin UI with PostgreSQL for models, keys and spend logs, and Redis so rate limits and budgets hold across more than one replica.",
  replaces: [
    {
      name: "OpenRouter",
      url: "https://openrouter.ai/pricing",
      price: "a 5.5% fee on credit purchases",
    },
    {
      name: "Portkey",
      url: "https://portkey.ai/pricing",
      price: "from $49 a month",
    },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Model calls are billed by your model providers.",
  },
  firstSteps: [
    "Open your LiteLLM address, shown on the service in the dashboard. It opens the admin UI's sign-in page.",
    "Sign in with the username `admin` and the **Admin password** you chose when you installed the template.",
    "Go to **Model Management**, open the **Add Model** tab, pick your provider and models, paste the provider's API key, then choose **Test Connect** and **Add Model**.",
    "Try the model in **Playground**, then create a key for your app under **Virtual Keys** > **Create New Key**. Copy it, because it's shown only once.",
    "Point any OpenAI SDK at your LiteLLM address as its base URL, with the virtual key as its API key.",
  ],
  faqs: [
    {
      q: "Is self-hosted LiteLLM free?",
      a: "Yes. The LiteLLM proxy is open source under the MIT license, so you pay for the server and for the model calls your providers bill you. A few enterprise features, such as SSO for more than 5 users and audit logs, need a LiteLLM Enterprise license.",
    },
    {
      q: "Why isn't the Ployz login in front of it?",
      a: "Your apps call the OpenAI-compatible API with LiteLLM virtual keys, and a sign-in page in front of the address would block them. The admin UI keeps its own login: `admin` with the password you chose at install, and any users you invite under **Internal Users**.",
    },
    {
      q: "I forgot the admin password. How do I change it?",
      a: "Open the litellm service in the dashboard, set a new value for `UI_PASSWORD` under Variables, and deploy. Your models, keys and spend logs stay in PostgreSQL.",
    },
    {
      q: "Why does the admin UI show a warning about environment credentials?",
      a: "The `admin` login comes from a variable, so LiteLLM reminds you to give each admin their own account. Invite yourself under **Internal Users** with the **Admin** role, set your password from the invite link, and sign in with your email from then on.",
    },
    {
      q: "Can I use models on my own servers?",
      a: "Yes. Deploy the Ollama template, give the litellm service a variable `OLLAMA_BASE_URL` whose value is `${{ ollama.OLLAMA_BASE_URL }}`, and deploy. Then add a model in LiteLLM with the provider **Ollama**, the model's name, such as `llama3.2:3b`, and the API base `os.environ/OLLAMA_BASE_URL`, and choose **Add Model**. **Test Connect** doesn't read variables, so skip it and try the model in **Playground**. Requests to it stay on your servers.",
    },
    {
      q: "Where are my provider keys kept?",
      a: "In PostgreSQL, encrypted with a salt key the template generates at install. The salt key never changes, because a new one would make every stored provider key unreadable. Models, virtual keys, teams and spend logs are in PostgreSQL too, so they survive redeploys.",
    },
    {
      q: "What is Redis for?",
      a: "LiteLLM keeps rate-limit and budget counters in Redis, so they hold when you run more than one LiteLLM replica. The LiteLLM service keeps nothing on disk, so you can add replicas from the dashboard.",
    },
  ],
  license: "MIT",
  verified: "2026-12-10",
  pairsWith: [
    "open-webui",
    "ollama",
    "n8n",
    "phoenix",
  ],
};

import { config, group, hex, input, inputRef, postgres, redis, service, template } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "litellm" });
const cache = redis("redis");

const proxyConfig = config(
  "litellm-config",
  [{ name: "config.yaml", content: "general_settings:\n  coordination_redis:\n    url: os.environ/REDIS_URL\n" }],
  [{ service: "litellm", path: "/etc/litellm" }],
);

const app = service("litellm", {
  image: "ghcr.io/berriai/litellm:v1.113.1",
  template: { id: "litellm", version: 5 },
  startCommand: ["--config", "/etc/litellm/config.yaml"],
  healthcheck: { path: "/health/readiness", port: 4000, timeoutSeconds: 300 },
  public: { port: 4000 },
  env: {
    DATABASE_URL: db.env.DATABASE_URL,
    REDIS_URL: cache.env.REDIS_URL,
    STORE_MODEL_IN_DB: "True",
    LITELLM_MASTER_KEY: hex(32),
    LITELLM_SALT_KEY: hex(32),
    UI_USERNAME: "admin",
    UI_PASSWORD: inputRef("ADMIN_PASSWORD"),
    PROXY_BASE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    DOCS_URL: "/docs",
    ROOT_REDIRECT_URL: "/ui/",
  },
});

export default template({
  id: "litellm",
  version: 5,
  requires: ["healthcheck_port"],
  appVersion: "1.113",
  name: "LiteLLM",
  description: "An OpenAI-compatible gateway to 100+ model providers with virtual keys, budgets and spend tracking, backed by PostgreSQL and Redis.",
  category: "ai",
  icon: "litellm",
  inputs: [
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "You sign in to the LiteLLM admin UI as admin with this password.",
      minLength: 12,
    }),
  ],
  services: [app, db.service, cache.service],
  volumes: [...db.volumes, ...cache.volumes],
  configs: [proxyConfig],
  groups: [group("LiteLLM", ["litellm", "postgres", "redis"])],
});

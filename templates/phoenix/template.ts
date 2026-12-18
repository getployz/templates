import type { TemplateMeta } from "../../src/meta.ts";
import { group, hex, postgres, service, template } from "../../src/helpers.ts";

const version = 1;

const db = postgres("postgres", { database: "phoenix" });

/**
 * Phoenix keeps its own accounts: it starts with `admin@localhost` / `admin` and makes that account set a new password
 * on its first sign-in, and apps send traces to the same public address with an API key, so it gets no Ployz login.
 * Traces, datasets, prompts and users live in PostgreSQL, so the app service keeps no volume. With no SMTP set up,
 * Phoenix hides the forgot-password form and sends no mail.
 */
const app = service("phoenix", {
  image: "arizephoenix/phoenix:23",
  template: { id: "phoenix", version },
  healthcheck: { path: "/healthz", port: 6006, timeoutSeconds: 180 },
  public: { port: 6006 },
  env: {
    PHOENIX_SQL_DATABASE_URL: db.env.DATABASE_URL,
    PHOENIX_ENABLE_AUTH: "true",
    PHOENIX_SECRET: hex(32),
    PHOENIX_USE_SECURE_COOKIES: "true",
    PHOENIX_ROOT_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    PHOENIX_CSRF_TRUSTED_ORIGINS: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    PHOENIX_TELEMETRY_ENABLED: "false",
  },
});

export default template({
  id: "phoenix",
  version,
  requires: ["healthcheck_port"],
  appVersion: "23",
  name: "Arize Phoenix",
  description: "LLM tracing and evals with Arize Phoenix: trace your AI app over OpenTelemetry, test prompts in the playground and score outputs, on PostgreSQL.",
  category: "ai",
  icon: "phoenix",
  services: [app, db.service],
  volumes: [...db.volumes],
  groups: [group("Phoenix", ["phoenix", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["phoenix", "arize", "llm", "observability", "tracing", "evals", "opentelemetry", "openinference", "prompt playground", "ai"],
  website: "https://phoenix.arize.com",
  repository: "https://github.com/Arize-ai/phoenix",
  docs: "https://arize.com/docs/phoenix",
  author: "getployz",
  primaryKeyword: "arize phoenix self hosted",
  secondaryKeywords: [
    "self host arize phoenix",
    "arize phoenix docker",
    "phoenix llm observability",
    "deploy arize phoenix",
    "llm tracing self hosted",
    "langsmith alternative",
  ],
  title: "Self-host Arize Phoenix: LLM tracing, evals and prompt playground",
  summary: "Run Arize Phoenix on PostgreSQL on a server you rent: trace your LLM app over OpenTelemetry, run evals and test prompts, with your data kept on your server.",
  about:
    "Arize Phoenix is an LLM observability and evaluation app. Your AI app sends traces over OpenTelemetry, with Phoenix's OpenInference instrumentation for OpenAI, Anthropic, LangChain, LlamaIndex, the Vercel AI SDK, CrewAI and many more, and each LLM call, tool call, retrieval and agent step shows up with its inputs, outputs, tokens, cost and latency. On top of the traces you build datasets, run experiments, score outputs with LLM-as-a-judge evals and human annotations, version prompts, and try them against any model in the prompt playground.\n\nThis template runs Phoenix 23 on PostgreSQL with Phoenix's own accounts turned on. It starts with one admin account that asks you for a new password on first sign-in, and your apps send traces to the same address with an API key you create in Phoenix.",
  replaces: [
    {
      name: "Arize AX Pro",
      url: "https://arize.com/pricing/",
      price: "$50 a month for 50,000 spans and 30 days of retention",
    },
    {
      name: "LangSmith Plus",
      url: "https://www.langchain.com/pricing",
      price: "$39 per seat a month",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 2,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Phoenix address, shown on the phoenix service in the dashboard, once the deploy finishes.",
    "Sign in with the email `admin@localhost` and the password `admin`. Phoenix asks you for a new password straight away; choose one only you know, then sign in again with it.",
    "Open **Settings** → **API Keys** and create a **System Key**. Copy it: Phoenix shows it once.",
    "Point your app at Phoenix: set `PHOENIX_COLLECTOR_ENDPOINT` to your Phoenix address and `PHOENIX_API_KEY` to the key, add `arize-phoenix-otel` and the OpenInference instrumentation for your LLM library, and run it once. The trace shows up under **Tracing** within seconds.",
  ],
  faqs: [
    {
      q: "Is self-hosted Arize Phoenix free?",
      a: "Yes, for your own use. Phoenix is free to self-host with every feature and no limit on users, traces or retention, so you pay only for the server. It's source-available under the Elastic License 2.0 rather than open source: you can run it and change it, but not sell it to others as a hosted service.",
    },
    {
      q: "How do I sign in the first time?",
      a: "With the email `admin@localhost` and the password `admin`. Phoenix makes that account set a new password before anything else, so sign in as soon as the deploy finishes. The admin's email stays `admin@localhost`; Phoenix doesn't let anyone change an email address, so add yourself as another admin under **Settings** → **Users** if you want your own.",
    },
    {
      q: "How do I add teammates?",
      a: "As an admin, open **Settings** → **Users** → **Add User**, enter their email and a password, and pick a role: Admin, Member or Viewer. Share the password with them; they can change it under their profile. Without email set up, Phoenix doesn't send invites.",
    },
    {
      q: "How do I send traces from my app?",
      a: "Create a System Key under **Settings** → **API Keys**. In Python, `pip install arize-phoenix-otel openinference-instrumentation-openai`, set `PHOENIX_COLLECTOR_ENDPOINT=https://<your phoenix address>` and `PHOENIX_API_KEY=<key>`, then call `phoenix.otel.register(auto_instrument=True)`. In TypeScript, use `@arizeai/phoenix-otel`. Any OpenTelemetry exporter works too: send OTLP over HTTP to `https://<your phoenix address>/v1/traces` with the header `Authorization: Bearer <key>`. An app on a service in the same environment can use the private address instead, `http://${{ phoenix.PLOYZ_PRIVATE_DOMAIN }}:6006`, and still needs the key.",
    },
    {
      q: "Can I use the prompt playground and LLM evals?",
      a: "Yes. Add your provider's API key under **Settings** → **AI Providers** (OpenAI, Anthropic, Google, AWS Bedrock, Azure OpenAI and others), or a custom provider with an OpenAI-compatible base URL such as a LiteLLM or Ollama on your Servers. Phoenix keeps the keys encrypted in PostgreSQL. The playground and LLM-as-a-judge evaluators then call that model, and each playground run is saved as a trace.",
    },
    {
      q: "I forgot my password. How do I get back in?",
      a: "Another admin can reset it under **Settings** → **Users**. Phoenix sends password-reset emails only when email is set up: add `PHOENIX_SMTP_HOSTNAME`, `PHOENIX_SMTP_PORT`, `PHOENIX_SMTP_USERNAME`, `PHOENIX_SMTP_PASSWORD` (as a Sealed variable) and `PHOENIX_SMTP_MAIL_FROM` on the phoenix service and deploy, and **Forgot password** appears on the sign-in page.",
    },
    {
      q: "How long does Phoenix keep my traces?",
      a: "Forever, until you change it. In Phoenix, open **Settings** → **Data Retention** and edit the Default policy, or add a policy for some projects, such as deleting traces older than 30 days. The PostgreSQL volume starts at 5 GB; grow it under its **Settings** → **Storage limit** in the dashboard.",
    },
    {
      q: "Where does Phoenix keep my data?",
      a: "Everything, traces, datasets, experiments, prompts, users and provider keys, is in PostgreSQL, on its own volume. The phoenix service keeps nothing on disk, so it can move between Servers.",
    },
    {
      q: "Phoenix or Langfuse: which should I pick?",
      a: "Both trace LLM apps, run evals and manage prompts. Phoenix is one container on PostgreSQL, built on OpenTelemetry and OpenInference, with a strong evals library and notebook workflow; it's under the Elastic License 2.0. Langfuse runs on PostgreSQL, ClickHouse, Redis and S3, scales further, and is MIT open source. Pick Phoenix for a light, single-service setup; pick Langfuse for large trace volumes.",
    },
  ],
  pairsWith: ["langfuse", "litellm", "open-webui", "ollama"],
  license: "Elastic-2.0",
  licenseNote: "Phoenix is source-available under the Elastic License 2.0: you can use, change and self-host it for free, but not offer it to others as a hosted or managed service.",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 597,
    services: {
      phoenix: 526,
      postgres: 71,
    },
    diskMb: 17,
  },
};

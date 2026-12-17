import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["mem0", "openmemory", "ai memory", "agents", "llm", "rag", "pgvector"],
  website: "https://mem0.ai",
  repository: "https://github.com/mem0ai/mem0",
  docs: "https://docs.mem0.ai/open-source/overview",
  author: "getployz",
  primaryKeyword: "mem0 self hosted",
  secondaryKeywords: [
    "self host mem0",
    "mem0 server",
    "openmemory self hosted",
    "mem0 docker",
    "ai agent memory",
  ],
  title: "Self-host Mem0: a memory server for AI agents and apps",
  summary: "Run the Mem0 server with its dashboard and PostgreSQL on a server you rent. Long-term memory for your AI agents over a REST API, with your own OpenAI key.",
  about: "Mem0 gives AI agents and assistants a long-term memory. Your app sends it conversations; Mem0 asks a model to pull out the facts worth keeping, such as \"prefers vegetarian food\" or \"works in Berlin\", stores them with embeddings, and updates or forgets them as new messages contradict them. Before the next reply, your app searches those memories by meaning for the user, agent or run it's talking to and puts the relevant ones in the prompt.\n\nThis template runs Mem0's self-hosted server, the successor to the OpenMemory server: its REST API, the dashboard where you browse memories and entities, manage API keys, change the model and watch requests, and PostgreSQL with pgvector holding both its accounts and the memories. It uses OpenAI for extraction and embeddings by default, with your key, and can switch to Anthropic or Gemini from the dashboard. Hosting it yourself keeps your users' memories on your server instead of a hosted memory platform, with no per-request bill beyond your model provider's.",
  replaces: [
    {
      name: "Mem0 Platform",
      url: "https://mem0.ai/pricing",
      price: "Usage-based past 50,000 adds and 10,000 retrievals a month",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Your OpenAI usage is billed by OpenAI: each memory add makes one or two model calls and an embedding.",
  },
  firstSteps: [
    "Ployz builds Mem0's server and dashboard from Mem0's GitHub repository on the first deploy, which takes a few minutes. Your Mem0 address is on the **dashboard** service in the dashboard; the **mem0** service's address is the API your apps call.",
    "Open the dashboard address and create the admin account. Whoever finishes this form first becomes the admin, and Mem0 allows only one, so do it right after the deploy.",
    "Go through the setup wizard: keep OpenAI or pick another provider and model, then choose **Generate API Key** and copy the key it shows once.",
    "Describe what you'll use Mem0 for, run the quick test, and open **Memories** to see the facts Mem0 pulled out of the test message.",
    "From your app, send conversations to `POST https://your-api-address/memories` with the header `X-API-Key: <your key>` and a `user_id`, and find them again with `POST /search`. The API's own docs are at `/docs` on the mem0 address.",
  ],
  faqs: [
    {
      q: "Is self-hosted Mem0 free?",
      a: "Yes. Mem0's server is open source under the Apache 2.0 license, so you pay for the server and for your model provider's API calls, not for Mem0.",
    },
    {
      q: "Is this OpenMemory?",
      a: "It's what replaced it. Mem0 retired the OpenMemory server from its repository in July 2026 and ships this self-hosted server instead, with the same idea: a memory API backed by a vector store, and a dashboard to see and manage what's remembered. The name OpenMemory now belongs to Mem0's tool for moving coding-agent sessions between tools.",
    },
    {
      q: "Who can reach my Mem0?",
      a: "Anyone can open its addresses, but nothing works without signing in. The dashboard needs the admin's email and password, and the API needs an API key in the `X-API-Key` header, or a dashboard session. Mem0 allows one admin, created in the setup form, and refuses a second sign-up.",
    },
    {
      q: "Why isn't the Ployz login in front of it?",
      a: "Mem0 keeps its own admin account and API keys, and your apps call its API with a key, so a Ployz sign-in in front of it would block them.",
    },
    {
      q: "Can I use Anthropic, Gemini or another model?",
      a: "Yes. In the setup wizard or later under **Configuration**, pick Anthropic or Gemini for the model, and OpenAI or Gemini for embeddings, and paste that provider's key. Mem0 saves the change in its database, so it stays across redeploys. Mem0 still reads the OpenAI key from the install at every start, so leave it in place even if you stop using OpenAI.",
    },
    {
      q: "I forgot the admin password. How do I get back in?",
      a: "Mem0 sends no email, so there's no reset link. On the mem0 service under Variables, add `EMAIL` with your admin email and `PASSWORD` as Sealed with a new password of at least 8 characters, then deploy. The template's pre-deploy step sets that password whenever `EMAIL` is set. Sign in, then delete both variables. Signed in, you change your password under **Settings**.",
    },
    {
      q: "Where are memories kept?",
      a: "In PostgreSQL with pgvector, on the postgres-data volume: the memories and their embeddings, the admin account, API keys, your model settings and the request log. Mem0's history of changes to each memory is a small SQLite file on the mem0-history volume. Both stay across restarts and redeploys. Each deploy also deletes request-log entries older than 30 days.",
    },
    {
      q: "Does Mem0 send telemetry?",
      a: "Not from this template. Mem0's server sends an anonymous event when the admin is created and when setup finishes, unless `MEM0_TELEMETRY` is `false`, which the template sets.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-18",
  pairsWith: [
    "n8n",
    "open-webui",
    "litellm",
  ],
};

import { base64, group, input, inputRef, postgres, ref, service, template, volume } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "mem0", vectorchord: true });

const api = service("mem0", {
  repository: { repository: "mem0ai/mem0", branch: "main", rootDir: "/server" },
  build: { method: "dockerfile" },
  template: { id: "mem0", version: 1 },
  startCommand: ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"],
  preDeployCommand: "alembic upgrade head && python scripts/prune_request_logs.py && if [ -n \"$EMAIL\" ]; then python scripts/reset_admin_password.py; fi",
  preDeployTimeout: 300,
  healthcheck: { path: "/openapi.json", port: 8000, timeoutSeconds: 300 },
  public: { port: 8000 },
  env: {
    PYTHONPATH: "/app",
    POSTGRES_HOST: db.env.PGHOST,
    POSTGRES_PORT: db.env.PGPORT,
    POSTGRES_DB: db.env.PGDATABASE,
    POSTGRES_USER: db.env.PGUSER,
    POSTGRES_PASSWORD: db.env.PGPASSWORD,
    APP_DB_NAME: db.env.PGDATABASE,
    OPENAI_API_KEY: inputRef("OPENAI_API_KEY"),
    JWT_SECRET: base64(48),
    DASHBOARD_URL: `https://${ref("dashboard", "PLOYZ_PUBLIC_DOMAIN")}`,
    MEM0_TELEMETRY: "false",
  },
});

const dashboard = service("dashboard", {
  repository: { repository: "mem0ai/mem0", branch: "main", rootDir: "/server/dashboard" },
  build: { method: "dockerfile" },
  healthcheck: { path: "/api/health", port: 3000, timeoutSeconds: 120 },
  public: { port: 3000 },
  env: {
    NEXT_PUBLIC_API_URL: `https://${ref("mem0", "PLOYZ_PUBLIC_DOMAIN")}`,
    API_INTERNAL_URL: "http://${{ mem0.PLOYZ_PRIVATE_DOMAIN }}:8000",
    NEXT_PUBLIC_INSTANCE_NAME: "Mem0",
  },
});

export default template({
  id: "mem0",
  version: 1,
  requires: ["repository", "healthcheck_port"],
  appVersion: "main",
  name: "Mem0",
  description: "Long-term memory for AI agents: Mem0's REST API and dashboard on PostgreSQL with pgvector, using your OpenAI key.",
  category: "ai",
  icon: "mem0",
  inputs: [
    input.secret("OPENAI_API_KEY", {
      label: "OpenAI API key",
      hint: "Mem0 uses it to pull facts out of conversations and embed them. Create one at platform.openai.com under API keys.",
      minLength: 20,
    }),
  ],
  services: [api, dashboard, db.service],
  volumes: [volume("history", [{ service: "mem0", path: "/app/history" }], { sizeGb: 1 }), ...db.volumes],
  configs: db.configs,
  groups: [group("Mem0", ["mem0", "dashboard", "postgres"])],
});

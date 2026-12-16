import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["langflow", "ai", "llm", "agents", "rag", "low-code"],
  website: "https://www.langflow.org",
  repository: "https://github.com/langflow-ai/langflow",
  docs: "https://docs.langflow.org",
  author: "getployz",
  primaryKeyword: "langflow self hosted",
  secondaryKeywords: [
    "self host langflow",
    "langflow docker",
    "langflow postgres",
    "visual ai agent builder",
    "open source llm workflow builder",
  ],
  title: "Self-host Langflow, the visual builder for AI agents",
  summary: "Run Langflow with PostgreSQL on a server you rent: build AI agents and RAG flows on a canvas, then call them from your apps over its API.",
  about: "Langflow is a visual editor for AI apps. You drag model, prompt, tool, vector store and agent components onto a canvas, wire them together, try the flow in its Playground, and call it from your own code over a REST API.\n\nIts hosted cloud closed in April 2026, so self-hosting is how you run it now. This template runs Langflow with PostgreSQL for flows and users, keeps uploaded files and knowledge bases on a small volume, and puts the editor behind your Ployz login.",
  minServer: {
    memoryGb: 4,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Model calls are billed by your model provider.",
  },
  firstSteps: [
    "Open your Langflow address, shown on the service in the dashboard, and choose **Continue with Ployz**. Langflow opens signed in; its own login is off.",
    "Choose **Create first flow**, then pick a template such as **Simple Agent**, or close the welcome panel and add components from the sidebar.",
    "Add your model provider's API key under **Configure Model Providers**, then open the **Playground** to try the flow.",
    "To call the flow from your app, create a key under **Settings → Langflow API Keys** and use the code under **Share → API access**.",
  ],
  faqs: [
    {
      q: "Is self-hosted Langflow free?",
      a: "Yes. Langflow is open source under the MIT license, so you pay only for the server and for the model calls your flows make.",
    },
    {
      q: "Who can open my Langflow?",
      a: "Only members of your Ployz organization reach the editor. Langflow's own login is off, so everyone who passes the Ployz login works as the same Langflow user. The Ployz login guards the public address only: any other service on your servers can reach Langflow on the private network without a login, so run only services you trust on them.",
    },
    {
      q: "Can my apps call a flow without the Ployz login?",
      a: "Yes. The run, webhook and OpenAI-compatible responses endpoints (`/api/v1/run/`, `/api/v1/webhook/`, `/api/v1/responses`) skip the Ployz login, and Langflow asks for one of its API keys on each call. Create keys under **Settings → Langflow API Keys**. A **Shareable Playground** link opens only for members of your organization.",
    },
    {
      q: "Where are my flows kept?",
      a: "Flows, users, API keys and global variables are in PostgreSQL. Uploaded files and knowledge bases are on a 2 GB volume. Both survive redeploys.",
    },
  ],
  license: "MIT",
  verified: "2026-12-10",
  pairsWith: [
    "n8n",
    "postgres",
  ],
};

import { group, postgres, secret, service, template, volume } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "langflow" });

const app = service("langflow", {
  image: "langflowai/langflow:1.14.0",
  template: { id: "langflow", version: 4 },
  healthcheck: { path: "/health_check", port: 7860, timeoutSeconds: 300 },
  public: {
    port: 7860,
    login: { open: ["/api/v1/run/*", "/api/v1/webhook/*", "/api/v1/responses"] },
    appAuthOff: "`LANGFLOW_AUTO_LOGIN=true` turns Langflow's own login off and signs every visitor in as its one superuser. The open paths run flows and still need a Langflow API key.",
  },
  env: {
    LANGFLOW_HOST: "0.0.0.0",
    LANGFLOW_PORT: "7860",
    LANGFLOW_DATABASE_URL: db.env.DATABASE_URL,
    LANGFLOW_AUTO_LOGIN: "true",
    LANGFLOW_SKIP_AUTH_AUTO_LOGIN: "false",
    LANGFLOW_SECRET_KEY: secret(43, "A-Za-z0-9_-"),
    LANGFLOW_CONFIG_DIR: "/app/data/.langflow",
  },
});

export default template({
  id: "langflow",
  version: 4,
  requires: ["login", "healthcheck_port"],
  appVersion: "1.14",
  name: "Langflow",
  description: "Build AI agents and RAG flows on a visual canvas and serve them over an API, backed by PostgreSQL.",
  category: "ai",
  icon: "langflow",
  services: [app, db.service],
  volumes: [
    volume("langflow-data", [{ service: "langflow", path: "/app/data" }], { sizeGb: 2 }),
    ...db.volumes,
  ],
  groups: [group("Langflow", ["langflow", "postgres"])],
});

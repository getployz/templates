import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["activepieces", "automation", "workflows", "zapier alternative", "ai agents", "mcp"],
  website: "https://www.activepieces.com",
  repository: "https://github.com/activepieces/activepieces",
  docs: "https://www.activepieces.com/docs",
  author: "getployz",
  primaryKeyword: "activepieces self hosted",
  secondaryKeywords: [
    "self host activepieces",
    "activepieces docker",
    "open source zapier alternative",
    "self hosted workflow automation",
    "activepieces postgres",
  ],
  title: "Self-host Activepieces, the open-source Zapier alternative",
  summary: "Run Activepieces with PostgreSQL and Redis on a server you rent: automate work across 600+ apps with flows, webhooks and AI agents.",
  about: "Activepieces is a no-code automation builder. A flow starts from a trigger, such as a new Gmail message, a schedule or a webhook, and runs steps across hundreds of apps, with branches, loops, code and AI agents along the way. Each app is a \"piece\", and the same pieces are also served to AI clients over MCP.\n\nThis template runs Activepieces with PostgreSQL for flows, runs and files, and Redis for its job queue, so the app itself keeps nothing on disk. Webhooks and app triggers use your app's public address out of the box. You keep Activepieces' own accounts: the first person to sign up owns it and invites everyone else.",
  replaces: [
    { name: "Zapier Professional", url: "https://zapier.com/pricing", price: "$19.99/month" },
    { name: "Activepieces Cloud", url: "https://www.activepieces.com/pricing", price: "Usage-based" },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Activepieces address, shown on the activepieces service in the dashboard. It opens on **Sign up**.",
    "Sign up with your name, email and a password. The first account owns this Activepieces and becomes its platform admin; after that, people join only by invitation.",
    "Choose **New flow** (or **Create** → **Flow**), pick a trigger such as **Schedule** or **Webhook**, and add a step from any app.",
    "Choose **Test** on each step, then **Publish**. Your flow runs on its own, and every run shows under **Runs**.",
  ],
  faqs: [
    {
      q: "Is self-hosted Activepieces free?",
      a: "Yes. The community edition is open source under the MIT license, with no limit on flows, runs or steps, so you pay only for the server and for any paid APIs your flows call.",
    },
    {
      q: "Who can sign in?",
      a: "Only Activepieces accounts. The first person to sign up owns the instance, so open the address and sign up right after your first deploy. Everyone else needs an invitation: use **Invite** in the sidebar, or **Platform Admin** → **Users**. Without email set up, Activepieces shows the invite link for you to send yourself.",
    },
    {
      q: "Do webhooks and app triggers work?",
      a: "Yes. The template sets Activepieces' public URL to your app's address, so webhook triggers and OAuth sign-ins to apps such as Google or Slack use it. If you add a custom domain, update `AP_FRONTEND_URL` on the activepieces service to match and deploy.",
    },
    {
      q: "Can Code steps install npm packages?",
      a: "No. The template runs Code steps in isolated V8 sandboxes (`AP_EXECUTION_MODE=SANDBOX_CODE_ONLY`), the mode Activepieces Cloud uses: a step can't read the server's files or settings, and it can't `require` packages. Plain JavaScript and the built-in pieces work.",
    },
    {
      q: "Where is my data kept?",
      a: "Flows, connections, run logs and uploaded files are in PostgreSQL, and app connections are encrypted with a key generated at install. Redis holds the job queue. Run data is kept for 30 days by default.",
    },
    {
      q: "Do knowledge bases work?",
      a: "Not on this database. Activepieces' knowledge bases and semantic piece search need the pgvector extension, which the PostgreSQL in this template doesn't include, so Activepieces skips them and uses keyword search. Flows, pieces and AI agents work as usual.",
    },
  ],
  license: "MIT",
  verified: "2026-12-10",
  pairsWith: [
    "n8n",
    "postgres",
    "redis",
  ],
};

import { group, hex, postgres, redis, service, template } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "activepieces" });
const cache = redis("redis");

const app = service("activepieces", {
  image: "ghcr.io/activepieces/activepieces:0.94.0",
  template: { id: "activepieces", version: 1 },
  healthcheck: { path: "/api/v1/health", timeoutSeconds: 300 },
  public: { port: 80 },
  env: {
    AP_ENVIRONMENT: "prod",
    AP_FRONTEND_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    AP_ENCRYPTION_KEY: hex(16),
    AP_JWT_SECRET: hex(32),
    AP_POSTGRES_URL: db.env.DATABASE_URL,
    AP_REDIS_URL: cache.env.REDIS_URL,
    AP_EXECUTION_MODE: "SANDBOX_CODE_ONLY",
    AP_TELEMETRY_ENABLED: "false",
  },
});

export default template({
  id: "activepieces",
  version: 1,
  appVersion: "0.94",
  name: "Activepieces",
  description: "Automate work across hundreds of apps with flows, webhooks and AI agents, backed by PostgreSQL and Redis.",
  category: "automation",
  icon: "activepieces",
  services: [app, db.service, cache.service],
  volumes: [...db.volumes, ...cache.volumes],
  groups: [group("Activepieces", ["activepieces", "postgres", "redis"])],
});

import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["activepieces", "automation", "workflows", "zapier alternative", "webhooks", "ai"],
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
  summary: "Run Activepieces with PostgreSQL and Redis on a server you rent: automate work across hundreds of apps with flows, webhooks, code and AI steps.",
  about: "Activepieces is a no-code automation builder. A flow starts from a trigger, such as a new Gmail message, a schedule or a webhook, and runs steps across hundreds of apps, with branches, loops, code and AI steps along the way. Each app is a \"piece\", and you can write your own.\n\nThis template runs Activepieces with PostgreSQL for flows, runs and files, and Redis for its job queue, so the app itself needs no volume. Webhooks and app triggers use your app's public address out of the box. You keep Activepieces' own accounts: the first person to sign up owns it and invites everyone else.",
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
    "Under **Build a Flow**, choose **Start from scratch**, pick a trigger such as **Catch Webhook** or **Schedule**, then add a step from any app with **+**.",
    "Choose **Publish**. The flow turns on and runs on its own, and every run shows under **Runs**. A webhook flow's address is shown on its trigger.",
  ],
  faqs: [
    {
      q: "Is self-hosted Activepieces free?",
      a: "Yes. The community edition is open source under the MIT license, with no limit on flows, runs or steps, so you pay only for the server and for any paid APIs your flows call.",
    },
    {
      q: "Activepieces or n8n: which should I pick?",
      a: "Both are automation tools you can self-host. Activepieces aims at the whole team, with a simpler builder, ready-made pieces and an open-source, MIT-licensed core. [n8n](/templates/n8n) gives developers more control, with code nodes, branching and a big library of integrations; it's source-available under its Sustainable Use License rather than open source. Pick Activepieces when non-developers build the flows, and n8n when developers do.",
    },
    {
      q: "Who can sign in?",
      a: "Only Activepieces accounts. The first person to sign up owns the instance, so open the address and sign up right after your first deploy. Everyone else needs an invitation: open **Platform Admin** → **Users** → **Invite**. Without email set up, Activepieces shows the invite link for you to send yourself.",
    },
    {
      q: "Do webhooks and app triggers work?",
      a: "Yes. The template sets Activepieces' public URL to your app's address, so webhook triggers and OAuth sign-ins to apps such as Google or Slack use it. If you add a custom domain, deploy again and Activepieces switches to it; flows that gave their webhook address to another app need the new one there.",
    },
    {
      q: "What can Code steps do?",
      a: "Code steps run JavaScript or TypeScript on Deno, Activepieces' default. They can call APIs and use npm packages, but they don't get Activepieces' settings or secrets, write files only to a temporary folder and can't start programs. Anyone who can edit flows can run code there, so invite only people you trust.",
    },
    {
      q: "Where is my data kept?",
      a: "Flows, connections, run logs and uploaded files are in PostgreSQL, and app connections are encrypted with a key generated at install. Redis holds the job queue. Run data is kept for 30 days by default.",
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
  template: { id: "activepieces", version: 2 },
  healthcheck: { path: "/api/v1/health", timeoutSeconds: 300 },
  public: { port: 80 },
  env: {
    AP_ENVIRONMENT: "prod",
    AP_FRONTEND_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    AP_ENCRYPTION_KEY: hex(16),
    AP_JWT_SECRET: hex(32),
    AP_POSTGRES_URL: db.env.DATABASE_URL,
    AP_REDIS_URL: cache.env.REDIS_URL,
    AP_EXECUTION_MODE: "UNSANDBOXED",
    AP_TELEMETRY_ENABLED: "false",
  },
});

export default template({
  id: "activepieces",
  version: 2,
  appVersion: "0.94",
  name: "Activepieces",
  description: "Automate work across hundreds of apps with flows, webhooks, code and AI steps, backed by PostgreSQL and Redis.",
  category: "automation",
  icon: "activepieces",
  services: [app, db.service, cache.service],
  volumes: [...db.volumes, ...cache.volumes],
  groups: [group("Activepieces", ["activepieces", "postgres", "redis"])],
});

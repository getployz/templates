import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["n8n", "automation", "workflows", "ai"],
  website: "https://n8n.io",
  repository: "https://github.com/n8n-io/n8n",
  docs: "https://docs.n8n.io",
  author: "getployz",
  primaryKeyword: "n8n self hosted",
  secondaryKeywords: [
    "self host n8n",
    "n8n hosting",
    "n8n docker",
    "n8n vps",
    "deploy n8n",
  ],
  title: "Self-host n8n on your own server",
  summary: "Run n8n with PostgreSQL on a server you rent, with an https address for webhooks. No execution limits, and Ployz is free on your own servers.",
  about: "n8n is a workflow automation tool. You connect apps, APIs and AI models on a canvas, and n8n runs the workflow on a schedule, from a webhook or when you click.\n\nSelf-hosting suits you if you run many workflows or long ones, since a self-hosted n8n has no execution limit and the server is the whole bill. This template stores workflows and run history in PostgreSQL and gives n8n an https address, which services like Stripe and GitHub need before they'll send webhooks.",
  replaces: [
    {
      name: "n8n Cloud Starter",
      url: "https://n8n.io/pricing/",
      price: "€20 a month, billed yearly, for 2,500 executions",
    },
    {
      name: "n8n Cloud Pro",
      url: "https://n8n.io/pricing/",
      price: "€50 a month, billed yearly",
    },
    {
      name: "Zapier Professional",
      url: "https://zapier.com/pricing",
      price: "From $19.99 a month for 750 tasks",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your n8n address, shown on the service in the dashboard, and choose **Continue with Ployz**.",
    "Create the n8n owner account. The first person to sign up becomes the owner.",
    "Add credentials for the apps your workflows use. n8n encrypts them with a key the template generated for you.",
    "Build a workflow with a Webhook trigger. Its production URL uses your https address, so you can paste it into the service that calls it.",
  ],
  faqs: [
    {
      q: "Is self-hosted n8n free?",
      a: "Yes, for your own use. n8n's Sustainable Use License lets you run it for your own business or personal workflows without paying n8n. Read the [license](https://docs.n8n.io/sustainable-use-license/) before you sell n8n as a service to others. Your hosting provider bills you for the server.",
    },
    {
      q: "Do n8n webhooks work with this template?",
      a: "Yes. The template gives n8n an https address and sets `WEBHOOK_URL` to it, so webhook triggers show a URL other services can reach.",
    },
    {
      q: "Who can open my n8n?",
      a: "Only members of your Ployz organization reach the editor: the address asks for your Ployz login before n8n's own. Webhooks, forms and MCP triggers (`/webhook/`, `/webhook-test/`, `/webhook-waiting/`, `/form/`, `/form-test/`, `/form-waiting/`, `/mcp/`, `/mcp-test/`) stay open, so other services and the people filling in your forms can still reach them. n8n's public REST API under `/api/` needs the Ployz login.",
    },
    {
      q: "How do I set the timezone for scheduled workflows?",
      a: "Pass it when you install, as in `ployz template install n8n --set TIMEZONE=Europe/Berlin`. It sets n8n's default timezone, which Schedule triggers use.",
    },
    {
      q: "Is there a limit on executions?",
      a: "n8n sets none when you host it yourself. How many workflows you can run at once depends on your server's CPU and memory.",
    },
  ],
  pairsWith: [
    "umami",
    "ghost",
    "grafana",
  ],
};

import { group, hex, input, inputRef, postgres, service, template, volume } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "n8n" });

const app = service("n8n", {
  image: "docker.io/n8nio/n8n:2",
  template: { id: "n8n", version: 4 },
  healthcheck: { path: "/healthz", timeoutSeconds: 60 },
  public: {
    port: 5678,
    login: {
      open: ["/webhook/*", "/webhook-test/*", "/webhook-waiting/*", "/form/*", "/form-test/*", "/form-waiting/*", "/mcp/*", "/mcp-test/*"],
    },
  },
  env: {
    PORT: "5678",
    N8N_HOST: "${{ PLOYZ_PUBLIC_DOMAIN }}",
    N8N_PORT: "5678",
    N8N_PROTOCOL: "https",
    WEBHOOK_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}/",
    N8N_ENCRYPTION_KEY: hex(32),
    DB_TYPE: "postgresdb",
    DB_POSTGRESDB_HOST: db.env.PGHOST!,
    DB_POSTGRESDB_PORT: db.env.PGPORT!,
    DB_POSTGRESDB_DATABASE: db.env.PGDATABASE!,
    DB_POSTGRESDB_USER: db.env.PGUSER!,
    DB_POSTGRESDB_PASSWORD: db.env.PGPASSWORD!,
    GENERIC_TIMEZONE: inputRef("TIMEZONE"),
  },
});

export default template({
  id: "n8n",
  version: 4,
  requires: ["login"],
  appVersion: "2",
  name: "n8n",
  description: "Automate workflows across your apps, APIs and AI models, backed by PostgreSQL.",
  category: "automation",
  icon: "n8n",
  inputs: [
    input.string("TIMEZONE", {
      label: "Timezone",
      hint: "Optional IANA timezone for scheduled workflows (e.g. America/New_York).",
      required: false,
    }),
  ],
  services: [app, db.service],
  volumes: [
    volume("n8n-data", [{ service: "n8n", path: "/home/node/.n8n" }]),
    db.volume,
  ],
  groups: [group("n8n", ["n8n", "postgres"])],
});

import { group, hex, input, inputRef, postgres, ref, secret, service, template, type EnvInput } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const image = "ghcr.io/huginn/huginn-single-process:v2026.11.30";

const db = postgres("postgres", { database: "huginn" });

const shared: Record<string, EnvInput> = {
  DATABASE_URL: db.env.DATABASE_URL,
  DO_NOT_CREATE_DATABASE: "true",
  TIMEZONE: "UTC",
};

const app = service("huginn", {
  image,
  template: { id: "huginn", version },
  healthcheck: { path: "/", port: 3000, timeoutSeconds: 300 },
  public: { port: 3000 },
  env: {
    ...shared,
    APP_SECRET_TOKEN: { value: hex(64), exported: true },
    DOMAIN: "${{ PLOYZ_PUBLIC_DOMAIN }}",
    INVITATION_CODE: secret(32),
    SEED_USERNAME: inputRef("ADMIN_USERNAME"),
    SEED_EMAIL: inputRef("ADMIN_EMAIL"),
    SEED_PASSWORD: inputRef("ADMIN_PASSWORD"),
  },
});

/** Runs scheduled Agents, event propagation and background jobs. Its init waits for the web service's migrations. */
const worker = service("worker", {
  image,
  healthcheck: { command: ["pgrep", "-f", "bin/threaded.rb"], timeoutSeconds: 300 },
  env: {
    ...shared,
    WORKER_CMD: "bin/threaded.rb",
    APP_SECRET_TOKEN: ref("huginn", "APP_SECRET_TOKEN"),
    DOMAIN: ref("huginn", "PLOYZ_PUBLIC_DOMAIN"),
  },
});

export default template({
  id: "huginn",
  version,
  requires: ["healthcheck_port"],
  appVersion: "2026.11.30",
  name: "Huginn",
  description: "Build agents that watch websites, feeds and APIs, then act on what they find: alerts, digests, webhooks and more, on PostgreSQL with a background worker.",
  category: "automation",
  icon: "huginn",
  inputs: [
    input.string("ADMIN_USERNAME", {
      label: "Admin username",
      hint: "The username you sign in to Huginn with. 3 to 190 letters, digits, dashes and underscores.",
      required: true,
      pattern: "[A-Za-z0-9_-]+",
      minLength: 3,
      maxLength: 190,
    }),
    input.string("ADMIN_EMAIL", { label: "Admin email", required: true, format: "email" }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "8 to 128 characters, with no spaces. You sign in to Huginn with it.",
      minLength: 8,
      maxLength: 128,
      pattern: "[^\\s]+",
    }),
  ],
  services: [app, worker, db.service],
  volumes: db.volumes,
  configs: db.configs,
  groups: [group("Huginn", ["huginn", "worker", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["huginn", "automation", "agents", "web scraping", "rss", "monitoring", "webhooks", "ifttt alternative", "zapier alternative"],
  website: "https://github.com/huginn/huginn",
  repository: "https://github.com/huginn/huginn",
  docs: "https://github.com/huginn/huginn/wiki",
  author: "getployz",
  primaryKeyword: "huginn self hosted",
  secondaryKeywords: [
    "self host huginn",
    "huginn docker",
    "open source ifttt alternative",
    "website change monitoring",
    "deploy huginn",
  ],
  title: "Self-host Huginn, agents that watch the web for you",
  summary: "Run Huginn on a server you rent: agents that watch websites, feeds and APIs and act for you, with alerts, digests and webhooks, on PostgreSQL.",
  about:
    "Huginn is an open-source system for building agents that do automated tasks online. Each agent does one job, such as fetching a web page and pulling values out of it, reading an RSS feed, receiving a webhook, checking the weather, or sending an email, a Slack message or an HTTP request. Agents pass events to each other, so you chain them into scenarios: watch a page for a price drop and email you, digest several feeds into one daily message, or turn incoming webhooks into calls to another API.\n\nIt suits people who want IFTTT or Zapier style automations they fully control, with no task limits and their data on their own server. This template runs the Huginn web app and its background worker on PostgreSQL, and creates your admin account from the details you enter at install, with Huginn's example agents ready to try.",
  replaces: [
    {
      name: "Zapier Professional",
      url: "https://zapier.com/pricing",
      price: "$19.99 a month for 750 tasks, billed yearly",
    },
    {
      name: "IFTTT Pro",
      url: "https://ifttt.com/plans",
      price: "$5.49 a month, billed yearly",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Huginn's two services use about 600 MB of memory together.",
  },
  firstSteps: [
    "Open your Huginn address, shown on the huginn service in the dashboard, once the deploy finishes. The first deploy sets up the database, which takes a minute or two.",
    "Choose **Login** and sign in with the admin username and password you chose when you added the template.",
    "Open **Agents** to see the example agents Huginn created for you. Open **XKCD Source**, choose **Actions** → **Run**, then open its **Events** to see the comic it fetched.",
    "Choose **New Agent** and pick a type such as **Website Agent** or **Rss Agent** to watch a page or feed you care about, then add an **Email Digest Agent** or **Post Agent** that receives its events.",
  ],
  faqs: [
    {
      q: "Is self-hosted Huginn free?",
      a: "Yes. Huginn is open source under the MIT license, with no limit on agents, events or users. You pay only for the server it runs on.",
    },
    {
      q: "Who can sign in to Huginn?",
      a: "People with a Huginn account. The template creates the admin account you named when you added it. Huginn's sign-up form asks for an invitation code, and the template sets it to a generated value nobody knows, so nobody can sign up on their own. Add people yourself under **Account** → **User Management** → **New User**.",
    },
    {
      q: "How do other services send events to Huginn?",
      a: "Add a **Webhook Agent**. Huginn shows the URL to post to on the agent's page, on your Huginn address, and the secret in that URL is what lets a request in, so Huginn needs no other login in front of it. **Data Output Agent** and **Liquid Output Agent** serve RSS, JSON or any page at addresses of the same kind.",
    },
    {
      q: "Why don't email agents and password-reset emails send?",
      a: "The template doesn't set up email. Add your SMTP server's details on both the huginn and huginn-worker services as `SMTP_SERVER`, `SMTP_PORT`, `SMTP_DOMAIN`, `SMTP_USER_NAME`, a Sealed `SMTP_PASSWORD` and `EMAIL_FROM_ADDRESS`, then deploy. Until then, **Forgot your password?** shows an error, and an admin can set a new password for anyone under **Account** → **User Management**.",
    },
    {
      q: "How do I change the time zone?",
      a: "Huginn shows times and runs scheduled agents in one time zone, UTC in this template. Set `TIMEZONE` on both the huginn and huginn-worker services to a Rails time zone name such as `Europe/Berlin` or `Eastern Time (US & Canada)`, then deploy.",
    },
    {
      q: "Can agents reach my other services?",
      a: "Yes. Agents run on your Server, so they can reach any address it can, including services in your Ployz projects by their private address. That's useful for a Post Agent that calls one of your APIs. Only give accounts to people you trust with that, or set `ENABLE_SMOKESCREEN=true` on both services to send agents' requests through Huginn's built-in proxy, which refuses private addresses.",
    },
    {
      q: "Where does Huginn keep my data?",
      a: "Agents, scenarios, events, logs and accounts all live in the PostgreSQL service. The huginn and huginn-worker services keep nothing on disk.",
    },
  ],
  license: "MIT",
  verified: "2026-12-18",
  pairsWith: ["n8n", "node-red", "ntfy", "miniflux"],
};

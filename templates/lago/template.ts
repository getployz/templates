import { readFileSync } from "node:fs";
import { config, group, hex, postgres, redis, ref, rustfs, service, template, type EnvInput } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const filesDir = "/etc/lago";
const file = (name: string) => readFileSync(new URL(`./files/${name}`, import.meta.url), "utf8");

const db = postgres("postgres", { database: "lago" });
const cache = redis("redis");
const s3 = rustfs("s3", { sizeGb: 10, buckets: "lago", public: true });

const apiImage = "getlago/api:v1.58.0";

/**
 * Lago signs webhooks with an RSA key that the API, the worker and the clock must share, and Ployz generates no RSA
 * keys. `keys.rb` derives the same 2048-bit key from the generated `LAGO_RSA_SEED` in each of them, sets it as
 * `LAGO_RSA_PRIVATE_KEY` and runs the command it's given.
 */
const withKey = (...command: string[]) => ["ruby", `${filesDir}/keys.rb`, ...command];

const backend: Record<string, EnvInput> = {
  RAILS_ENV: "production",
  RAILS_LOG_TO_STDOUT: "true",
  LAGO_API_URL: `https://${ref("api", "PLOYZ_PUBLIC_DOMAIN")}`,
  LAGO_FRONT_URL: `https://${ref("lago", "PLOYZ_PUBLIC_DOMAIN")}`,
  DATABASE_URL: db.env.DATABASE_URL,
  REDIS_URL: cache.env.REDIS_URL,
  LAGO_REDIS_CACHE_URL: cache.env.REDIS_URL,
  LAGO_USE_AWS_S3: "true",
  LAGO_AWS_S3_ENDPOINT: `https://${ref("s3", "PLOYZ_PUBLIC_DOMAIN")}`,
  LAGO_AWS_S3_REGION: s3.env.S3_REGION,
  LAGO_AWS_S3_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
  LAGO_AWS_S3_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
  LAGO_AWS_S3_BUCKET: "lago",
  LAGO_AWS_S3_PATH_STYLE: "true",
  LAGO_PDF_URL: `http://${ref("pdf", "PLOYZ_PRIVATE_DOMAIN")}:3000`,
  LAGO_DISABLE_SIGNUP: ref("lago", "LAGO_DISABLE_SIGNUP"),
  LAGO_DISABLE_SEGMENT: "true",
  LAGO_SIDEKIQ_WEB: "false",
  LAGO_OAUTH_PROXY_URL: "https://proxy.getlago.com",
};

const keys = (owner: boolean): Record<string, EnvInput> =>
  owner
    ? {
        SECRET_KEY_BASE: { value: hex(64), exported: true },
        LAGO_ENCRYPTION_PRIMARY_KEY: { value: hex(32), exported: true },
        LAGO_ENCRYPTION_DETERMINISTIC_KEY: { value: hex(32), exported: true },
        LAGO_ENCRYPTION_KEY_DERIVATION_SALT: { value: hex(32), exported: true },
        LAGO_RSA_SEED: { value: hex(32), exported: true },
      }
    : Object.fromEntries(
        ["SECRET_KEY_BASE", "LAGO_ENCRYPTION_PRIMARY_KEY", "LAGO_ENCRYPTION_DETERMINISTIC_KEY", "LAGO_ENCRYPTION_KEY_DERIVATION_SALT", "LAGO_RSA_SEED"].map(
          (name) => [name, ref("api", name)],
        ),
      );

const front = service("lago", {
  image: "getlago/front:v1.58.0",
  template: { id: "lago", version },
  healthcheck: { path: "/", port: 8080, timeoutSeconds: 120 },
  public: { port: 8080 },
  env: {
    API_URL: `https://${ref("api", "PLOYZ_PUBLIC_DOMAIN")}`,
    APP_ENV: "production",
    LAGO_OAUTH_PROXY_URL: "https://proxy.getlago.com",
    LAGO_DISABLE_SIGNUP: { value: "false", exported: true },
  },
});

/**
 * On an empty database, Rails loads db/structure.sql, which needs PostgreSQL's pg_partman extension. A `SCHEMA` path that
 * doesn't exist makes it run Lago's migrations instead, and those skip partitioning when pg_partman is missing.
 */
const api = service("api", {
  image: apiImage,
  preDeployCommand: withKey("./scripts/migrate.sh"),
  preDeployTimeout: 900,
  startCommand: withKey("./scripts/start.api.sh"),
  healthcheck: { path: "/health", port: 3000, timeoutSeconds: 300 },
  public: { port: 3000 },
  env: { ...keys(true), ...backend, SCHEMA: "/nonexistent" },
});

const worker = service("worker", {
  image: apiImage,
  startCommand: withKey("./scripts/start.worker.sh"),
  healthcheck: { path: "/", port: 8080, timeoutSeconds: 300 },
  env: { ...keys(false), ...backend },
});

const clock = service("clock", {
  image: apiImage,
  startCommand: withKey("./scripts/start.clock.sh"),
  healthcheck: { command: ["pgrep", "-f", "clockwork"], timeoutSeconds: 300 },
  env: { ...keys(false), ...backend },
});

const pdf = service("pdf", {
  image: "ghcr.io/getlago/lago-gotenberg:8.39",
  healthcheck: { path: "/health", port: 3000, timeoutSeconds: 120 },
});

export default template({
  id: "lago",
  version,
  requires: ["healthcheck_port"],
  appVersion: "1.58",
  name: "Lago",
  description: "Open-source usage-based billing: metering, plans, subscriptions, invoices and payments, on PostgreSQL, Redis and S3 storage.",
  category: "business",
  icon: "lago",
  services: [front, api, worker, clock, pdf, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  configs: [config("files", [{ name: "keys.rb", content: file("keys.rb") }], [{ service: "api", path: filesDir }, { service: "worker", path: filesDir }, { service: "clock", path: filesDir }])],
  groups: [group("Lago", ["lago", "api", "worker", "clock", "pdf", "postgres", "redis", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["lago", "billing", "usage-based billing", "metering", "invoicing", "subscriptions", "stripe billing alternative", "postgres"],
  website: "https://www.getlago.com",
  repository: "https://github.com/getlago/lago",
  docs: "https://getlago.com/docs",
  author: "getployz",
  primaryKeyword: "lago self hosted",
  secondaryKeywords: [
    "self host lago",
    "lago billing docker",
    "open source usage based billing",
    "self hosted billing platform",
    "stripe billing alternative",
    "metering and invoicing",
  ],
  title: "Self-host Lago, the open-source usage-based billing platform",
  summary: "Run Lago on your own server with PostgreSQL, Redis and S3: meter your product's usage, price it with plans, and turn it into invoices and PDFs.",
  about:
    "Lago is an open-source billing platform built for usage-based pricing, an alternative to Stripe Billing, Chargebee or Orb. Your product sends Lago an event each time a customer uses something, such as an API call, a gigabyte stored or a seat added. Billable metrics count, add up or pick the highest of those events, plans price them per unit, in tiers, by volume or as a package next to a subscription fee, and Lago bills each subscription at the end of its period with an invoice and a PDF. Coupons, prepaid credits in wallets, credit notes, taxes, multiple currencies and payments through Stripe, Adyen or GoCardless are built in, and webhooks tell your product when an invoice is ready or a payment fails.\n\nSelf-hosting suits you if you want your billing data and your customers' usage in your own database, with no fee taken from your revenue. This template runs Lago's official images: its web app, its API, a background worker, a scheduler and its PDF service, on PostgreSQL, Redis and an S3 store for invoice PDFs. The first person to sign up creates the organization.",
  replaces: [
    { name: "Stripe Billing", url: "https://stripe.com/billing/pricing", price: "0.7% of billing volume" },
    { name: "Chargebee Flow", url: "https://www.chargebee.com/pricing/", price: "0.8% of invoicing volume, or $99 a month plus 0.65%" },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Lago used about 850 MB of memory idle on our test Server; its API and worker are Rails processes that grow with your event volume.",
  },
  firstSteps: [
    "Open your Lago address, shown on the lago service in the Ployz dashboard, once the deploy finishes. The first deploy sets up the database, which takes about a minute.",
    "Choose **Sign up**, then enter your organization's name, your email and a password. That creates your organization with you as its admin.",
    "Close sign-up so nobody else can make an organization on your server: on the lago service in the Ployz dashboard, set the `LAGO_DISABLE_SIGNUP` variable to `true` and deploy. Invite teammates under **Settings** → **Team & Security** → **Invite a member**, which gives you a link to send them.",
    "Under **Billable metrics**, choose **Create a billable metric**, name it (for example `API calls`) and pick **Count** as the aggregation type. Under **Plans**, choose **Create a plan**, then **Add usage-based charge**, pick your metric and set a price per unit.",
    "Under **Customers**, choose **Create a customer**, open it and choose **Assign a plan**. Copy your API key from **Developers** → **API keys & ID** and send events to `https://<your api address>/api/v1/events`. The subscription's **Usage** tab shows the units and the amount so far, and Lago invoices them at the end of the billing period.",
  ],
  faqs: [
    {
      q: "Is self-hosted Lago free?",
      a: "Yes. Lago is open source under the AGPL-3.0, with no limit on customers, events or invoices and no fee on your revenue. You pay your hosting provider for the server. Some features, such as custom member roles, progressive billing, emailing invoices to your customers and the extra revenue dashboards, need a paid Lago Premium license, which you add as `LAGO_LICENSE` on the api, worker and clock services.",
    },
    {
      q: "What is the default Lago login?",
      a: "There isn't one. A new Lago opens on its sign-in page; choose **Sign up** and the account you create is the admin of a new organization. Anyone who reaches the address can do the same and get an organization of their own, so set `LAGO_DISABLE_SIGNUP` to `true` on the lago service and deploy once you're in. The API refuses new sign-ups from then on, and invitation links still work.",
    },
    {
      q: "Why are there two addresses?",
      a: "Lago's web app and its API are separate services. The **lago** service's address is the web app you sign in to. The **api** service's address is Lago's API: the web app calls it from your browser, your product sends events and creates customers through it, and payment providers send their webhooks to it. Lago keeps its own accounts and API keys, so there's no Ployz login in front of either. To use your own domains, add one to each service; each reads the other's address on the next deploy. Webhook tokens name the api address as their issuer, so receivers that check it need the new address.",
    },
    {
      q: "How does my product send usage to Lago?",
      a: "Through the API, with the API key under **Developers** → **API keys & ID**. Send each event to `POST /api/v1/events` on your api address, or up to 100 at once to `/api/v1/events/batch`, with a unique `transaction_id`, the subscription's external ID and the billable metric's code. Lago refuses a second event with the same `transaction_id` for that subscription, so a retry never counts twice. Lago's SDKs for Node.js, Python, Ruby, Go and other languages wrap the same calls.",
    },
    {
      q: "Does Lago send email?",
      a: "Not until you give it an SMTP server, because the worker service sends Lago's email. Add `LAGO_SMTP_ADDRESS`, `LAGO_SMTP_PORT`, `LAGO_SMTP_USERNAME`, `LAGO_SMTP_PASSWORD` (as a Sealed variable) and `LAGO_FROM_EMAIL` to the worker service and deploy. Until then **Forgot password** sends nothing and the reset link isn't written to the logs, so keep your password in a password manager. Emailing invoices to your customers is a Premium feature.",
    },
    {
      q: "How do I check that a webhook came from Lago?",
      a: "Add your endpoint under **Developers** → **Webhooks** and pick how Lago signs it. With JWT, the `X-Lago-Signature` header is a token signed with Lago's RSA key, whose public key is at `/api/v1/webhooks/public_key` on your api address. With HMAC, it's a SHA-256 HMAC of the body with your organization's HMAC key. The template generates `LAGO_RSA_SEED` on the api service, and the api, worker and clock all derive the same RSA key from it at start. Keep the seed: a new one changes the key, and JWT receivers would need the new public key.",
    },
    {
      q: "Where is my data stored?",
      a: "Organizations, customers, plans, events, invoices and users are in PostgreSQL on the postgres service's volume. Redis holds Lago's job queues and cache. Invoice and credit note PDFs and exports are in the `lago` bucket on the s3 service, which has a public address because downloads go straight to it through signed links that expire after a few minutes; nobody can read a file without one. The app services keep nothing on disk. Back up the `lago-postgres-data` and `lago-s3-data` volumes together under **Organization** → **Backups**: see [Back up volumes](/docs/services/backups).",
    },
    {
      q: "Can I take payments through Stripe?",
      a: "Yes. Under **Settings** → **Integrations**, connect Stripe, Adyen, GoCardless or another provider with its API key, and link each customer to it. Lago then asks the provider to collect each invoice and marks it paid when the provider's webhook arrives at your api address. Lago encrypts the provider keys with the `LAGO_ENCRYPTION_*` keys the template generates, so keep those.",
    },
  ],
  pairsWith: ["invoiceninja", "metabase", "n8n", "twenty"],
  license: "AGPL-3.0-only",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 853,
    services: {
      lago: 4,
      api: 324,
      worker: 364,
      clock: 60,
      pdf: 47,
      postgres: 38,
      redis: 5,
      s3: 11,
    },
    diskMb: 24,
  },
};

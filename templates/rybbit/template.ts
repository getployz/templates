import { readFileSync } from "node:fs";
import { clickhouse, config, group, hex, postgres, redis, ref, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const VERSION = "v2.10.0";

const db = postgres("postgres", { database: "rybbit" });
const cache = redis("redis");
const events = clickhouse("clickhouse", { sizeGb: 20, env: { CLICKHOUSE_DB: "analytics" } });

/**
 * Rybbit's own Caddyfile puts the backend and the web client on one address, split by path: the client is built to
 * call `/api` on the address it was loaded from. This gateway does the same behind Ployz's https.
 */
const gateway = service("rybbit", {
  image: "caddy:2",
  template: { id: "rybbit", version },
  healthcheck: { path: "/api/health", port: 8080, timeoutSeconds: 300 },
  public: { port: 8080 },
  env: {
    RYBBIT_BACKEND: "${{ backend.PLOYZ_PRIVATE_DOMAIN }}:3001",
    RYBBIT_CLIENT: "${{ client.PLOYZ_PRIVATE_DOMAIN }}:3002",
    RYBBIT_URL: { value: "https://${{ PLOYZ_PUBLIC_DOMAIN }}", exported: true },
  },
});

const backend = service("backend", {
  image: `ghcr.io/rybbit-io/rybbit-backend:${VERSION}`,
  healthcheck: { path: "/api/health", port: 3001, timeoutSeconds: 300 },
  env: {
    NODE_ENV: "production",
    BASE_URL: ref("rybbit", "RYBBIT_URL"),
    BETTER_AUTH_SECRET: hex(32),
    DISABLE_SIGNUP: "false",
    DISABLE_TELEMETRY: "true",
    CLUSTER_WORKERS: "2",
    CLICKHOUSE_HOST: `http://${events.env.CLICKHOUSE_HOST}:${events.env.CLICKHOUSE_HTTP_PORT}`,
    CLICKHOUSE_DB: "analytics",
    CLICKHOUSE_PASSWORD: events.env.CLICKHOUSE_PASSWORD,
    CLICKHOUSE_QUERY_PASSWORD: hex(24),
    POSTGRES_HOST: db.env.PGHOST,
    POSTGRES_PORT: db.env.PGPORT,
    POSTGRES_DB: db.env.PGDATABASE,
    POSTGRES_USER: db.env.PGUSER,
    POSTGRES_PASSWORD: db.env.PGPASSWORD,
    REDIS_HOST: cache.env.REDISHOST,
    REDIS_PORT: cache.env.REDISPORT,
    REDIS_PASSWORD: cache.env.REDISPASSWORD,
  },
});

const client = service("client", {
  image: `ghcr.io/rybbit-io/rybbit-client:${VERSION}`,
  healthcheck: { path: "/login", port: 3002, timeoutSeconds: 120 },
  env: {
    NODE_ENV: "production",
  },
});

export default template({
  id: "rybbit",
  version,
  requires: ["healthcheck_port"],
  appVersion: VERSION.slice(1),
  name: "Rybbit",
  description: "Open-source, cookie-free web and product analytics with sessions, funnels, goals and session replay, on PostgreSQL and ClickHouse.",
  category: "analytics",
  icon: "rybbit",
  services: [gateway, backend, client, db.service, cache.service, events.service],
  volumes: [...db.volumes, ...cache.volumes, ...events.volumes],
  configs: [
    ...events.configs,
    config("gateway", [{ name: "Caddyfile", content: readFileSync(new URL("./files/Caddyfile", import.meta.url), "utf8") }], [
      { service: "rybbit", path: "/etc/caddy" },
    ]),
  ],
  groups: [group("Rybbit", ["rybbit", "backend", "client", "postgres", "redis", "clickhouse"])],
});

export const meta: TemplateMeta = {
  tags: ["rybbit", "analytics", "web analytics", "product analytics", "privacy", "session replay", "google-analytics-alternative", "clickhouse", "postgres"],
  website: "https://rybbit.com",
  repository: "https://github.com/rybbit-io/rybbit",
  docs: "https://rybbit.com/docs",
  author: "getployz",
  primaryKeyword: "rybbit self hosted",
  secondaryKeywords: [
    "self host rybbit",
    "rybbit docker",
    "rybbit analytics",
    "open source google analytics alternative",
    "self hosted web analytics",
  ],
  title: "Self-host Rybbit, open-source web and product analytics",
  summary: "Run Rybbit with PostgreSQL, ClickHouse and Redis on a server you rent: cookie-free analytics with sessions, funnels, goals, journeys and session replay.",
  about:
    "Rybbit is open-source web and product analytics, a fuller alternative to Google Analytics. One script tag counts pageviews, sources, countries, devices and custom events without cookies, and the dashboard goes past the traffic overview: sessions and user profiles, goals, funnels, journeys, retention, JavaScript errors and session replay, plus a SQL query page and dashboards of your own. It filters bot traffic out by default and updates live.\n\nThis template runs Rybbit the way its own Docker Compose file does: the backend on PostgreSQL for accounts and sites, ClickHouse for events and Redis for live session state, with the web client beside it. A small Caddy service puts both on one https address, which is where you sign in and where your sites load the script and send events. You create your account on the first visit.",
  replaces: [
    {
      name: "Rybbit Cloud Standard",
      url: "https://rybbit.com/pricing",
      price: "$13 a month, billed annually, for 100,000 pageviews",
    },
    {
      name: "Plausible Growth",
      url: "https://plausible.io/#pricing",
      price: "$14 a month for 3 sites and 10,000 pageviews",
    },
    {
      name: "Google Analytics",
      url: "https://marketingplatform.google.com/about/analytics/",
      price: "Free",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Rybbit's six services use about 660 MB of memory at rest; ClickHouse needs more as your traffic grows.",
  },
  firstSteps: [
    "Open your Rybbit address, shown on the rybbit service in the dashboard, once the deploy finishes. Rybbit opens on **Welcome back**.",
    "Choose **Sign up**, enter your email and a password and choose **Continue**. The first account becomes the admin of this Rybbit, so do it right after the deploy.",
    "Under **Set up your workspace**, enter your website's domain, such as `example.com`, and choose **Continue**. Copy the `<script>` snippet Rybbit shows into your site's `<head>`.",
    "Open your site. Your visit shows on the site's **Main** page within a few seconds.",
    "Close sign-up so strangers can't make accounts: set `DISABLE_SIGNUP` to `true` on the backend service and deploy. Add teammates under **Settings** → **Organization** → **Create User**.",
  ],
  faqs: [
    {
      q: "Is self-hosted Rybbit free?",
      a: "Yes. Rybbit is open source under the AGPLv3, with no limit on sites, pageviews or team members, so you pay only for the server. Rybbit's paid cloud adds hosting and support, Google and GitHub sign-in, email reports, and a few cloud-only pages such as Web Vitals and Search Console.",
    },
    {
      q: "Who can sign up to my Rybbit?",
      a: "Anyone with the address, until you close it. Rybbit makes the first account the admin, and every later sign-up gets an organization of its own, so set `DISABLE_SIGNUP` to `true` on the backend service and deploy once you've made yours. Rybbit keeps its own accounts and your sites send events to the same address, so there's no Ployz login in front of it.",
    },
    {
      q: "How do I add my team?",
      a: "Open **Settings** → **Organization**, choose **Create User**, and give them an email, a name, a password and a role (owner, admin, editor, member or viewer). It works with sign-up closed. Share the password with them yourself: self-hosted Rybbit sends no email, so there are no invitation emails.",
    },
    {
      q: "Does Rybbit send email?",
      a: "No. Self-hosted Rybbit has no mail setup: invitations, weekly reports and password-reset emails only go out on Rybbit's own cloud. Nothing is logged in their place. Self-hosted Rybbit has no way to reset a forgotten password, so keep yours in a password manager. A second owner under **Settings** → **Organization** keeps your sites reachable if one of you is locked out.",
    },
    {
      q: "Why don't my own visits show up?",
      a: "Check that the snippet's address is your Rybbit address and that an ad blocker isn't blocking it. Rybbit also drops traffic it thinks is a bot, including headless browsers and many monitoring tools; you can turn that off under the site's **Site Settings** → **Block Bot Traffic**. If you route tracking through your own proxy or CDN on your site's domain to get past ad blockers, turn on **First-Party Proxy** in the same place, so Rybbit reads visitor addresses from the forwarded headers.",
    },
    {
      q: "How do I get the globe and maps?",
      a: "The **Globe** page draws on Mapbox. Create a free token at mapbox.com, add it as a `MAPBOX_TOKEN` variable on the backend service and deploy. Countries, regions and cities work without it, from the GeoIP database built into Rybbit.",
    },
    {
      q: "Where does Rybbit keep my data?",
      a: "Accounts, organizations, sites and settings are in the PostgreSQL service, every pageview, event and replay is in ClickHouse, and Redis holds live session state. Each has its own volume on your Server, so the backend, client and Caddy services keep nothing and redeploy freely. The template generates `BETTER_AUTH_SECRET`, which signs your sessions; keep it.",
    },
    {
      q: "Why is there a Caddy service in front?",
      a: "Rybbit's web client is built to call its backend at `/api` on the address it was loaded from, which Rybbit's own setup does with Caddy. The rybbit service is that Caddy: `/api` goes to the backend and everything else to the client, and visitor addresses are passed through so countries are right.",
    },
    {
      q: "Does Rybbit send anything to its developers?",
      a: "Not from this template. Rybbit sends a daily anonymous usage count unless `DISABLE_TELEMETRY` is `true`, and the template sets it. Set it to `false` on the backend service to help the project.",
    },
  ],
  pairsWith: ["umami", "plausible", "matomo", "openpanel", "ghost", "wordpress"],
  license: "AGPL-3.0-only",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 659,
    services: {
      rybbit: 22,
      backend: 399,
      client: 90,
      postgres: 59,
      redis: 6,
      clickhouse: 83,
    },
    diskMb: 23,
  },
};

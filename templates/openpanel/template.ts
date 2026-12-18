import { clickhouse, config, group, hex, postgres, redis, ref, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = postgres("postgres", { database: "openpanel" });
const cache = redis("redis");
// OpenPanel's aggregate tables keep columns outside their sorting key, which ClickHouse 26.8 refuses by default.
const events = clickhouse("clickhouse", {
  sizeGb: 20,
  env: { CLICKHOUSE_DB: "openpanel" },
  configFile: `<clickhouse>
    <merge_tree>
        <allow_dimensions_outside_sorting_key>1</allow_dimensions_outside_sorting_key>
    </merge_tree>
</clickhouse>
`,
});

const publicUrl = `https://${ref("openpanel", "PLOYZ_PUBLIC_DOMAIN")}`;

const urls = {
  NODE_ENV: "production",
  SELF_HOSTED: "true",
  DASHBOARD_URL: publicUrl,
  API_URL: `${publicUrl}/api`,
};

const backend = {
  ...urls,
  ALLOW_REGISTRATION: "false",
  ALLOW_INVITATION: "true",
  DATABASE_URL: db.env.DATABASE_URL,
  DATABASE_URL_DIRECT: db.env.DATABASE_URL,
  REDIS_URL: cache.env.REDIS_URL,
  CLICKHOUSE_URL: `http://${events.env.CLICKHOUSE_USER}:${events.env.CLICKHOUSE_PASSWORD}@${events.env.CLICKHOUSE_HOST}:${events.env.CLICKHOUSE_HTTP_PORT}/openpanel`,
  CUSTOM_COOKIE_DOMAIN: ref("openpanel", "PLOYZ_PUBLIC_DOMAIN"),
  // Without a mail server OpenPanel prints each email, password-reset links included, to its log. Nothing listens on
  // port 587 inside the container, so a send fails with a connection error instead.
  SMTP_HOST: "localhost",
};

const api = service("api", {
  image: "lindesvard/openpanel-api:2.3",
  preDeployCommand: ["sh", "-c", "CI=true pnpm -r run migrate:deploy"],
  preDeployTimeout: 900,
  healthcheck: { path: "/healthcheck", port: 3000, timeoutSeconds: 180 },
  env: {
    ...backend,
    COOKIE_SECRET: { value: hex(32), exported: true },
    ENCRYPTION_KEY: { value: hex(32), exported: true },
  },
});

const worker = service("worker", {
  image: "lindesvard/openpanel-worker:2.3",
  healthcheck: { path: "/healthcheck", port: 3000, timeoutSeconds: 180 },
  env: {
    ...backend,
    DISABLE_BULLBOARD: "true",
    COOKIE_SECRET: ref("api", "COOKIE_SECRET"),
    ENCRYPTION_KEY: ref("api", "ENCRYPTION_KEY"),
  },
});

// The dashboard prints its whole environment at start, so it gets only the addresses it reads.
const dashboard = service("dashboard", {
  image: "lindesvard/openpanel-dashboard:2.3",
  healthcheck: { path: "/api/healthcheck", port: 3000, timeoutSeconds: 180 },
  env: {
    ...urls,
    API_URL_SSR: "http://${{ api.PLOYZ_PRIVATE_DOMAIN }}:3000",
  },
});

const proxy = service("openpanel", {
  image: "caddy:2",
  template: { id: "openpanel", version },
  healthcheck: { path: "/api/healthcheck", port: 8080, timeoutSeconds: 120 },
  public: { port: 8080 },
  env: {
    OPENPANEL_API: "${{ api.PLOYZ_PRIVATE_DOMAIN }}:3000",
    OPENPANEL_DASHBOARD: "${{ dashboard.PLOYZ_PRIVATE_DOMAIN }}:3000",
  },
});

const caddyfile = `{
\tservers {
\t\ttrusted_proxies static private_ranges
\t}
}

:8080 {
\tencode gzip
\thandle_path /api* {
\t\treverse_proxy {$OPENPANEL_API}
\t}
\treverse_proxy {$OPENPANEL_DASHBOARD}
}
`;

export default template({
  id: "openpanel",
  version,
  requires: ["healthcheck_port"],
  appVersion: "2.3",
  name: "OpenPanel",
  description: "Open-source product and web analytics, a Mixpanel and Google Analytics alternative, on PostgreSQL, Redis and ClickHouse.",
  category: "analytics",
  icon: "openpanel",
  services: [proxy, api, dashboard, worker, db.service, cache.service, events.service],
  volumes: [...db.volumes, ...cache.volumes, ...events.volumes],
  configs: [...events.configs, config("caddy", [{ name: "Caddyfile", content: caddyfile }], [{ service: "openpanel", path: "/etc/caddy" }])],
  groups: [group("OpenPanel", ["openpanel", "api", "dashboard", "worker", "postgres", "redis", "clickhouse"])],
});

export const meta: TemplateMeta = {
  tags: ["openpanel", "analytics", "product analytics", "web analytics", "mixpanel alternative", "clickhouse", "postgres"],
  website: "https://openpanel.dev",
  repository: "https://github.com/Openpanel-dev/openpanel",
  docs: "https://openpanel.dev/docs/self-hosting/self-hosting",
  author: "getployz",
  primaryKeyword: "openpanel self hosted",
  secondaryKeywords: [
    "self host openpanel",
    "openpanel docker",
    "mixpanel alternative",
    "open source product analytics",
    "google analytics alternative",
  ],
  title: "Self-host OpenPanel, open-source product analytics",
  summary: "Run OpenPanel on PostgreSQL, Redis and ClickHouse on a server you rent: web and product analytics with events, funnels, retention and user profiles.",
  about:
    "OpenPanel is an open-source analytics platform that covers both web analytics and product analytics. One small script or SDK gives you pageviews, referrers and devices like Plausible or Google Analytics, plus custom events, user profiles, funnels, retention, conversions and real-time views like Mixpanel. It has SDKs for the web, Next.js, React Native, iOS, Android and servers, and runs without cookies by default.\n\nIt suits a product team or founder who wants one tool for marketing traffic and in-app behavior, with every event kept on its own server. This template runs OpenPanel the way its own Docker Compose file does: the API, the dashboard and the background worker on PostgreSQL for accounts and projects, Redis for queues and caching, and ClickHouse for events, behind a small Caddy proxy that serves the dashboard and the API on one address.",
  replaces: [
    {
      name: "OpenPanel Cloud",
      url: "https://openpanel.dev/pricing",
      price: "$20 a month for 100,000 events, $90 a month for 1 million",
    },
    {
      name: "Mixpanel Growth",
      url: "https://mixpanel.com/pricing/",
      price: "Free to start, then billed by monthly events",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. The template's services use about 1.2 GB of memory at rest.",
  },
  firstSteps: [
    "Open your OpenPanel address, shown on the openpanel service in the dashboard, once the deploy finishes. The first deploy runs OpenPanel's database migrations before it starts.",
    "OpenPanel opens on **Sign in**. Choose **Create one today**, enter your name, email and a password, and choose **Create account**. Only this first account can sign up on its own, so do it right after the deploy.",
    "Name your workspace and your first project, choose **Website**, enter your site's address and choose **Next**.",
    "Copy the **Quick Start** snippet into your site's `<head>`, choose **Next**, and open your site in another tab. OpenPanel shows **Successfully connected** with your first `screen_view`; choose **Your dashboard** to see visitors, pages and events.",
  ],
  faqs: [
    {
      q: "Is self-hosted OpenPanel free?",
      a: "Yes. OpenPanel is open source under the AGPL 3.0, and the self-hosted version has no limit on events, projects or team members, so you pay only for the server. OpenPanel Cloud is the paid hosted version, billed by monthly events.",
    },
    {
      q: "Who can sign up to my OpenPanel?",
      a: "Only the first person to open it. The template sets `ALLOW_REGISTRATION=false`, so after the first account, **Create account** refuses anyone else, and people join only through an invitation from **Members** (`ALLOW_INVITATION=true`). OpenPanel keeps its own accounts and your sites send events to the same address, so there's no Ployz login in front of it.",
    },
    {
      q: "How do I track events from my app or backend?",
      a: "OpenPanel has SDKs for the web, React, Next.js, Vue, Astro, React Native, iOS, Android, Node, Express, Laravel, Rust and Ruby, and a REST API: your project's **Settings** → **Tracking script** shows the snippet for each, and **Clients / API keys** has the client ID and secret. Point them at `https://<openpanel address>/api`. Track custom events with `op.track(\"signup_clicked\", { plan: \"pro\" })` and identify signed-in users with `op.identify(...)` to build profiles. Server SDKs also need the project's client secret.",
    },
    {
      q: "Does OpenPanel send email?",
      a: "Not until you set up a mail server. Invitations, password resets and weekly digests need one; without it, OpenPanel would print each email, reset links included, to its log, so the template points it at a mail server that isn't there and the email is dropped with a connection error. Invite links under **Members** still work without email. To send mail, set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, a Sealed `SMTP_PASS`, `SMTP_SECURE` (`true` for port 465) and `EMAIL_SENDER` on the openpanel-api and openpanel-worker services, then deploy.",
    },
    {
      q: "Does OpenPanel call home?",
      a: "A little. The tracking snippet loads `op1.js` from openpanel.dev, which you can host yourself by installing the `@openpanel/web` package instead. Once a day the worker sends OpenPanel's servers your dashboard address and your total event count; set `DISABLE_PING=true` on the openpanel-worker service and deploy to stop it.",
    },
    {
      q: "Why is there a Caddy service?",
      a: "OpenPanel expects the dashboard at `/` and its API at `/api` on one address, so the session cookie the API sets reaches the dashboard. The **openpanel** service is a small Caddy proxy that does that, like the Caddy in OpenPanel's own Docker setup. The api, dashboard and worker services are private.",
    },
    {
      q: "How much does it need?",
      a: "Give it 4 GB of memory. At rest the api, dashboard, worker, ClickHouse, PostgreSQL and Redis use about 1.2 GB together, and ClickHouse grows with your traffic. The template gives ClickHouse a 20 GB volume, which holds tens of millions of events; resize it on the volume in the dashboard when it fills.",
    },
    {
      q: "Where does OpenPanel keep my data?",
      a: "Accounts, projects, dashboards and settings are in PostgreSQL, and every event, session and profile is in ClickHouse, each on its own volume. Redis holds queues and buffers. The template generates `COOKIE_SECRET`, which signs sessions, and `ENCRYPTION_KEY`, which encrypts integration tokens; keep both. Ployz snapshots the volumes before each deploy and hourly when they change.",
    },
  ],
  license: "AGPL-3.0-only",
  verified: "2026-12-18",
  pairsWith: ["plausible", "umami", "matomo", "rybbit"],
};

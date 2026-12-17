import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["plausible", "analytics", "privacy", "web", "google-analytics-alternative", "clickhouse", "postgres"],
  website: "https://plausible.io",
  repository: "https://github.com/plausible/analytics",
  docs: "https://github.com/plausible/community-edition",
  author: "getployz",
  primaryKeyword: "plausible self hosted",
  secondaryKeywords: [
    "self host plausible",
    "plausible community edition",
    "plausible docker",
    "plausible analytics self hosted",
    "google analytics alternative",
  ],
  title: "Self-host Plausible Analytics (Community Edition)",
  summary: "Run Plausible Community Edition with PostgreSQL and ClickHouse on a server you rent: cookie-free website analytics for all your sites, with no pageview limits.",
  about: "Plausible is lightweight, privacy-friendly website analytics, a simple alternative to Google Analytics. Its small script counts visitors, pageviews, sources, campaigns and goals without cookies or personal data, so you don't need a cookie banner for it, and it shows everything on one page that anyone can read.\n\nThis template runs Plausible Community Edition, the self-hosted build of Plausible, the way its own Docker Compose file does: the app on PostgreSQL for accounts and sites, and ClickHouse for the events. You create your account on the first visit, and nobody else can sign up after that unless you invite them.",
  replaces: [
    {
      name: "Plausible Growth",
      url: "https://plausible.io/#pricing",
      price: "$14 a month for 3 sites and 10,000 pageviews",
    },
    {
      name: "Fathom",
      url: "https://usefathom.com/pricing",
      price: "$15 a month for 100,000 page views",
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
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Plausible asks for 2 GB of memory and a CPU with SSE 4.2 for ClickHouse.",
  },
  firstSteps: [
    "Open your Plausible address, shown on the plausible service in the dashboard, once the deploy finishes. The first deploy sets up both databases before Plausible starts.",
    "Plausible opens on **Register your Plausible CE account**. Enter your name, email and a password and choose **Create my account**. Only this first account can sign up on its own, so do it right after the deploy.",
    "Enter your website's domain, such as `example.com`, pick your timezone and choose **Install Plausible**.",
    "Copy the snippet into your site's `<head>` and choose **Verify Script installation**, or just open your site. Your visit shows on the site's dashboard within a minute.",
  ],
  faqs: [
    {
      q: "Is self-hosted Plausible free?",
      a: "Yes. Plausible Community Edition is open source under the AGPLv3, with no limit on sites, pageviews or team members, so you pay only for the server. Funnels, ecommerce revenue tracking, single sign-on and a few other features are only in Plausible's paid cloud.",
    },
    {
      q: "Who can sign up to my Plausible?",
      a: "Only the first person to open it. Plausible lets one account register on a new install; after that, `DISABLE_REGISTRATION=invite_only` sends anyone else from the sign-up page to the sign-in page, and only people you invite can create an account. To close sign-up even to invites, set `DISABLE_REGISTRATION` to `true` on the plausible service and deploy. Plausible keeps its own accounts and your sites send events to the same address, so there's no Ployz login in front of it.",
    },
    {
      q: "How do I invite my team?",
      a: "Set up email first (see the next question), then open the site's **Settings** → **People** and invite them by email. They follow the link in the invitation to create their account, even though open sign-up is off. You can also share a dashboard without an account from **Settings** → **Visibility** with a shared link.",
    },
    {
      q: "Does Plausible send email?",
      a: "Not reliably until you set it up. Without a mail server, Plausible hands invitations, weekly reports and password-reset emails straight to the recipient's mail server on port 25, which most hosting providers block, so the send fails with \"connection refused\" in the logs (they don't contain the email or its links). To send them, set `MAILER_EMAIL`, `SMTP_HOST_ADDR`, `SMTP_HOST_PORT`, `SMTP_USER_NAME`, a Sealed `SMTP_USER_PWD` and `SMTP_HOST_SSL_ENABLED` (`true` for port 465) on the plausible service and deploy. Plausible also works with Postmark, Mailgun, Mandrill and SendGrid through `MAILER_ADAPTER`.",
    },
    {
      q: "Can I send events from my backend or app?",
      a: "Yes. Send `POST /api/event` to your Plausible address with a JSON body such as `{\"name\": \"pageview\", \"url\": \"https://example.com/pricing\", \"domain\": \"example.com\"}`, and pass along the visitor's `User-Agent` and `X-Forwarded-For` headers so Plausible counts unique visitors. Custom events use any other `name`; add them as goals under **Settings** → **Goals** to see them on the dashboard.",
    },
    {
      q: "Can I import my Google Analytics data?",
      a: "Yes, through Google. Create OAuth credentials in Google Cloud, set `GOOGLE_CLIENT_ID` and a Sealed `GOOGLE_CLIENT_SECRET` on the plausible service and deploy, then choose **Import from** Google Analytics under the site's **Settings** → **Imports & exports** and sign in with Google. **Import from CSV** on the same page takes the files another Plausible exports, not Google Analytics exports. Plausible keeps imported stats beside its own, and you can turn them on or off in the dashboard.",
    },
    {
      q: "Where does Plausible keep my data?",
      a: "Your account, sites, goals and settings are in the PostgreSQL service, and every pageview and event is in ClickHouse, each on its own volume on your Server. The plausible service keeps nothing you need, so a redeploy loses nothing but a CSV export you haven't downloaded yet. The template generates `SECRET_KEY_BASE`, which signs your sessions and encrypts two-factor secrets; keep it.",
    },
  ],
  license: "AGPL-3.0-or-later",
  verified: "2026-12-17",
  pairsWith: ["ghost", "wordpress", "umami"],
};

import { base64, clickhouse, group, postgres, service, template } from "../../src/helpers.ts";

const version = 1;

const db = postgres("postgres", { database: "plausible" });
const clickhouseConfig = `<clickhouse>
    <listen_host>::</listen_host>
    <listen_host>0.0.0.0</listen_host>
    <listen_try>1</listen_try>
    <logger>
        <level>warning</level>
        <console>true</console>
    </logger>
    <query_log replace="1">
        <database>system</database>
        <table>query_log</table>
        <flush_interval_milliseconds>7500</flush_interval_milliseconds>
        <engine>
            ENGINE = MergeTree
            PARTITION BY event_date
            ORDER BY (event_time)
            TTL event_date + interval 30 day
            SETTINGS ttl_only_drop_parts=1
        </engine>
    </query_log>
    <metric_log remove="remove" />
    <asynchronous_metric_log remove="remove" />
    <query_thread_log remove="remove" />
    <text_log remove="remove" />
    <trace_log remove="remove" />
    <session_log remove="remove" />
    <part_log remove="remove" />
    <mark_cache_size>524288000</mark_cache_size>
</clickhouse>
`;

const events = clickhouse("clickhouse", { sizeGb: 20, configFile: clickhouseConfig });

const app = service("plausible", {
  image: "ghcr.io/plausible/community-edition:v3.2",
  template: { id: "plausible", version },
  preDeployCommand: "/entrypoint.sh db createdb && /entrypoint.sh db migrate",
  preDeployTimeout: 900,
  healthcheck: { path: "/api/system/health/ready", port: 8000, timeoutSeconds: 180 },
  public: { port: 8000 },
  env: {
    BASE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    HTTP_PORT: "8000",
    SECRET_KEY_BASE: base64(48),
    DISABLE_REGISTRATION: "invite_only",
    DATABASE_URL: db.env.DATABASE_URL,
    CLICKHOUSE_DATABASE_URL: `http://${events.env.CLICKHOUSE_USER}:${events.env.CLICKHOUSE_PASSWORD}@${events.env.CLICKHOUSE_HOST}:${events.env.CLICKHOUSE_HTTP_PORT}/plausible_events_db`,
  },
});

export default template({
  id: "plausible",
  version,
  requires: ["healthcheck_port"],
  appVersion: "3.2",
  name: "Plausible",
  description: "Plausible Community Edition, the lightweight, cookie-free Google Analytics alternative, on PostgreSQL and ClickHouse.",
  category: "analytics",
  icon: "plausible",
  services: [app, db.service, events.service],
  volumes: [...db.volumes, ...events.volumes],
  configs: events.configs,
  groups: [group("Plausible", ["plausible", "postgres", "clickhouse"])],
});

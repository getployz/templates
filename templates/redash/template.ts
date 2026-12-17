import { group, hex, postgres, redis, ref, service, template, type EnvInput } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const image = "redash/redash:26.9.0";

/**
 * Redash as its setup script runs it: the web server, the RQ scheduler and a worker for every queue, on PostgreSQL and
 * Redis. The web server's pre-deploy step creates the tables on an empty database and runs migrations after that.
 */
const db = postgres("postgres", { database: "redash" });
const cache = redis("redis");

const shared: Record<string, EnvInput> = {
  REDASH_DATABASE_URL: db.env.DATABASE_URL,
  REDASH_REDIS_URL: `${cache.env.REDIS_URL}/0`,
  PYTHONUNBUFFERED: "0",
  REDASH_LOG_LEVEL: "INFO",
};
const fromWeb = Object.fromEntries(["REDASH_COOKIE_SECRET", "REDASH_SECRET_KEY", "REDASH_HOST"].map((key) => [key, ref("redash", key)]));

const web = service("redash", {
  image,
  template: { id: "redash", version },
  preDeployCommand: ["sh", "-c", "/app/manage.py database create_tables && /app/manage.py db upgrade"],
  preDeployTimeout: 600,
  healthcheck: { path: "/ping", port: 5000, timeoutSeconds: 120 },
  public: { port: 5000 },
  env: {
    ...shared,
    REDASH_COOKIE_SECRET: { value: hex(32), exported: true },
    REDASH_SECRET_KEY: { value: hex(32), exported: true },
    REDASH_HOST: { value: "https://${{ PLOYZ_PUBLIC_DOMAIN }}", exported: true },
    REDASH_ENFORCE_CSRF: "true",
    REDASH_COOKIES_SECURE: "true",
  },
});

const scheduler = service("scheduler", {
  image,
  startCommand: ["scheduler"],
  replaceEntrypoint: false,
  after: ["redash"],
  healthcheck: {
    command: ["python", "-c", "import sys; from redash import rq_redis_connection as r; sys.exit(0 if r.keys('rq:scheduler_instance:*') else 1)"],
    timeoutSeconds: 120,
  },
  env: { ...shared, ...fromWeb },
});

const worker = service("worker", {
  image,
  startCommand: ["worker"],
  replaceEntrypoint: false,
  after: ["redash"],
  healthcheck: { command: ["/app/bin/docker-entrypoint", "workers_healthcheck"], timeoutSeconds: 120 },
  env: {
    ...shared,
    ...fromWeb,
    QUEUES: "queries,scheduled_queries,schemas,periodic,emails,default",
    WORKERS_COUNT: "2",
  },
});

export default template({
  id: "redash",
  version,
  requires: ["healthcheck_port"],
  appVersion: "26.9",
  name: "Redash",
  description: "Query your databases in SQL, turn the results into charts and share them on dashboards, with scheduled refreshes and alerts.",
  category: "analytics",
  icon: "redash",
  services: [web, scheduler, worker, db.service, cache.service],
  volumes: [...db.volumes, ...cache.volumes],
  groups: [group("Redash", ["redash", "scheduler", "worker", "postgres", "redis"])],
});

export const meta: TemplateMeta = {
  tags: ["redash", "sql", "dashboards", "bi", "business intelligence", "data visualization", "query editor", "postgres"],
  website: "https://redash.io",
  repository: "https://github.com/getredash/redash",
  docs: "https://redash.io/help/",
  author: "getployz",
  primaryKeyword: "redash self hosted",
  secondaryKeywords: [
    "self host redash",
    "redash docker",
    "redash docker compose",
    "open source sql dashboard",
    "deploy redash",
  ],
  title: "Self-host Redash SQL dashboards on your own server",
  summary: "Run Redash on a server you rent: write SQL against your databases, chart the results and share dashboards that refresh on a schedule.",
  about:
    "Redash is an open-source tool for people who know SQL. You connect a data source, write a query in its browser editor with schema autocomplete, turn the result into a chart, a pivot table or a map, and put the charts on a dashboard your team can open. Queries can refresh on a schedule, and alerts tell you when a number crosses a threshold.\n\nIt suits analysts and engineers who want shared, refreshable SQL dashboards without paying per editor. This template runs Redash the way its own setup script does: the web app, a scheduler and a worker for queries and housekeeping, on PostgreSQL for Redash's own data and Redis for its job queue. It can connect to PostgreSQL, MySQL, ClickHouse, BigQuery, Snowflake, MongoDB, Elasticsearch and dozens of other sources out of the box.",
  replaces: [
    {
      name: "Hex Team",
      url: "https://hex.tech/pricing/",
      price: "$75 per editor a month",
    },
    {
      name: "Preset Professional",
      url: "https://preset.io/pricing/",
      price: "$20 per user a month, billed yearly",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Redash's services use under 1 GB of memory together.",
  },
  firstSteps: [
    "Open your Redash address, shown on the redash service in the dashboard, as soon as the deploy finishes.",
    "Fill in Redash's setup form with your name, email, a password and your organization's name. Whoever fills it in first becomes the admin, so do it before you share the address.",
    "Choose **Connect a Data Source**, pick your database (PostgreSQL, MySQL, ClickHouse and many more) and enter its address and credentials. **Test Connection** tells you if Redash can reach it.",
    "Choose **Create** → **New Query**, write SQL against that source and **Execute** it. Give the query a name, **Save** it, and choose **Add Visualization** to chart the result.",
    "Choose **Create** → **New Dashboard**, add your chart with **Add Widget**, then **Publish** the dashboard so your team can find it.",
  ],
  faqs: [
    {
      q: "Is self-hosted Redash free?",
      a: "Yes. Redash is open source under the BSD 2-Clause license, with no limit on users, queries or dashboards. You pay only for the server it runs on. Redash's own hosted service shut down in 2021, so self-hosting is the way to run it now.",
    },
    {
      q: "Who can open my Redash?",
      a: "Anyone with the address reaches Redash's own sign-in. Until you fill in the setup form, whoever opens the address first can create the admin account, so do that right after the deploy. After that, only people you invite can sign in, and Redash has no public sign-up.",
    },
    {
      q: "How do I invite my team without email?",
      a: "Open **Settings** → **Users** → **New User** and enter their name and email. Without an email server, Redash shows an invite link right there instead of sending it; copy it to the person, and they set their own password. An admin can also open anyone's page under **Users** and choose **Send Password Reset Email**, which shows the reset link when no email server is set up.",
    },
    {
      q: "How do I set up email for alerts and invites?",
      a: "Set `REDASH_MAIL_SERVER`, `REDASH_MAIL_PORT`, `REDASH_MAIL_USE_TLS`, `REDASH_MAIL_USERNAME`, `REDASH_MAIL_PASSWORD` and `REDASH_MAIL_DEFAULT_SENDER` on the redash, redash-scheduler and redash-worker services in the dashboard and deploy. Redash then emails invites, password resets and alerts. Until you do, a **Forgot password** request sends nothing, so reset passwords from **Settings** → **Users**. Redash logs only that sending failed, never the link.",
    },
    {
      q: "Can I share a dashboard with people outside Redash?",
      a: "Yes. Open the dashboard, choose **Share** and turn on **Allow public access**. Redash gives you a secret link that anyone can open without signing in, and you can turn it off again at any time. A single chart can be embedded in another page with **Embed Elsewhere** from its menu on the query page.",
    },
    {
      q: "How do I keep dashboards up to date?",
      a: "Give each query a **Refresh Schedule**, from every minute to once a month. The scheduler queues it and the redash-worker service runs it, so the dashboard shows fresh results when anyone opens it. To run more queries at once, raise the worker's replica count in the dashboard.",
    },
    {
      q: "Where does Redash keep its data?",
      a: "Queries, dashboards, users, data source settings and cached query results live in the PostgreSQL service. Redash encrypts the saved data source passwords with a key the template generated for you. Redis holds only the job queue.",
    },
  ],
  license: "BSD-2-Clause",
  verified: "2026-12-17",
  pairsWith: ["superset", "metabase", "postgres", "clickhouse"],
};

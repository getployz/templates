import { readFileSync } from "node:fs";
import type { TemplateMeta } from "../../src/meta.ts";
import { clickhouse, config, type EnvInput, group, hex, input, inputRef, mariadb, redis, ref, seaweedfs, service, template } from "../../src/helpers.ts";

export const meta: TemplateMeta = {
  tags: ["appwrite", "backend", "baas", "firebase-alternative", "auth", "database", "storage", "realtime", "messaging"],
  website: "https://appwrite.io",
  repository: "https://github.com/appwrite/appwrite",
  docs: "https://appwrite.io/docs/advanced/self-hosting",
  author: "getployz",
  primaryKeyword: "appwrite self hosted",
  secondaryKeywords: [
    "self host appwrite",
    "appwrite docker",
    "appwrite docker compose",
    "appwrite hosting",
    "firebase alternative self hosted",
  ],
  title: "Self-host Appwrite, the open-source backend for web and mobile apps",
  summary: "Run Appwrite on your own server: auth, databases, file storage, realtime and messaging for your apps, with files in S3 and the Appwrite Console.",
  about: "Appwrite is an open-source backend for web, mobile and Flutter apps. One API and its SDKs give your app user sign-up and sign-in (email, phone, magic links, OAuth and teams), databases with tables, rows, permissions and queries, file storage with image previews, realtime subscriptions, and email, SMS and push messaging. You manage it all, across as many projects as you like, from the Appwrite Console.\n\nThis template follows Appwrite's official Docker Compose install. The API, realtime server, Console, background worker, scheduler and maintenance tasks each run as their own service, on MariaDB, Redis and ClickHouse for usage stats. Uploaded files go to an S3 store (SeaweedFS) instead of a local folder, so the app services have no volumes. A small Caddy gateway serves the API, realtime and Console on one address, as Appwrite's own Traefik does. Appwrite Functions and Sites aren't included: they start a container per deployment through the Docker socket, which a Ployz service can't reach.",
  replaces: [
    { name: "Appwrite Cloud Pro", url: "https://appwrite.io/pricing", price: "From $25 a month per project, plus usage" },
    { name: "Firebase Blaze", url: "https://firebase.google.com/pricing", price: "Pay as you go" },
  ],
  minServer: { cpus: 2, memoryGb: 4, diskGb: 40 },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Add memory for busy projects.",
  },
  firstSteps: [
    "Once the deploy finishes, open the address of the **appwrite** service in the dashboard. It opens the Appwrite Console, and the same address with `/v1` is your API endpoint.",
    "Choose **Sign up** and create your account with your name, email and a password. The first account becomes the Console's owner, and sign-up then closes to everyone else; invite teammates from your organization instead.",
    "Create your first project, then under **Apps** add a platform (Web, Flutter, Android or Apple) with your app's hostname or bundle ID, so the API accepts requests from your app.",
    "Open **Databases**, create a database and a table, add a column or two and a row. Point an Appwrite SDK at `https://<your address>/v1` with your project ID, and sign up a user or list your rows from your app.",
  ],
  faqs: [
    {
      q: "Is self-hosted Appwrite free?",
      a: "Yes. Appwrite is open source under the BSD 3-Clause license, and a self-hosted Appwrite has no limits on projects, users, rows or requests. You pay only for the server it runs on.",
    },
    {
      q: "Are Appwrite Functions and Sites included?",
      a: "No. Appwrite runs each function and site build in its own container, which its executor starts through the host's Docker socket, and a Ployz service can't reach the Docker socket. The Console still shows **Functions** and **Sites**, but deployments there won't build. Auth, Databases, Storage, Realtime and Messaging all work. To run server code next to Appwrite, deploy it as its own service in the same Ployz project and call Appwrite's API with an API key.",
    },
    {
      q: "How is this different from Appwrite's docker compose install?",
      a: "It runs the same images and settings as the official install, with the combined worker topology Appwrite recommends. The secrets the installer would write to `.env` (the encryption key, database and Redis passwords, and the rest) are generated at install. A Caddy gateway takes the place of Traefik, files go to S3 instead of a local volume, and MariaDB holds the data, which Appwrite supports beside PostgreSQL and MongoDB. Left out: Functions and Sites (they need the Docker socket), MQTT push for IoT clients (it needs raw TCP ports) and the optional AI code-review and embedding containers.",
    },
    {
      q: "Who can reach my Appwrite?",
      a: "The Console and the API share one public address, as on Appwrite Cloud. Appwrite keeps its own accounts, so there's no Ployz login in front of it: the first account you sign up becomes the owner, and the Console then refuses new sign-ups. Your apps' users sign up through each project's Auth, and what they can read or write is set by each table's and bucket's permissions. MariaDB, Redis, ClickHouse and the S3 store are only on the private network.",
    },
    {
      q: "How do I send emails for verification, magic links and password resets?",
      a: "Fill in the SMTP fields at install. To add them later, set `_APP_SMTP_HOST`, `_APP_SMTP_PORT`, `_APP_SMTP_USERNAME`, a Sealed `_APP_SMTP_PASSWORD` and `_APP_SYSTEM_EMAIL_ADDRESS` on each of the api, worker and mails services, then deploy. Appwrite uses STARTTLS when the server offers it; for a server on port 465, set `_APP_SMTP_SECURE` to `ssl`. Without SMTP, Appwrite refuses to send email instead of logging it, so email sign-in methods answer with an error until it's set up. A project can also use its own SMTP server under its **Settings** → **SMTP**.",
    },
    {
      q: "Where is my data stored?",
      a: "Projects, users, tables and rows live in MariaDB on the mariadb service's volume. Uploaded files, image previews and their cache go to the S3 store (the s3 service, on its own volume). Usage stats live in ClickHouse. Ployz snapshots volumes on the server before each deploy and hourly when they change; to keep copies off the server, add your own S3 bucket under **Organization** → **Backups**. Appwrite's own **Migrations** can also move a project to or from Appwrite Cloud, Firebase, Supabase or NHost.",
    },
    {
      q: "What server do I need?",
      a: "2 vCPUs, 4 GB of memory and 40 GB of disk is enough to start. The fifteen services use about 1 GB of memory at rest, the images take about 4 GB of disk, and Ployz reserves each volume's full size up front: 5 GB each for MariaDB, Redis and ClickHouse and 10 GB for files. You can grow a volume later from the dashboard.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add it to the appwrite service in the dashboard and deploy. Appwrite reads its domain from the service's public address, so links in emails and OAuth redirects follow the new one. Point your SDKs at `https://<your domain>/v1` afterwards.",
    },
    {
      q: "How do updates work?",
      a: "The Appwrite services follow the `2.8` tag, so a deploy picks up Appwrite 2.8's patch releases, and Appwrite migrates its own tables when the API starts. The Console is pinned to the version Appwrite ships with 2.8 and moves with template updates. Moving to a new minor version is a template update: read Appwrite's release notes and back up your MariaDB volume first.",
    },
  ],
  license: "BSD-3-Clause",
  verified: "2026-12-18",
  pairsWith: ["supabase", "pocketbase", "n8n"],
};

const file = (path: string) => readFileSync(new URL(`./files/${path}`, import.meta.url), "utf8");
const IMAGE = "appwrite/appwrite:2.8";
const host = (key: string) => ref(key, "PLOYZ_PRIVATE_DOMAIN");
const domain = ref("appwrite", "PLOYZ_PUBLIC_DOMAIN");
const fromApi = (name: string) => ref("api", name);
const running = (pattern: string) => ({ command: ["pgrep", "-f", pattern], timeoutSeconds: 120 });

// Appwrite's compose file and utopia-php/database's test stack both run MariaDB 10.11.
const db = mariadb("mariadb", { version: "10.11", database: "appwrite", settings: { "innodb-flush-method": "fsync" } });
const cache = redis("redis");
const usage = clickhouse("clickhouse", { user: "appwrite", env: { CLICKHOUSE_DB: "appwrite" } });
const s3 = seaweedfs("s3", { sizeGb: 10, buckets: "appwrite" });
const usageDsn = `http://${usage.env.CLICKHOUSE_USER}:${usage.env.CLICKHOUSE_PASSWORD}@${usage.env.CLICKHOUSE_HOST}:8123/appwrite`;

const redisEnv = {
  _APP_REDIS_HOST: cache.env.REDISHOST,
  _APP_REDIS_PORT: cache.env.REDISPORT,
  _APP_REDIS_USER: cache.env.REDISUSER,
  _APP_REDIS_PASS: cache.env.REDISPASSWORD,
};

/** Email settings, read by the services that send mail; an SMTP field left empty at install leaves its variable out. */
const smtpEnv = {
  _APP_SMTP_HOST: inputRef("SMTP_HOST"),
  _APP_SMTP_PORT: inputRef("SMTP_PORT"),
  _APP_SMTP_SECURE: "",
  _APP_SMTP_USERNAME: inputRef("SMTP_USERNAME"),
  _APP_SMTP_PASSWORD: inputRef("SMTP_PASSWORD"),
  _APP_SYSTEM_EMAIL_NAME: "Appwrite",
  _APP_SYSTEM_EMAIL_ADDRESS: inputRef("SMTP_FROM"),
};

/** What every service on Appwrite's main image reads, as Appwrite's installer writes it to `.env`. */
const platform: Record<string, EnvInput> = {
  _APP_ENV: "production",
  _APP_EDITION: "self-hosted",
  _APP_LOCALE: "en",
  _APP_DOMAIN: domain,
  _APP_DOMAIN_TARGET: domain,
  _APP_DOMAIN_TARGET_CNAME: domain,
  _APP_CONSOLE_DOMAIN: domain,
  _APP_OPTIONS_FORCE_HTTPS: "enabled",
  _APP_OPTIONS_ROUTER_FORCE_HTTPS: "disabled",
  _APP_OPTIONS_ABUSE: "enabled",
  _APP_OPTIONS_ROUTER_PROTECTION: "disabled",
  _APP_CONSOLE_WHITELIST_ROOT: "enabled",
  _APP_EMBEDDING: "disabled",
  _APP_OPENSSL_KEY_V1: fromApi("_APP_OPENSSL_KEY_V1"),
  _APP_NOTIFICATIONS_TRACKING_SECRET: fromApi("_APP_NOTIFICATIONS_TRACKING_SECRET"),
  _APP_EXECUTOR_SECRET: fromApi("_APP_EXECUTOR_SECRET"),
  ...redisEnv,
  _APP_DB_ADAPTER: "mariadb",
  _APP_DB_HOST: db.env.MYSQLHOST,
  _APP_DB_PORT: db.env.MYSQLPORT,
  _APP_DB_SCHEMA: db.env.MYSQLDATABASE,
  _APP_DB_USER: db.env.MYSQLUSER,
  _APP_DB_PASS: db.env.MYSQLPASSWORD,
  _APP_USAGE_STATS: "enabled",
  _APP_CONNECTIONS_DB_USAGE: usageDsn,
  _APP_CONNECTIONS_DB_EXECUTIONS: usageDsn,
  _APP_STORAGE_DEVICE: "s3",
  _APP_STORAGE_S3_ACCESS_KEY: s3.env.S3_ACCESS_KEY_ID,
  _APP_STORAGE_S3_SECRET: s3.env.S3_SECRET_ACCESS_KEY,
  _APP_STORAGE_S3_REGION: s3.env.S3_REGION,
  _APP_STORAGE_S3_ENDPOINT: s3.env.S3_ENDPOINT,
  _APP_STORAGE_S3_BUCKET: "appwrite",
  _APP_STORAGE_S3_PATH_STYLE: "true",
  _APP_STORAGE_LIMIT: "30000000",
  _APP_STORAGE_PREVIEW_LIMIT: "20000000",
  _APP_STORAGE_ANTIVIRUS: "disabled",
  _APP_GEO_ENDPOINT: `http://${host("geo")}/v1`,
  _APP_GEO_SECRET: ref("geo", "GEO_SECRET"),
  _APP_EXIFTOOL_HOST: `http://${host("exiftool")}:8080`,
  _APP_MIGRATION_HOST: host("api"),
};

const gateway = service("appwrite", {
  image: "caddy:2",
  template: { id: "appwrite", version: 2 },
  startCommand: ["caddy", "run", "--config", "/etc/appwrite/Caddyfile", "--adapter", "caddyfile"],
  healthcheck: { command: ["wget", "-q", "-O", "/dev/null", "http://localhost:8080/v1/health/version"], timeoutSeconds: 300 },
  public: { port: 8080 },
  env: {
    APPWRITE_API: `${host("api")}:80`,
    APPWRITE_REALTIME: `${host("realtime")}:80`,
    APPWRITE_CONSOLE: `${host("console")}:3000`,
  },
});

const api = service("api", {
  image: IMAGE,
  healthcheck: { command: "test -f /tmp/.appwrite-ready && curl -fsS -o /dev/null http://localhost/v1/health/version", timeoutSeconds: 300 },
  env: {
    ...platform,
    PORT: "80",
    _APP_OPENSSL_KEY_V1: { value: hex(32), exported: true },
    _APP_NOTIFICATIONS_TRACKING_SECRET: { value: hex(32), exported: true },
    _APP_EXECUTOR_SECRET: { value: hex(32), exported: true },
    ...smtpEnv,
  },
});

const realtime = service("realtime", {
  image: IMAGE,
  startCommand: "realtime",
  healthcheck: running("app/realtime.php"),
  env: { ...platform, PORT: "80" },
});

const worker = service("worker", {
  image: IMAGE,
  startCommand: "worker",
  healthcheck: running("^Worker V1"),
  env: { ...platform, ...smtpEnv, _APP_WORKERS_NUM: "1", _APP_WORKER_MAX_COROUTINES: "84" },
});

const scheduler = service("scheduler", {
  image: IMAGE,
  startCommand: "schedule",
  healthcheck: running("^schedule"),
  env: { ...platform, _APP_WORKER_MAX_COROUTINES: "8" },
});

const maintenance = service("maintenance", {
  image: IMAGE,
  startCommand: "maintenance",
  healthcheck: running("^Maintenance V1"),
  env: platform,
});

const interval = service("interval", {
  image: IMAGE,
  startCommand: "interval",
  healthcheck: running("^Interval V1"),
  env: platform,
});

const mails = service("mails", {
  image: `${IMAGE}-worker-mails`,
  healthcheck: "none",
  env: {
    _APP_ENV: "production",
    _APP_CONSOLE_DOMAIN: domain,
    _APP_OPTIONS_FORCE_HTTPS: "enabled",
    _APP_WORKER_MAX_COROUTINES: "6",
    ...redisEnv,
    ...smtpEnv,
  },
});

const consoleUi = service("console", {
  image: "appwrite/new:1.2.401-self-hosted",
  healthcheck: { path: "/health", port: 3000, timeoutSeconds: 120 },
  env: {
    VITE_CONSOLE_PROFILE: "self-hosted",
    VITE_APPWRITE_VERSION: "2.8.0",
    APPWRITE_ENDPOINT_SAME_ORIGIN: "true",
  },
});

const geo = service("geo", {
  image: "appwrite/geo:0.3.2",
  healthcheck: { path: "/v1/health", port: 80, timeoutSeconds: 120 },
  env: { GEO_SECRET: { value: hex(32), exported: true } },
});

const exiftool = service("exiftool", {
  image: "ghcr.io/appwrite/exiftool:0.1",
  healthcheck: { command: ["healthcheck"], timeoutSeconds: 60 },
  env: {},
});

export default template({
  id: "appwrite",
  version: 2,
  requires: ["healthcheck_port"],
  appVersion: "2.8",
  name: "Appwrite",
  description: "Open-source backend for web and mobile apps: auth, databases, file storage, realtime and messaging, with the Appwrite Console.",
  category: "development",
  icon: "appwrite",
  inputs: [
    input.string("SMTP_HOST", {
      label: "SMTP server",
      hint: "Optional. Appwrite sends verification, magic-link and password-reset emails through it, such as smtp.resend.com. Letters, digits, dots and dashes only. Leave empty to set it up later.",
      pattern: "[A-Za-z0-9.-]+",
    }),
    input.number("SMTP_PORT", {
      label: "SMTP port",
      hint: "587 for STARTTLS, which most providers offer.",
      default: 587,
      min: 1,
      max: 65535,
    }),
    input.string("SMTP_USERNAME", {
      label: "SMTP username",
      hint: "Leave empty if your SMTP server needs no sign-in.",
    }),
    input.secret("SMTP_PASSWORD", {
      label: "SMTP password",
      hint: "Your SMTP password or API key. Leave empty if your SMTP server needs no sign-in.",
      required: false,
    }),
    input.string("SMTP_FROM", {
      label: "Sender address",
      hint: "The address Appwrite's emails come from, which your SMTP provider must accept, such as noreply@yourdomain.com. Needed when you set an SMTP server.",
      format: "email",
    }),
  ],
  services: [gateway, api, consoleUi, realtime, worker, scheduler, maintenance, interval, mails, geo, exiftool, db.service, cache.service, usage.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...usage.volumes, ...s3.volumes],
  configs: [...usage.configs, config("gateway", [{ name: "Caddyfile", content: file("Caddyfile") }], [{ service: "appwrite", path: "/etc/appwrite" }])],
  groups: [
    group("Appwrite", [
      "appwrite",
      "api",
      "console",
      "realtime",
      "worker",
      "scheduler",
      "maintenance",
      "interval",
      "mails",
      "geo",
      "exiftool",
      "mariadb",
      "redis",
      "clickhouse",
      "s3",
    ]),
  ],
});

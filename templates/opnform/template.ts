import { readFileSync } from "node:fs";
import { config, group, postgres, redis, ref, rustfs, secret, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const VERSION = "2.8.9";
const bucket = "opnform";
const filesDir = "/opt/ployz";
const file = (path: string) => readFileSync(new URL(`./files/${path}`, import.meta.url), "utf8");

const db = postgres("postgres", { database: "opnform" });
const cache = redis("redis");
const s3 = rustfs("s3", { sizeGb: 10, buckets: bucket, public: true });

const publicUrl = `https://${ref("opnform", "PLOYZ_PUBLIC_DOMAIN")}`;

/**
 * What the API, the queue worker and the scheduler share. Browsers upload files straight to the S3 store with a URL the
 * API signs, so the API signs for the store's public address. Mail is dropped until you set up SMTP, so password-reset
 * links never land in the logs.
 */
const laravel = {
  APP_ENV: "production",
  APP_DEBUG: "false",
  APP_URL: publicUrl,
  FRONT_URL: publicUrl,
  SELF_HOSTED: "true",
  LOG_CHANNEL: "stderr",
  LOG_LEVEL: "warning",
  TRUSTED_PROXIES: "10.0.0.0/8,172.16.0.0/12,192.168.0.0/16,fc00::/7",
  DB_CONNECTION: "pgsql",
  DB_HOST: db.env.PGHOST,
  DB_PORT: db.env.PGPORT,
  DB_DATABASE: db.env.PGDATABASE,
  DB_USERNAME: db.env.PGUSER,
  DB_PASSWORD: db.env.PGPASSWORD,
  REDIS_HOST: cache.env.REDISHOST,
  REDIS_PORT: cache.env.REDISPORT,
  REDIS_PASSWORD: cache.env.REDISPASSWORD,
  CACHE_DRIVER: "redis",
  QUEUE_CONNECTION: "redis",
  SESSION_DRIVER: "redis",
  FILESYSTEM_DRIVER: "s3",
  S3_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
  S3_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
  S3_REGION: s3.env.S3_REGION,
  S3_BUCKET: bucket,
  S3_ENDPOINT: `https://${ref("s3", "PLOYZ_PUBLIC_DOMAIN")}`,
  S3_USE_PATH_STYLE_ENDPOINT: "true",
  MAIL_MAILER: "array",
  PHP_MEMORY_LIMIT: "1G",
  PHP_MAX_EXECUTION_TIME: "600",
  PHP_UPLOAD_MAX_FILESIZE: "64M",
  PHP_POST_MAX_SIZE: "64M",
};

const sharedSecrets = {
  APP_KEY: ref("api", "APP_KEY"),
  JWT_SECRET: ref("api", "JWT_SECRET"),
  FRONT_API_SECRET: ref("api", "FRONT_API_SECRET"),
};

const image = `jhumanj/opnform-api:${VERSION}`;

/**
 * The API is PHP-FPM, which speaks FastCGI rather than HTTP, so its check asks PHP-FPM for OpnForm's health route the
 * way nginx does. The route answers only when PostgreSQL and Redis do. Its storage directory keeps the keys that sign
 * OpnForm's MCP sign-ins, which the image makes on first start.
 */
const api = service("api", {
  image,
  preDeployCommand: ["php", "artisan", "migrate", "--force"],
  preDeployTimeout: 600,
  healthcheck: { command: ["php", `${filesDir}/healthcheck.php`], timeoutSeconds: 300 },
  env: {
    ...laravel,
    APP_KEY: { value: secret(32, "a-zA-Z0-9"), exported: true },
    JWT_SECRET: { value: secret(40, "a-zA-Z0-9"), exported: true },
    FRONT_API_SECRET: { value: secret(40, "a-zA-Z0-9"), exported: true },
  },
});

const worker = service("worker", {
  image,
  startCommand: ["php", "artisan", "queue:work", "--queue=default,form-view-country"],
  replaceEntrypoint: false,
  healthcheck: { command: ["pgrep", "-f", "artisan queue:work"], timeoutSeconds: 300 },
  env: { ...laravel, ...sharedSecrets },
});

const scheduler = service("scheduler", {
  image,
  startCommand: ["php", "artisan", "schedule:work"],
  replaceEntrypoint: false,
  healthcheck: { command: ["php", "artisan", "app:scheduler-status", "--mode=check", "--max-minutes=3"], timeoutSeconds: 300 },
  env: { ...laravel, ...sharedSecrets },
});

/**
 * The Nuxt app. Its check asks its own server route for OpnForm's settings, which it reads from the API, and answers 200
 * before and after the setup form. Pages such as /login redirect to /setup until then, which the probe counts as failing.
 */
const ui = service("ui", {
  image: `jhumanj/opnform-client:${VERSION}`,
  healthcheck: { path: "/api/feature-flags", port: 3000, timeoutSeconds: 300 },
  env: {
    NUXT_PUBLIC_APP_URL: publicUrl,
    NUXT_PUBLIC_API_BASE: `${publicUrl}/api`,
    NUXT_PRIVATE_API_BASE: "http://${{ opnform.PLOYZ_PRIVATE_DOMAIN }}/api",
    NUXT_API_SECRET: ref("api", "FRONT_API_SECRET"),
  },
});

/**
 * nginx in front, as in OpnForm's own Docker setup: `/api` and a few routes go to PHP-FPM, everything else to the Nuxt
 * app. It looks the two up by name on each request, so it starts before them and follows them to a new address.
 */
const web = service("opnform", {
  image: "nginx:1.30-alpine",
  template: { id: "opnform", version },
  healthcheck: { path: "/api/healthcheck", port: 80, timeoutSeconds: 300 },
  public: { port: 80 },
  env: {
    NGINX_ENTRYPOINT_LOCAL_RESOLVERS: "1",
    UI_HOST: "${{ ui.PLOYZ_PRIVATE_DOMAIN }}",
    API_HOST: "${{ api.PLOYZ_PRIVATE_DOMAIN }}",
  },
});

export default template({
  id: "opnform",
  version,
  requires: ["healthcheck_port"],
  appVersion: VERSION,
  name: "OpnForm",
  description: "Open-source form builder, a Typeform and Tally alternative, with file uploads in S3, on PostgreSQL and Redis.",
  category: "productivity",
  icon: "opnform",
  services: [web, api, worker, scheduler, ui, db.service, cache.service, s3.service],
  volumes: [volume("api-storage", [{ service: "api", path: "/usr/share/nginx/html/storage" }], { sizeGb: 1 }), ...db.volumes, ...cache.volumes, ...s3.volumes],
  configs: [
    config("nginx", [{ name: "default.conf.template", content: file("default.conf.template") }], [{ service: "opnform", path: "/etc/nginx/templates" }]),
    config("healthcheck", [{ name: "healthcheck.php", content: file("healthcheck.php") }], [{ service: "api", path: filesDir }]),
    ...s3.configs,
  ],
  groups: [group("OpnForm", ["opnform", "api", "worker", "scheduler", "ui", "postgres", "redis", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["opnform", "form builder", "forms", "surveys", "typeform alternative", "tally alternative", "postgres"],
  website: "https://opnform.com",
  repository: "https://github.com/OpnForm/OpnForm",
  docs: "https://docs.opnform.com",
  author: "getployz",
  primaryKeyword: "opnform self hosted",
  secondaryKeywords: [
    "opnform docker",
    "self host opnform",
    "open source form builder",
    "typeform alternative self hosted",
    "tally alternative open source",
    "self hosted form builder",
  ],
  title: "Self-host OpnForm, the open-source form builder",
  summary: "Run OpnForm on a server you rent: build forms and surveys with logic and file uploads, share or embed them, and keep every answer on your own server.",
  about:
    "OpnForm is an open-source form builder, an alternative to Typeform, Tally and Google Forms. You build a form from blocks in the browser: text, email, choices, ratings, dates, file uploads, signatures, payments and more, with conditional logic, hidden fields, pages and your own colours and fonts. Share it as a link or embed it in your website, then read the answers in a table, export them, see how many people viewed and finished it, and send each answer to email, Slack, Discord, a webhook, n8n or Make.\n\nSelf-hosting suits you if you want unlimited forms and answers with no per-response pricing and your data on your own server. This template runs OpnForm's API, queue worker, scheduler and web app with PostgreSQL, Redis and an S3 store for uploaded files, behind nginx as in OpnForm's own Docker setup. The free self-hosted edition has up to 2 users; an Enterprise license from OpnForm adds more.",
  replaces: [
    { name: "Typeform Basic", url: "https://www.typeform.com/pricing/", price: "$28 a month billed yearly, 100 responses a month" },
    { name: "Tally Pro", url: "https://tally.so/pricing", price: "$24 a month billed yearly" },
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
    "Open your OpnForm address, shown on the opnform service in the Ployz dashboard, once the deploy finishes.",
    "OpnForm opens on its setup form. Enter your name, your email and a password of at least 8 characters with a letter, a digit and a symbol, and choose **Create account**. You're the instance's admin, and the setup form is gone for good.",
    "Choose **Create Form**, pick **Classic** or **Focused**, then **Contact form** to start from a template. Add blocks such as **File** or **Rating** from the left, click a block to change its label and options, and choose **Publish Form**.",
    "Under **Share**, copy the form's link or the embed code for your website. Open the link in a private window, fill it in and submit it.",
    "Back in OpnForm, open the form's **Submissions** to read the answer and download any uploaded file, and **Integrations** to send each new answer to Slack, Discord, a webhook or n8n.",
  ],
  faqs: [
    {
      q: "Is self-hosted OpnForm free?",
      a: "Yes, for up to 2 users. OpnForm is open source under the AGPL-3.0, with unlimited forms and answers on your own server. The free self-hosted edition counts at most 2 users across the instance; more users and Enterprise features, such as custom SMTP per workspace, need a self-hosted Enterprise license you buy from OpnForm and enter under **Settings** → **License**. You pay your hosting provider for the server.",
    },
    {
      q: "Who can open my OpnForm?",
      a: "Anyone with a form's link can fill in that form. Building forms and reading answers needs an OpnForm account: the first person to open OpnForm creates the admin account on its setup form, and after that there's no sign-up: teammates join through an email invitation from **Settings** → **Workspace settings** → **Members** → **Invite User**, so set up email first (see below). OpnForm keeps its own accounts, so there's no Ployz login in front of it. Open your OpnForm address soon after the deploy to fill in the setup form yourself.",
    },
    {
      q: "Why don't emails arrive?",
      a: "The template doesn't set up email: `MAIL_MAILER` is `array`, which drops every message, so invitations, password resets, email verification and the **Email Notification** integration send nothing, and no reset link lands in the logs. Keep your admin password in a password manager. To send mail, set `MAIL_MAILER` to `smtp` and add `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD` (as a Sealed variable), `MAIL_ENCRYPTION` (`tls` or `ssl`), `MAIL_FROM_ADDRESS` and `MAIL_FROM_NAME` on the api and worker services, then deploy.",
    },
    {
      q: "Where are uploaded files kept?",
      a: "In the template's S3 store, the s3 service, which has its own public address: people filling in a form upload their files straight to it with a short-lived signed link, and you download them the same way from **Submissions**. Forms, answers, users and settings are in PostgreSQL. The api service's small volume keeps the keys OpnForm made for MCP sign-ins. Back up all three volumes together.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the opnform service in the dashboard, point its DNS at your server, and deploy again; OpnForm's links and the share links of your forms follow it. Uploads keep using the s3 service's own address, which you can give a domain of its own the same way.",
    },
    {
      q: "Can OpnForm use AI or connect to Google Sheets?",
      a: "Yes, with your own keys. AI form generation needs `OPEN_AI_API_KEY`, and the Google Sheets integration needs `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`: add them on the api and worker services as Sealed variables and deploy, since the worker runs the AI jobs and sends answers on to integrations. See OpnForm's [environment variables](https://docs.opnform.com/configuration/environment-variables).",
    },
    {
      q: "How do I back up OpnForm?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `opnform-postgres-data`, `opnform-s3-data` and `opnform-api-storage` volumes to it, hourly when they change: see [Back up volumes](/docs/services/backups). Restore them together. The template generates `APP_KEY`, which encrypts saved secrets such as integration tokens; keep it.",
    },
  ],
  pairsWith: ["n8n", "activepieces", "uptime-kuma"],
  license: "AGPL-3.0-only",
  licenseNote: "OpnForm's core is AGPL 3.0; the Enterprise features in its source are under OpnForm's own commercial license and stay off without a license key.",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 600,
    services: {
      opnform: 5,
      api: 71,
      worker: 78,
      scheduler: 16,
      ui: 305,
      postgres: 38,
      redis: 10,
      s3: 77,
    },
    diskMb: 15,
  },
};

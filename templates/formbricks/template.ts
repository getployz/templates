import { readFileSync } from "node:fs";
import { config, group, hex, postgres, redis, ref, seaweedfs, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const file = (path: string) => readFileSync(new URL(`./files/${path}`, import.meta.url), "utf8");

// Formbricks' and Hub's migrations create the pgvector extension, which the VectorChord build carries. SpiceDB and
// Hub each keep a database of their own on the same server, so Hub's migrations never land in an empty formbricks
// database before Prisma's, which refuses a database it didn't create.
const db = postgres("postgres", { database: "formbricks", vectorchord: true, databases: ["spicedb", "hub"] });
const dbUrl = (name: string) => `postgresql://${db.env.PGUSER}:${db.env.PGPASSWORD}@${db.env.PGHOST}:${db.env.PGPORT}/${name}?sslmode=disable`;
const cache = redis("redis");
const s3 = seaweedfs("s3", { sizeGb: 10, buckets: "formbricks", public: true });

const cubeAudience = { CUBEJS_JWT_ISSUER: "formbricks-web", CUBEJS_JWT_AUDIENCE: "formbricks-cube" };

const spicedb = service("spicedb", {
  image: "authzed/spicedb:v1.57.1",
  startCommand: ["serve"],
  replaceEntrypoint: false,
  preDeployCommand: ["spicedb", "datastore", "migrate", "head"],
  healthcheck: { command: ["grpc_health_probe", "-addr=localhost:50051"], timeoutSeconds: 120 },
  env: {
    SPICEDB_DATASTORE_ENGINE: "postgres",
    SPICEDB_DATASTORE_CONN_URI: dbUrl("spicedb"),
    SPICEDB_GRPC_PRESHARED_KEY: { value: hex(32), exported: true },
    SPICEDB_LOG_FORMAT: "json",
    SPICEDB_TELEMETRY_ENDPOINT: "",
  },
});

const app = service("formbricks", {
  image: "ghcr.io/formbricks/formbricks:6.3",
  template: { id: "formbricks", version },
  preDeployCommand: ["sh", "-c", "node packages/database/dist/scripts/apply-migrations.js && formbricks-authzed upgrade prepare"],
  preDeployTimeout: 600,
  healthcheck: { path: "/health/ready", port: 3000, timeoutSeconds: 300 },
  public: { port: 3000 },
  env: {
    WEBAPP_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    BETTER_AUTH_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    DATABASE_URL: db.env.DATABASE_URL,
    BETTER_AUTH_SECRET: hex(32),
    ENCRYPTION_KEY: hex(32),
    CRON_SECRET: hex(32),
    REDIS_URL: cache.env.REDIS_URL,
    SKIP_STARTUP_MIGRATION: "true",
    AUTHZED_ENABLED: "true",
    AUTHZED_ENDPOINT: "${{ spicedb.PLOYZ_PRIVATE_DOMAIN }}:50051",
    AUTHZED_TOKEN: ref("spicedb", "SPICEDB_GRPC_PRESHARED_KEY"),
    AUTHZED_SYSTEM_KEY: "formbricks",
    AUTHZED_INSECURE: "true",
    AUTHZED_CONSISTENCY: "fully_consistent",
    HUB_API_KEY: ref("hub", "API_KEY"),
    HUB_API_URL: "http://${{ hub.PLOYZ_PRIVATE_DOMAIN }}:8080",
    CUBEJS_API_SECRET: ref("cube", "CUBEJS_API_SECRET"),
    CUBEJS_API_URL: "http://${{ cube.PLOYZ_PRIVATE_DOMAIN }}:4000",
    ...cubeAudience,
    S3_ACCESS_KEY: s3.env.S3_ACCESS_KEY_ID,
    S3_SECRET_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    S3_REGION: s3.env.S3_REGION,
    S3_BUCKET_NAME: "formbricks",
    S3_ENDPOINT_URL: `https://${ref("s3", "PLOYZ_PUBLIC_DOMAIN")}`,
    S3_FORCE_PATH_STYLE: "1",
    EMAIL_VERIFICATION_DISABLED: "1",
    PASSWORD_RESET_DISABLED: "1",
  },
});

const hubImage = "ghcr.io/formbricks/hub:0.15";
const hubDatabase = dbUrl("hub");

const hub = service("hub", {
  image: hubImage,
  preDeployCommand: [
    "sh",
    "-c",
    'goose -dir /app/migrations postgres "$DATABASE_URL" up && river migrate-up --database-url "$DATABASE_URL"',
  ],
  healthcheck: { path: "/health", port: 8080, timeoutSeconds: 120 },
  env: {
    DATABASE_URL: hubDatabase,
    API_KEY: { value: hex(32), exported: true },
  },
});

const worker = service("hub-worker", {
  image: hubImage,
  startCommand: ["/app/hub-worker"],
  replaceEntrypoint: true,
  after: ["hub"],
  healthcheck: { command: ["pgrep", "-f", "/app/hub-worker"], timeoutSeconds: 120 },
  env: {
    DATABASE_URL: hubDatabase,
  },
});

const cube = service("cube", {
  image: "ghcr.io/formbricks/cube:1.8.35-2",
  after: ["hub"],
  healthcheck: { path: "/readyz", port: 4000, timeoutSeconds: 120 },
  env: {
    CUBEJS_DB_TYPE: "postgres",
    CUBEJS_DB_HOST: db.env.PGHOST,
    CUBEJS_DB_PORT: db.env.PGPORT,
    CUBEJS_DB_NAME: "hub",
    CUBEJS_DB_USER: db.env.PGUSER,
    CUBEJS_DB_PASS: db.env.PGPASSWORD,
    CUBEJS_API_SECRET: { value: hex(32), exported: true },
    ...cubeAudience,
    CUBEJS_DEFAULT_API_SCOPES: "meta,data",
    CUBEJS_EXTERNAL_DEFAULT: "false",
    CUBEJS_CACHE_AND_QUEUE_DRIVER: "memory",
    CUBEJS_DB_QUERY_TIMEOUT: "60s",
  },
});

export default template({
  id: "formbricks",
  version,
  requires: ["healthcheck_port"],
  appVersion: "6.3",
  name: "Formbricks",
  description: "Open-source survey and experience management, a Typeform and Qualtrics alternative, on PostgreSQL with uploads in S3.",
  category: "marketing",
  icon: "formbricks",
  services: [app, db.service, cache.service, s3.service, spicedb, hub, worker, cube],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  configs: [
    ...db.configs,
    config(
      "cube-config",
      [
        { name: "cube.js", content: file("cube/cube.js") },
        { name: "model/FeedbackRecords.js", content: file("cube/model/FeedbackRecords.js") },
      ],
      [{ service: "cube", path: "/cube/conf" }],
    ),
  ],
  groups: [group("Formbricks", ["formbricks", "postgres", "redis", "s3", "spicedb", "hub", "hub-worker", "cube"])],
});

export const meta: TemplateMeta = {
  tags: ["formbricks", "surveys", "forms", "nps", "feedback", "experience management", "typeform alternative", "postgres"],
  website: "https://formbricks.com",
  repository: "https://github.com/formbricks/formbricks",
  docs: "https://formbricks.com/docs/self-hosting/overview",
  author: "getployz",
  primaryKeyword: "formbricks self hosted",
  secondaryKeywords: [
    "formbricks docker",
    "self host formbricks",
    "formbricks docker compose",
    "open source survey tool",
    "typeform alternative",
    "qualtrics alternative",
  ],
  title: "Self-host Formbricks, the open-source survey platform, with Docker",
  summary: "Run Formbricks on PostgreSQL and S3 storage on your own server: link surveys, in-app and website surveys, and NPS, with every response kept on your server.",
  about:
    "Formbricks is an open-source survey and experience management platform. You build surveys in a visual editor with logic, hidden fields and many question types, then share them as a link, embed them on a website, or show them inside your web or mobile app with Formbricks' SDKs. Responses land in one place with summaries, filters, tags, CSV export, webhooks and integrations.\n\nIt suits a product team, researcher or business that wants Typeform, SurveyMonkey or Qualtrics-style feedback without sending respondents' answers to a third party. This template runs Formbricks 6.3 the way its own Docker Compose file does: the web app on PostgreSQL, Valkey for caching and background jobs, SpiceDB for permissions, Formbricks Hub and its worker for the unified feedback records, Cube for analytics, and an S3 bucket on SeaweedFS for uploaded files.",
  replaces: [
    {
      name: "Typeform Basic",
      url: "https://www.typeform.com/pricing/",
      price: "€25 a month billed yearly, for 100 responses a month",
    },
    {
      name: "Formbricks Cloud Pro",
      url: "https://formbricks.com/surveys/pricing",
      price: "$89 a month, or $74 a month billed yearly",
    },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Formbricks address, shown on the formbricks service in the dashboard, once the deploy finishes. Formbricks opens on its setup page.",
    "Create the first account with your name, email and a password, then log in with it. It becomes the owner of your organization, so do this right after the deploy: until then, anyone with the address can.",
    "Name your organization, then choose **Skip** on the invite step. Without email set up, teammates can't get invites yet.",
    "Choose **Start from scratch** or **Use a template**, write your questions and click **Save & Close**. The survey goes live as a link survey, and **Distribute** shows its public link.",
    "Open the link in a private window and answer it. The response appears under the survey's **Responses** and **Summary** within seconds.",
  ],
  faqs: [
    {
      q: "Is self-hosted Formbricks free?",
      a: "The Community Edition is, with no limit on surveys or responses: link surveys, website and in-app surveys, logic, hidden fields, file uploads, webhooks and integrations work without paying. Formbricks' Enterprise Edition features, such as roles and access control, contacts and segments, SSO, two-factor sign-in, audit logs, workflows, dashboards and removing Formbricks branding, need a license key from Formbricks. You pay your hosting provider for the server.",
    },
    {
      q: "Who can open my Formbricks?",
      a: "Anyone with the address. Respondents open link surveys and website and app surveys send answers to it without an account, and your team signs in with Formbricks' own accounts, so there's no Ployz login in front of it. The first account becomes the owner; after that, people join only when an owner or manager invites them.",
    },
    {
      q: "Do I need an email server?",
      a: "No. Without one, sign-up skips email verification and **Forgot password** is off, so keep your password in a password manager. To invite teammates by email, send survey invitations, follow-ups and response notifications, set `MAIL_FROM`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` and a Sealed `SMTP_PASSWORD` on the formbricks service, and set `EMAIL_VERIFICATION_DISABLED` and `PASSWORD_RESET_DISABLED` to `0` if you want those flows, then deploy.",
    },
    {
      q: "Where are uploaded files kept?",
      a: "In the `formbricks` bucket on the s3 service (SeaweedFS), which has its own public address: respondents' browsers upload files from a **File Upload** question straight to it with a short-lived signed link. Formbricks reads files back and serves them itself, so the bucket allows no anonymous reads.",
    },
    {
      q: "What are SpiceDB, Hub and Cube for?",
      a: "Formbricks 6 needs all three. SpiceDB decides who can see and change what. Formbricks Hub keeps every response as a feedback record, and the hub-worker service delivers its webhooks and background jobs. Cube answers the charts on dashboards from Hub's records. SpiceDB and Hub each have their own database on the same PostgreSQL service. They talk to the formbricks service over the private network only.",
    },
    {
      q: "How much memory does Formbricks need?",
      a: "Give it 4 GB. The web app takes most of it, and PostgreSQL, Valkey, SpiceDB, Hub, Cube and SeaweedFS add a few hundred megabytes together.",
    },
    {
      q: "How do I update Formbricks?",
      a: "The template follows Formbricks 6.3, so each deploy picks up its newest 6.3 release. Before the new version starts, the deploy runs Formbricks' database migrations and prepares SpiceDB's permissions, and Hub runs its own migrations. Moving to a newer minor release is a template update; read Formbricks' release notes first.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add the domain to the formbricks service in the dashboard and deploy. `WEBAPP_URL` and `BETTER_AUTH_URL` follow the first domain on the service, so sign-in and survey links use it. Surveys you already shared keep working only on the old address while it stays on the service.",
    },
  ],
  license: "AGPL-3.0-only",
  licenseNote: "Formbricks' core is AGPL 3.0; the Enterprise Edition features in its source are under Formbricks' own commercial license and stay off without a license key.",
  verified: "2026-12-17",
  pairsWith: ["n8n", "matomo", "metabase"],
};

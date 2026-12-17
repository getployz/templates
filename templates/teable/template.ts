import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["teable", "airtable-alternative", "no-code", "database", "spreadsheet", "postgres", "redis", "s3"],
  website: "https://teable.ai",
  repository: "https://github.com/teableio/teable",
  docs: "https://help.teable.ai/en/deploy/docker-compose",
  author: "getployz",
  primaryKeyword: "teable self hosted",
  secondaryKeywords: [
    "self host teable",
    "teable docker",
    "teable docker compose",
    "airtable alternative self hosted",
    "postgres spreadsheet",
  ],
  title: "Self-host Teable, the Airtable alternative built on PostgreSQL",
  summary: "Run Teable Community on PostgreSQL, Redis and S3 storage on a server you rent: spreadsheet-style bases with typed fields, views, forms and a REST API.",
  about: "Teable is a no-code database with a spreadsheet interface, in the spirit of Airtable, built on PostgreSQL. You build bases of tables with typed fields such as attachments, links to other tables, formulas, ratings and dates, look at them as grids, kanbans, galleries, calendars and forms, and edit them with your team in real time. Every table gets a REST API, and the records live in plain PostgreSQL tables.\n\nThis template runs **Teable Community**, the AGPL edition, from Teable's community image. It keeps the data in PostgreSQL, the cache and job queue in Redis, and attachments in an S3 store, so the Teable service keeps nothing on disk. Teable keeps its own accounts: the first person to sign up becomes the instance admin.",
  replaces: [
    {
      name: "Airtable Team",
      url: "https://airtable.com/pricing",
      price: "$20 per seat a month, billed annually",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Teable address, shown on the teable service in the Ployz dashboard, once the deploy finishes.",
    "Teable opens on its sign-up page. Enter your email and a password and choose **Sign up**. The first account becomes Teable's instance admin, so do it right after the deploy. Teable doesn't ask you to confirm the email.",
    "Choose **Create a space**, name it, then **Create a project**. Choose **Create** → **Table**, and add fields with the **+** after the last column, such as a **Number** and an **Attachment** field.",
    "Add rows with **Add record**. Open a row and choose **Upload file** under an attachment field; Teable shows its thumbnail in the grid.",
    "To use the API, choose your name → **Personal access tokens** → **Create new token**, pick an expiry and **Edit data**, and call `GET /api/table/<table id>/record` on your address with the header `Authorization: Bearer <token>`. The table id starts with `tbl` in the table's address.",
  ],
  faqs: [
    {
      q: "Who can open my Teable?",
      a: "Anyone with the address reaches Teable's sign-in and sign-up pages. Teable keeps its own accounts, so there's no Ployz login in front of it: shared views and forms must open for people without an account, and scripts call the API with their own tokens. The first person to sign up becomes the instance admin. To stop others signing up, open **System Admin** → **Instance settings** and turn off **Allow creating new accounts**, then invite your team to your space instead.",
    },
    {
      q: "Where does Teable keep my data?",
      a: "Spaces, bases, tables, records and users live in the PostgreSQL service; each table is a real PostgreSQL table. Redis holds Teable's cache, job queues and real-time updates. Attachments and their thumbnails go to the S3 store in the template, so the teable service keeps nothing on disk. The template generates `SECRET_KEY`, which signs sessions and encrypts access tokens and stored credentials; keep it for the life of the install.",
    },
    {
      q: "Why does the S3 store have a public address?",
      a: "Your browser uploads attachments straight to the store and opens them from it through short-lived signed links, so it must be reachable from outside your Servers. The private bucket only answers signed links Teable makes; the public bucket, which holds avatars and other public images, is readable by anyone with a file's link, which holds a long random name.",
    },
    {
      q: "Does Teable send email?",
      a: "Not until you set it up. Without a mail server, Teable sends no invitations, notifications or password-reset emails, so nobody can reset a forgotten password. Add your SMTP server under **System Admin** → **Instance settings** → **Email config**. Until then, share invitation links from your space instead. The template sets `LOG_LEVEL` to `warn` because Teable writes every unsent email, reset links included, to its log at the info level.",
    },
    {
      q: "Community or Enterprise?",
      a: "This template runs Teable Community, from the `teable-community` image, which is open source under the AGPL v3 with no limit on users, bases or rows. Teable's default image also bundles the code of its paid Enterprise edition, which needs a license from Teable.",
    },
    {
      q: "How do updates work?",
      a: "Teable has no version line to follow, only dated release builds, so the template pins one. Before the new version starts, each deploy runs Teable's database migrations. To update, change the image on the teable service to a newer `release.` tag from Teable's package page and deploy.",
    },
  ],
  license: "AGPL-3.0-only",
  verified: "2026-12-17",
  pairsWith: ["baserow", "nocodb", "n8n"],
};

import { base64, group, postgres, redis, ref, seaweedfs, service, template } from "../../src/helpers.ts";

const version = 1;

const db = postgres("postgres", { database: "teable" });
const cache = redis("redis");
const s3 = seaweedfs("s3", { sizeGb: 10, buckets: "teable-public,teable-private", public: true, publicRead: ["teable-public/*"] });
const s3Public = `https://${ref("s3", "PLOYZ_PUBLIC_DOMAIN")}`;

const app = service("teable", {
  image: "ghcr.io/teableio/teable-community:release.2026-12-17T03-36-36Z.1742",
  template: { id: "teable", version },
  preDeployCommand: ["scripts/start.sh", "migrate-only"],
  preDeployTimeout: 900,
  startCommand: "skip-migrate",
  healthcheck: { path: "/health", timeoutSeconds: 120 },
  public: { port: 3000 },
  env: {
    PUBLIC_ORIGIN: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    LOG_LEVEL: "warn",
    SECRET_KEY: base64(33),
    PRISMA_DATABASE_URL: db.env.DATABASE_URL,
    BACKEND_CACHE_REDIS_URI: cache.env.REDIS_URL,
    BACKEND_STORAGE_PROVIDER: "s3",
    BACKEND_STORAGE_PUBLIC_BUCKET: "teable-public",
    BACKEND_STORAGE_PRIVATE_BUCKET: "teable-private",
    BACKEND_STORAGE_PUBLIC_URL: `${s3Public}/teable-public`,
    BACKEND_STORAGE_S3_REGION: s3.env.S3_REGION,
    BACKEND_STORAGE_S3_ENDPOINT: s3Public,
    BACKEND_STORAGE_S3_INTERNAL_ENDPOINT: s3.env.S3_ENDPOINT,
    BACKEND_STORAGE_S3_FORCE_PATH_STYLE: "true",
    BACKEND_STORAGE_S3_INTERNAL_FORCE_PATH_STYLE: "true",
    BACKEND_STORAGE_S3_ACCESS_KEY: s3.env.S3_ACCESS_KEY_ID,
    BACKEND_STORAGE_S3_SECRET_KEY: s3.env.S3_SECRET_ACCESS_KEY,
  },
});

export default template({
  id: "teable",
  version,
  requires: ["healthcheck_port"],
  appVersion: "release.2026-12-17",
  name: "Teable",
  description: "A no-code database and Airtable alternative on PostgreSQL, with grid, kanban, form and calendar views and a REST API, with attachments in S3.",
  category: "productivity",
  icon: "teable",
  services: [app, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  configs: s3.configs,
  groups: [group("Teable", ["teable", "postgres", "redis", "s3"])],
});

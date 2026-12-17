import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["twenty", "crm", "sales", "salesforce-alternative", "hubspot-alternative", "postgres", "open-source"],
  website: "https://twenty.com",
  repository: "https://github.com/twentyhq/twenty",
  docs: "https://docs.twenty.com/developers/self-hosting/docker-compose",
  author: "getployz",
  primaryKeyword: "twenty crm self hosted",
  secondaryKeywords: [
    "self host twenty",
    "twenty crm docker",
    "open source crm",
    "salesforce alternative self hosted",
    "hubspot alternative open source",
  ],
  title: "Self-host Twenty, the open-source CRM",
  summary: "Run Twenty CRM with its background worker on PostgreSQL, Redis and S3 storage on a server you rent, with no per-seat bill.",
  about: "Twenty is an open-source CRM in the spirit of Notion and Airtable: companies, people and opportunities in fast table and kanban views, custom objects and fields you add in the browser, notes, tasks, files, workflows and a REST and GraphQL API for everything.\n\nIt suits a team that wants a modern CRM it owns, without paying per seat. This template runs the Twenty server and its background worker on PostgreSQL, with Redis for its cache and job queue and an S3 store for attachments and avatars, so neither Twenty service keeps a volume.",
  replaces: [
    {
      name: "Twenty Cloud Pro",
      url: "https://twenty.com/pricing",
      price: "$9 per user a month billed yearly",
    },
    {
      name: "HubSpot Sales Hub Starter",
      url: "https://www.hubspot.com/pricing/sales",
      price: "$20 per seat a month billed yearly",
    },
    {
      name: "Salesforce Starter Suite",
      url: "https://www.salesforce.com/sales/pricing/",
      price: "$25 per user a month",
    },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 12,
    note: "One 4 GB server runs the server, worker, PostgreSQL, Redis and the S3 store.",
  },
  firstSteps: [
    "Open the address shown on the **twenty** service in the Ployz dashboard. The first start sets up the database and takes a couple of minutes.",
    "Choose **Continue with Email**, enter your email and a password, name your workspace and fill in your profile. The first account owns the workspace, so do this right after the deploy.",
    "Skip **Invite your team** for now. Twenty opens on **Companies** with a few sample records: choose **Add New** to add your first company, or **Import Companies** from the **⋮** menu at the top right to bring in a CSV.",
    "Invite your team from **Settings → Members → Invite** with the invite link.",
  ],
  faqs: [
    {
      q: "Who can open my Twenty?",
      a: "Anyone with the address reaches Twenty's own sign-in. Twenty keeps its own accounts, so there's no Ployz login in front of it, and its API takes API keys you create under **Settings → Developers**. The first person to sign up creates the workspace and becomes its admin; after that, Twenty turns away anyone else who signs up; new people join through the invite link or an email domain you approve under **Settings → Members → Invite**.",
    },
    {
      q: "Where does Twenty keep my data?",
      a: "Records, settings and users live in the PostgreSQL service. Attachments, avatars and other files go to the S3 store in the template, and Redis holds Twenty's cache and job queue. The twenty and worker services keep nothing on disk.",
    },
    {
      q: "What does the worker do?",
      a: "It runs Twenty's background jobs from the Redis queue: workflows, email and calendar sync, imports, webhooks and scheduled tasks. The twenty service answers the web app and API, and runs database upgrades when you deploy a new version.",
    },
    {
      q: "Why don't invite and password reset emails arrive?",
      a: "The template doesn't set up email. Add `EMAIL_DRIVER=SMTP`, `EMAIL_SMTP_HOST`, `EMAIL_SMTP_PORT`, `EMAIL_SMTP_USER`, a Sealed `EMAIL_SMTP_PASSWORD`, `EMAIL_FROM_ADDRESS` and `EMAIL_FROM_NAME` to both the twenty and worker services, then deploy. Without SMTP, Twenty writes each email, password reset links included, to its log, so the template keeps its log to warnings and errors; set `LOG_LEVELS=log,error,warn` on both services only after email works. The invite link under **Settings → Members → Invite** works without email.",
    },
    {
      q: "Can I sync Gmail or Outlook?",
      a: "Yes, once you register an OAuth app with Google or Microsoft. Follow Twenty's [self-hosting setup](https://docs.twenty.com/developers/self-hosting/setup) and add the variables it lists to both the twenty and worker services, with your Twenty address as the callback URL.",
    },
  ],
  license: "AGPL-3.0-only",
  verified: "2026-12-16",
  pairsWith: [
    "n8n",
    "metabase",
    "postgres",
  ],
};

import { group, hex, postgres, redis, ref, seaweedfs, service, template, type EnvInput } from "../../src/helpers.ts";

const image = "twentycrm/twenty:v2";
const db = postgres("postgres", { database: "twenty" });
const cache = redis("redis");
const s3 = seaweedfs("s3", { sizeGb: 5, buckets: "twenty" });

const shared: Record<string, EnvInput> = {
  PG_DATABASE_URL: db.env.DATABASE_URL,
  REDIS_URL: cache.env.REDIS_URL,
  LOG_LEVELS: "error,warn",
  STORAGE_TYPE: "s3",
  STORAGE_S3_NAME: "twenty",
  STORAGE_S3_REGION: s3.env.S3_REGION,
  STORAGE_S3_ENDPOINT: s3.env.S3_ENDPOINT,
  STORAGE_S3_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
  STORAGE_S3_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
};

const app = service("twenty", {
  image,
  template: { id: "twenty", version: 4 },
  healthcheck: { path: "/healthz", timeoutSeconds: 300 },
  public: { port: 3000 },
  env: {
    NODE_PORT: "3000",
    SERVER_URL: { value: "https://${{ PLOYZ_PUBLIC_DOMAIN }}", exported: true },
    APP_SECRET: { value: hex(32), exported: true },
    ENCRYPTION_KEY: { value: hex(32), exported: true },
    ...shared,
  },
});

const workerAlive = [
  "node",
  "-e",
  `const os=require("os"),{Queue}=require("bullmq"),Redis=require("ioredis");` +
  `const mine=new Set(Object.values(os.networkInterfaces()).flat().map(i=>i.address));` +
  `const host=a=>a.slice(0,a.lastIndexOf(":")).replace(/^\\[|\\]$/g,"");` +
  `new Queue("cron-queue",{connection:new Redis(process.env.REDIS_URL,{maxRetriesPerRequest:null})}).getWorkers()` +
  `.then(w=>process.exit(w.some(x=>mine.has(host(x.addr)))?0:1),()=>process.exit(1))`,
];

const worker = service("worker", {
  image,
  startCommand: ["yarn", "worker:prod"],
  replaceEntrypoint: false,
  healthcheck: { command: workerAlive, timeoutSeconds: 300 },
  env: {
    SERVER_URL: ref("twenty", "SERVER_URL"),
    APP_SECRET: ref("twenty", "APP_SECRET"),
    ENCRYPTION_KEY: ref("twenty", "ENCRYPTION_KEY"),
    DISABLE_DB_MIGRATIONS: "true",
    DISABLE_CRON_JOBS_REGISTRATION: "true",
    ...shared,
  },
});

export default template({
  id: "twenty",
  version: 4,
  requires: ["healthcheck_port"],
  appVersion: "2",
  name: "Twenty",
  description: "An open-source CRM with a background worker, on PostgreSQL, Redis and S3 storage.",
  category: "crm",
  icon: "twenty",
  services: [app, worker, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  groups: [group("Twenty", ["twenty", "worker", "postgres", "redis", "s3"])],
});

import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["chatwoot", "customer-support", "live-chat", "helpdesk", "omnichannel", "inbox", "postgres"],
  website: "https://www.chatwoot.com",
  repository: "https://github.com/chatwoot/chatwoot",
  docs: "https://developers.chatwoot.com/self-hosted",
  author: "getployz",
  primaryKeyword: "chatwoot self hosted",
  secondaryKeywords: [
    "self host chatwoot",
    "chatwoot docker",
    "open source live chat",
    "intercom alternative",
    "zendesk alternative",
  ],
  title: "Self-host Chatwoot, the open-source customer support inbox",
  summary: "Run Chatwoot on PostgreSQL, Redis and S3 storage on a server you rent: live chat, email and social messages in one shared team inbox.",
  about: "Chatwoot is an open-source customer support platform. It puts a live-chat widget on your website and brings website chat, email, WhatsApp, Facebook, Instagram, Telegram and SMS conversations into one inbox your team shares, with assignments, labels, canned replies, private notes, a help center and reports.\n\nIt suits a team that wants an Intercom or Zendesk style inbox without paying per agent. This template runs the Chatwoot web app and its Sidekiq worker on PostgreSQL with pgvector, Redis for jobs and live updates, and an S3 store for attachments, so neither Chatwoot service keeps a volume.",
  replaces: [
    {
      name: "Chatwoot Cloud Business",
      url: "https://www.chatwoot.com/pricing",
      price: "$39 per agent a month",
    },
    {
      name: "Intercom Essential",
      url: "https://www.intercom.com/pricing",
      price: "$39 per seat a month, or $29 billed yearly",
    },
    {
      name: "Zendesk Suite Team",
      url: "https://www.zendesk.com/pricing/",
      price: "$55 per agent a month billed yearly",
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
    "Open your Chatwoot address, shown on the chatwoot service in the dashboard, once the deploy finishes. The first deploy prepares the database before Chatwoot starts, which takes a minute or two.",
    "Chatwoot opens on its setup form. Enter your name, your company name, your work email and a password, then choose **Finish Setup**. This account becomes the super admin and owns the first account, so fill it in before you share the address.",
    "Sign in with that email and password. Chatwoot asks for your role, website, timezone, industry and company size once; fill them in and choose **Continue**.",
    "Choose **Settings** → **Inboxes** → **Add Inbox** → **Website**, give it your site's name and domain, choose **Create inbox**, then pick the agents who answer it.",
    "Copy the script Chatwoot shows, paste it before `</body>` on your website, and send a test message from the chat bubble. It arrives in **Conversations**.",
  ],
  faqs: [
    {
      q: "Is self-hosted Chatwoot free?",
      a: "Yes. The core of Chatwoot is open source under the MIT license, with no limit on agents, inboxes or conversations. A few enterprise features, such as Captain AI, SLA policies, custom roles, audit logs and SAML sign-in, need a paid self-hosted license from Chatwoot; everything else works without one.",
    },
    {
      q: "Who can open my Chatwoot?",
      a: "Anyone with the address reaches Chatwoot's own sign-in, and visitors' chat widgets and Chatwoot's API talk to the same address. Chatwoot keeps its own accounts, so there's no Ployz login in front of it. Sign-ups are off: the first person to finish the setup form becomes the super admin, so do it right after the deploy, and invite agents from **Settings** → **Agents**.",
    },
    {
      q: "Where does Chatwoot keep my data?",
      a: "Conversations, contacts, accounts and settings live in the PostgreSQL service, which has the pgvector extension Chatwoot needs. Attachments, avatars and uploads go to the S3 store in the template. Redis holds Sidekiq's job queue and live updates. The chatwoot and chatwoot-worker services keep nothing on disk.",
    },
    {
      q: "Why does the S3 store have a public address?",
      a: "Chatwoot shows attachments by sending browsers, and channels like Facebook, Instagram, Telegram and Twilio, a short-lived signed link straight to the file in S3. The link has to work from outside your Servers, so the s3 service is public. Every request still needs the store's generated keys or a signed link, so nobody can list or read files without one.",
    },
    {
      q: "Why don't invite and password-reset emails arrive?",
      a: "The template doesn't set up email. Add your SMTP server's details on both the chatwoot and chatwoot-worker services as `SMTP_ADDRESS`, `SMTP_PORT`, `SMTP_USERNAME`, a Sealed `SMTP_PASSWORD`, `SMTP_AUTHENTICATION=login`, `SMTP_ENABLE_STARTTLS_AUTO=true` and `MAILER_SENDER_EMAIL` (such as `Support <support@example.com>`), then deploy. Set it up before you invite agents: an invited agent sets their password from the email. A mail job that fails, with no SMTP or when your SMTP server rejects it, makes Sidekiq log the whole job at warning level, password-reset and invite links included, so the worker logs only errors (`LOG_LEVEL=error`). Keep it that way.",
    },
    {
      q: "How do I handle more conversations?",
      a: "Background work, such as sending replies to channels, webhooks and email, runs on the chatwoot-worker service. Neither Chatwoot service keeps a volume, so you can add replicas of either one from the dashboard.",
    },
  ],
  license: "MIT",
  verified: "2026-12-10",
  pairsWith: [
    "n8n",
    "metabase",
    "postgres",
  ],
};

import { group, hex, postgres, redis, ref, secret, seaweedfs, service, template } from "../../src/helpers.ts";
import type { EnvInput } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "chatwoot" });
const cache = redis("redis");
const s3 = seaweedfs("s3", { sizeGb: 10, buckets: "chatwoot", public: true });

const image = "chatwoot/chatwoot:v4.20.3";

const shared: Record<string, EnvInput> = {
  RAILS_ENV: "production",
  NODE_ENV: "production",
  INSTALLATION_ENV: "docker",
  RAILS_LOG_TO_STDOUT: "true",
  FRONTEND_URL: `https://${ref("chatwoot", "PLOYZ_PUBLIC_DOMAIN")}`,
  POSTGRES_HOST: db.env.PGHOST,
  POSTGRES_PORT: db.env.PGPORT,
  POSTGRES_USERNAME: db.env.PGUSER,
  POSTGRES_PASSWORD: db.env.PGPASSWORD,
  POSTGRES_DATABASE: db.env.PGDATABASE,
  REDIS_URL: cache.env.REDIS_URL,
  ACTIVE_STORAGE_SERVICE: "s3_compatible",
  STORAGE_ENDPOINT: `https://${ref("s3", "PLOYZ_PUBLIC_DOMAIN")}`,
  STORAGE_REGION: s3.env.S3_REGION,
  STORAGE_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
  STORAGE_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
  STORAGE_BUCKET_NAME: "chatwoot",
  STORAGE_FORCE_PATH_STYLE: "true",
};

const app = service("chatwoot", {
  image,
  template: { id: "chatwoot", version: 4 },
  startCommand: ["bundle", "exec", "rails", "s", "-p", "3000", "-b", "0.0.0.0"],
  preDeployCommand: ["bundle", "exec", "rails", "db:chatwoot_prepare"],
  preDeployTimeout: 600,
  healthcheck: { path: "/health", port: 3000, timeoutSeconds: 300 },
  public: { port: 3000 },
  env: {
    SECRET_KEY_BASE: { value: hex(64), exported: true },
    ACTIVE_RECORD_ENCRYPTION_PRIMARY_KEY: { value: secret(32), exported: true },
    ACTIVE_RECORD_ENCRYPTION_DETERMINISTIC_KEY: { value: secret(32), exported: true },
    ACTIVE_RECORD_ENCRYPTION_KEY_DERIVATION_SALT: { value: secret(32), exported: true },
    ...shared,
  },
});

const worker = service("worker", {
  image,
  startCommand: ["bundle", "exec", "sidekiq", "-C", "config/sidekiq.yml"],
  healthcheck: { path: "/", port: 7433, timeoutSeconds: 300 },
  env: {
    LOG_LEVEL: "error",
    SECRET_KEY_BASE: ref("chatwoot", "SECRET_KEY_BASE"),
    ACTIVE_RECORD_ENCRYPTION_PRIMARY_KEY: ref("chatwoot", "ACTIVE_RECORD_ENCRYPTION_PRIMARY_KEY"),
    ACTIVE_RECORD_ENCRYPTION_DETERMINISTIC_KEY: ref("chatwoot", "ACTIVE_RECORD_ENCRYPTION_DETERMINISTIC_KEY"),
    ACTIVE_RECORD_ENCRYPTION_KEY_DERIVATION_SALT: ref("chatwoot", "ACTIVE_RECORD_ENCRYPTION_KEY_DERIVATION_SALT"),
    ...shared,
  },
});

export default template({
  id: "chatwoot",
  version: 4,
  requires: ["healthcheck_port"],
  appVersion: "4",
  name: "Chatwoot",
  description: "An open-source customer support inbox for live chat, email and social channels, on PostgreSQL, Redis and S3 storage.",
  category: "support",
  icon: "chatwoot",
  services: [app, worker, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  groups: [group("Chatwoot", ["chatwoot", "worker", "postgres", "redis", "s3"])],
});

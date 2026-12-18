import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["outline", "wiki", "knowledge-base", "documentation", "notion-alternative", "confluence-alternative", "postgres", "redis", "s3"],
  website: "https://www.getoutline.com",
  repository: "https://github.com/outline/outline",
  docs: "https://docs.getoutline.com/s/hosting",
  author: "getployz",
  primaryKeyword: "outline wiki self hosted",
  secondaryKeywords: [
    "self host outline",
    "outline docker",
    "outline wiki docker compose",
    "notion alternative self hosted",
    "confluence alternative self hosted",
  ],
  title: "Self-host Outline, the fast team wiki and knowledge base",
  summary: "Run Outline on PostgreSQL, Redis and S3 storage on a server you rent: a fast team wiki with real-time editing, and no sign-in provider to set up first.",
  about: "Outline is a source-available wiki and knowledge base for teams, in the spirit of Notion and Confluence. Documents live in collections, nest inside each other, and are written in a fast Markdown-friendly editor that several people can edit at once. It has full-text search, comments, document history, templates, sharing by public link, and imports from Markdown, HTML and Word files.\n\nIt suits a team that wants its docs on a server it owns. This template runs Outline on PostgreSQL and Redis, keeps images and attachments in an S3 store so the Outline service keeps nothing on disk, and needs no Google, Slack or OpenID Connect app to get started: you create your workspace and sign in with a passkey.",
  replaces: [
    {
      name: "Notion Plus",
      url: "https://www.notion.com/pricing",
      price: "$10 per seat a month",
    },
    {
      name: "Outline Cloud Standard",
      url: "https://www.getoutline.com/pricing",
      price: "$3 per user a month",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Outline address, shown on the outline service in the Ployz dashboard, once the deploy finishes.",
    "Outline opens on **Create workspace**. Enter a workspace name, your name and your email, and choose **Continue**. Outline makes you the admin and signs you in, so do it right after the deploy.",
    "Open **Settings** from the menu by your name, choose **Passkeys**, then **Add passkey…** and save one with your browser or phone. You sign in with it next time, under **Continue with Passkey**.",
    "Back in the app, choose **New collection**, name it and choose **Create**. Choose **New doc**, give the document a title and some text, and drag an image into it. Outline saves as you type, and the document shows under the collection in the sidebar.",
  ],
  faqs: [
    {
      q: "How do I sign in to Outline without Google or Slack?",
      a: "Outline normally needs a sign-in provider such as Google, Microsoft, Slack or OpenID Connect before anyone can use it. This template sets none up. With no provider, Outline opens on its own **Create workspace** form, makes the first person the admin and signs them in; from then on you sign in with a passkey you add under **Settings** → **Passkeys**. Add one straight away: until you do, losing your session means you can't get back in.",
    },
    {
      q: "How do I add my team?",
      a: "Outline signs teammates in through a sign-in provider or by email, never with a password. The quickest way is email: add `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, a Sealed `SMTP_PASSWORD` and `SMTP_FROM_EMAIL` to the outline service and deploy. Outline connects with TLS from the start, as on port 465; for a server on port 587 that upgrades with STARTTLS, also add `SMTP_SECURE=false`. Check that **Email** is on under **Settings** → **Authentication**, then invite people with **Invite people…**. Each gets a sign-in link by email and can add a passkey afterwards. To use your company's accounts instead, add Google, Microsoft or OpenID Connect variables from Outline's [hosting docs](https://docs.getoutline.com/s/hosting); the [Keycloak](/templates/keycloak) and [authentik](/templates/authentik) templates are OpenID Connect providers you can run next to it.",
    },
    {
      q: "Who can open my Outline?",
      a: "Anyone with the address reaches Outline's sign-in page. Outline keeps its own accounts, so there's no Ployz login in front of it. The first person to finish **Create workspace** becomes the admin and the form closes for good. After that, only people the admin invites, or who sign in through a provider you add and allow, get in.",
    },
    {
      q: "Where does Outline keep my data?",
      a: "Workspaces, users, collections, documents and their history live in the PostgreSQL service. Images, attachments and imports go to the S3 store in the template, and Redis holds Outline's job queue and the real-time editing it shares between processes. The outline service keeps nothing on disk. The template generates `SECRET_KEY`, which encrypts saved secrets such as integration tokens, and `UTILS_SECRET`; keep both.",
    },
    {
      q: "Why does the S3 store have a public address?",
      a: "Outline uploads an image or attachment straight from your browser to S3 with a short-lived signed form, and shows it through a short-lived signed link, so the store has to be reachable from outside your Servers. Every request needs one of those signatures or the store's generated keys, so nobody can list or read files without one.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add the domain to the outline service and deploy: Outline's `URL` follows the service's public address. A passkey only works on the address it was made on, so set up email or a sign-in provider first (see adding your team), sign in at the new address that way, and add a new passkey there.",
    },
    {
      q: "Is self-hosted Outline free?",
      a: "Yes, for your own team. Outline's source is under the Business Source License 1.1, which lets you run it for your employees and contractors at no cost, but not sell it to others as a hosted document service; each release becomes Apache 2.0 four years after it ships. Collections, documents, real-time editing, search, comments, history, sharing, Markdown imports and the API all work without paying Outline. Outline sells on-premises Business and Enterprise licenses with extra admin features and support. Your hosting provider bills you for the server.",
    },
  ],
  verified: "2026-12-16",
  license: "BUSL-1.1",
  licenseNote: "Outline's license is the Business Source License, so its source is public but it isn't OSI open source: you may not sell it as a hosted document service, and each release turns Apache 2.0 after four years.",
  pairsWith: ["plane", "drawio", "keycloak", "authentik"],
};

import { group, hex, postgres, redis, ref, rustfs, service, template } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "outline" });
const cache = redis("redis");
const s3 = rustfs("s3", { sizeGb: 10, buckets: "attachments", public: true });

const app = service("outline", {
  image: "outlinewiki/outline:1.13",
  template: { id: "outline", version: 3 },
  healthcheck: { path: "/_health", port: 3000, timeoutSeconds: 300 },
  public: { port: 3000 },
  env: {
    URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    SECRET_KEY: hex(32),
    UTILS_SECRET: hex(32),
    DATABASE_URL: db.env.DATABASE_URL,
    PGSSLMODE: "disable",
    REDIS_URL: cache.env.REDIS_URL,
    REDIS_COLLABORATION_URL: cache.env.REDIS_URL,
    FORCE_HTTPS: "false",
    FILE_STORAGE: "s3",
    AWS_S3_UPLOAD_BUCKET_URL: `https://${ref("s3", "PLOYZ_PUBLIC_DOMAIN")}`,
    AWS_S3_UPLOAD_BUCKET_NAME: "attachments",
    AWS_S3_FORCE_PATH_STYLE: "true",
    AWS_S3_ACL: "private",
    AWS_REGION: s3.env.S3_REGION,
    AWS_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    AWS_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
  },
});

export default template({
  id: "outline",
  version: 3,
  requires: ["healthcheck_port"],
  appVersion: "1.13",
  name: "Outline",
  description: "A team wiki and knowledge base with real-time editing, a self-hosted Notion and Confluence alternative, on PostgreSQL, Redis and S3 storage.",
  category: "productivity",
  icon: "outline",
  services: [app, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  groups: [group("Outline", ["outline", "postgres", "redis", "s3"])],
});

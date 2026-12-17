import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["docmost", "wiki", "documentation", "knowledge-base", "notion-alternative", "confluence-alternative", "postgres", "redis", "s3"],
  website: "https://docmost.com",
  repository: "https://github.com/docmost/docmost",
  docs: "https://docmost.com/docs",
  author: "getployz",
  primaryKeyword: "docmost self hosted",
  secondaryKeywords: [
    "self host docmost",
    "docmost docker",
    "docmost docker compose",
    "confluence alternative self hosted",
    "notion alternative self hosted",
  ],
  title: "Self-host Docmost, the collaborative wiki and docs app",
  summary: "Run Docmost on PostgreSQL, Redis and S3 storage on a server you rent: a team wiki with real-time co-editing, spaces, diagrams and its own accounts.",
  about: "Docmost is an open-source wiki and documentation app for teams, in the spirit of Confluence and Notion. Pages live in spaces with their own members and permissions, nest inside each other, and are written in a block editor that several people edit at once, with comments, page history, tables, callouts and Draw.io, Excalidraw and Mermaid diagrams. It has full-text search, public page sharing, and imports from Markdown, HTML, Notion and Confluence.\n\nIt suits a team that wants its docs on a server it owns. This template runs Docmost on PostgreSQL and Redis, and keeps images and attachments in an S3 store, so the Docmost service keeps nothing on disk.",
  replaces: [
    {
      name: "Confluence Standard",
      url: "https://www.atlassian.com/software/confluence/pricing",
      price: "from $5.78 per user a month",
    },
    {
      name: "Notion Plus",
      url: "https://www.notion.com/pricing",
      price: "$10 per seat a month",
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
    "Open your Docmost address, shown on the docmost service in the Ployz dashboard, once the deploy finishes.",
    "Docmost opens on **Create workspace**. Enter a workspace name, your name, your email and a password of at least 8 characters, and choose **Create workspace**. Docmost makes you the workspace owner and signs you in, so do it right after the deploy.",
    "Choose **Spaces** in the sidebar, then **Create space**, name it and choose **Create**. In the space, choose **New page**, give the page a title and some text, then type `/image` and pick an image from your computer. Docmost saves as you type.",
    "Invite a teammate under **Settings** → **Members** → **Invite members**, then copy their link from the **Pending** tab and send it. Once they join, add them to your space under **Space settings** → **Members** → **Add space members**, and open the page together: you see each other's cursors and edits as you type.",
  ],
  faqs: [
    {
      q: "How do I sign in to Docmost the first time?",
      a: "There's no default login. A new Docmost opens on its own **Create workspace** form, where you choose the workspace name and your email and password; Docmost makes that account the owner and signs you in. Finish the form right after the deploy, because until someone does, anyone with the address can, and after that the form is gone for good. Docmost keeps its own accounts, so there's no Ployz login in front of it.",
    },
    {
      q: "How do I add my team?",
      a: "Open **Settings** → **Members** and choose **Invite members**, enter their emails and a role, and choose **Send invitation**. The template doesn't set up email, so Docmost sends nothing, even though it says **Invitation sent**: open the **Pending** tab, choose the **…** next to each invitation, choose **Copy link** and send it yourself. Each person opens the link, enters a name and password, and joins the workspace. A new space starts with only you in it, so add people under the space's **Space settings** → **Members**; the **General** space Docmost makes for you is open to everyone in the workspace.",
    },
    {
      q: "Does Docmost send email?",
      a: "Not until you set it up. With no mail settings, Docmost drops invitations, password resets and notifications without sending or logging them. To send mail, add `MAIL_DRIVER=smtp`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, a Sealed `SMTP_PASSWORD`, `MAIL_FROM_ADDRESS` and `MAIL_FROM_NAME` to the docmost service and deploy; for a server on port 465 that uses TLS from the start, also add `SMTP_SECURE=true`.",
    },
    {
      q: "Where does Docmost keep my data?",
      a: "Workspaces, users, spaces, pages and their history live in the PostgreSQL service. Images, attachments and imports go to the S3 store in the template, and Redis carries real-time editing and Docmost's background jobs. The docmost service keeps nothing on disk. The template generates `APP_SECRET`, which signs sign-in sessions; keep it.",
    },
    {
      q: "Is the S3 store public?",
      a: "No. Docmost serves images and attachments itself, after checking that the person may see the page, so the S3 store only has a private address on your Servers.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add the domain to the docmost service and deploy: Docmost's `APP_URL` follows the service's public address, so the links Docmost builds, such as invitation links, use the new domain.",
    },
    {
      q: "Is self-hosted Docmost free?",
      a: "Yes. Docmost's core is open source under the AGPL 3.0 license and has no user limit: spaces, pages, real-time editing, comments, history, diagrams, search, sharing and imports all work without paying. Docmost sells an Enterprise Edition license for self-hosted extras such as SSO with SAML or OpenID Connect, LDAP, multi-factor authentication, audit logs and AI features. Your hosting provider bills you for the server.",
    },
  ],
  verified: "2026-12-17",
  license: "AGPL-3.0-only",
  licenseNote: "Docmost's core is AGPL 3.0; the Enterprise Edition features in its source are under Docmost's own commercial license and stay off without a license key.",
  pairsWith: ["wikijs", "outline", "plane", "excalidraw"],
};

import { group, hex, postgres, redis, seaweedfs, service, template } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "docmost" });
const cache = redis("redis");
const s3 = seaweedfs("s3", { sizeGb: 10, buckets: "docmost" });

const app = service("docmost", {
  image: "docmost/docmost:0.98",
  template: { id: "docmost", version: 1 },
  healthcheck: { path: "/api/health", port: 3000, timeoutSeconds: 300 },
  public: { port: 3000 },
  env: {
    APP_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    APP_SECRET: hex(32),
    DATABASE_URL: db.env.DATABASE_URL,
    REDIS_URL: cache.env.REDIS_URL,
    STORAGE_DRIVER: "s3",
    AWS_S3_ENDPOINT: s3.env.S3_ENDPOINT,
    AWS_S3_REGION: s3.env.S3_REGION,
    AWS_S3_BUCKET: "docmost",
    AWS_S3_FORCE_PATH_STYLE: "true",
    AWS_S3_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    AWS_S3_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
  },
});

export default template({
  id: "docmost",
  version: 1,
  requires: ["healthcheck_port"],
  appVersion: "0.98",
  name: "Docmost",
  description: "A collaborative wiki and documentation app with real-time editing, a self-hosted Confluence and Notion alternative, on PostgreSQL, Redis and S3 storage.",
  category: "productivity",
  icon: "docmost",
  services: [app, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  groups: [group("Docmost", ["docmost", "postgres", "redis", "s3"])],
});
